import sys
import os
# Fix for ModuleNotFoundError when running from different directories
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.append(current_dir)

from fastapi import FastAPI, Depends, HTTPException, UploadFile, File
from fastapi.encoders import jsonable_encoder
from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, DateTime, Text, func, or_, inspect, text
from sqlalchemy.orm import Session, joinedload, relationship
from db import SessionLocal, engine, Base
from models import (
    Task, TaskComment, TaskAttachment, Status, Priority, Report, User, Project, ProjectMember,
    Ticket, Invoice, Estimate, Contract, Expense, Lead, Proposal, Notification,
    Announcement, Note, Bug, FeatureRequest, Meeting, ProjectLog
)
from datetime import datetime, date, timedelta
from typing import List, Optional
import json
from schemas import (
    UserCreate, UserUpdate, UserOut, LoginRequest,
    TaskCreate, TaskOut, TaskReview, TaskCommentCreate, TaskCommentOut,
    ProjectCreate, ProjectOut, ProjectAssign, ProjectMemberOut,
    TicketCreate, TicketUpdate, TicketOut, InvoiceCreate, InvoiceOut,
    EstimateCreate, EstimateOut, ContractCreate, ContractOut,
    ExpenseCreate, ExpenseOut, LeadCreate, LeadOut, ProposalCreate, ProposalOut,
    NotificationOut, AnnouncementCreate, AnnouncementOut, NoteCreate, NoteOut,
    BugCreate, BugOut, FeatureRequestCreate, FeatureRequestOut,
    MeetingCreate, MeetingOut, ReportCreate, ReportOut, ReportUpdate,
    AICommandRequest, AIChatRequest, AIChatResponse, ProjectLogCreate, ProjectLogOut, MemberPerformanceOut, PerformanceUpdate
)
from fastapi.middleware.cors import CORSMiddleware

from apscheduler.schedulers.background import BackgroundScheduler
from ai_agent import check_deadlines_and_notify, process_chat_query

# ---------------- APP ----------------

app = FastAPI()

# AI Scheduler
scheduler = BackgroundScheduler()

def run_deadline_check():
    db = SessionLocal()
    try:
        check_deadlines_and_notify(db)
    finally:
        db.close()


origins = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    "http://127.0.0.1:3002",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------- DB ----------------

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_user_columns():
    inspector = inspect(engine)
    if "users" not in inspector.get_table_names():
        return

    cols = {c["name"] for c in inspector.get_columns("users")}
    if "performance_mark" not in cols:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE users ADD COLUMN performance_mark FLOAT DEFAULT 0.0"))
            conn.execute(text("UPDATE users SET performance_mark = 0.0 WHERE performance_mark IS NULL"))


@app.get("/")
def root():
    return {"message": "ProManage Backend Running"}

@app.post("/reset-db")
def reset_db():
    # WARNING: This deletes all data!
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    return {"message": "Database reset successfully"}

@app.on_event("startup")
def startup():
    # Create tables if they don't exist
    Base.metadata.create_all(bind=engine)
    # Fix missing columns on legacy DBs
    ensure_user_columns()
    # Start Scheduler
    try:
        if not scheduler.running:
            scheduler.add_job(run_deadline_check, 'interval', minutes=60)
            scheduler.start()
    except Exception as e:
        print(f"Scheduler start error: {e}")

@app.on_event("shutdown")
def shutdown():
    try:
        if scheduler.running:
            scheduler.shutdown()
    except Exception as e:
        print(f"Scheduler shutdown error: {e}")


# ---------------- AUTH / USERS ----------------

@app.post("/register/", response_model=UserOut)
def register(user: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(400, "Email already exists")
    
    new_user = User(
        name=user.name,
        email=user.email,
        password=user.password, # In real app, hash this!
        role=user.role.lower(),
        position=user.position,
        bio=user.bio,
        company_name=user.company_name,
        is_active=user.is_active
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/login/")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    email = data.email.strip()
    password = data.password.strip()
    role = data.role.strip().lower()

    try:
        user = db.query(User).filter(User.email == email).first()

        if not user:
            raise HTTPException(401, "Email not found")
        if user.password != password:
            raise HTTPException(401, "Password incorrect")
        if user.role != role:
            # Optional: Allow admin to login as anything? No, strict for now.
            raise HTTPException(401, f"User is not a {role}")

        user.login_count = (user.login_count or 0) + 1
        user.is_logged_in = True
        user.last_login = datetime.now()
        db.commit()
        db.refresh(user)

        # Return user data (matching UserOut roughly)
        user_data = {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "position": user.position,
            "bio": user.bio,
            "login_count": user.login_count,
            "is_logged_in": user.is_logged_in,
            "last_login": user.last_login
        }
        return jsonable_encoder(user_data)
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        print(f"LOGIN ERROR: {e}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

# ---------------- NOTIFICATIONS ----------------

def create_notification(db: Session, user_id: int, message: str):
    notif = Notification(user_id=user_id, message=message)
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return notif

def send_ticket_resolution_email(to_email: str, subject: str, body: str):
    if not to_email:
        return
    preview = body if len(body) <= 500 else body[:497] + "..."
    print(f"[EMAIL] To: {to_email} | Subject: {subject} | Body: {preview}")

def send_ticket_resolution_sms(phone: Optional[str], body: str):
    if not phone:
        return
    preview = body if len(body) <= 160 else body[:157] + "..."
    print(f"[SMS] To: {phone} | Body: {preview}")

def notify_ticket_closed_external(db: Session, ticket: Ticket):
    if not ticket.created_by:
        return
    customer = db.query(User).filter(User.id == ticket.created_by).first()
    if not customer:
        return
    method = (ticket.preferred_contact_method or "Email").lower()
    status_text = ticket.status or "Closed"
    body = f"Your support request #{ticket.id} '{ticket.subject}' has been resolved with status {status_text}."
    if ticket.closure_notes:
        body += f" Resolution details: {ticket.closure_notes}"
    subject = f"Ticket #{ticket.id} resolved"
    if "phone" in method:
        send_ticket_resolution_sms(None, body)
        if customer.email:
            send_ticket_resolution_email(customer.email, subject, body)
        return
    send_ticket_resolution_email(customer.email, subject, body)

@app.get("/notifications/{user_id}", response_model=List[NotificationOut])
def get_notifications(user_id: int, db: Session = Depends(get_db)):
    return db.query(Notification).filter(Notification.user_id == user_id).order_by(Notification.created_at.desc()).all()

@app.get("/activities/recent/", response_model=List[NotificationOut])
def get_recent_activities(db: Session = Depends(get_db)):
    # Return recent notifications as activities
    return db.query(Notification).order_by(Notification.created_at.desc()).limit(50).all()

@app.put("/notifications/{notif_id}/read")
def mark_notification_read(notif_id: int, db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.id == notif_id).first()
    if n:
        n.is_read = True
        db.commit()
    return {"message": "Marked as read"}

# ---------------- NEW MODULES CRUD ----------------

# TICKETS
@app.post("/tickets/", response_model=TicketOut)
def create_ticket(ticket: TicketCreate, db: Session = Depends(get_db)):
    t = Ticket(**ticket.dict())
    db.add(t)
    db.commit()
    db.refresh(t)
    return t

@app.get("/tickets/", response_model=List[TicketOut])
def get_tickets(
    db: Session = Depends(get_db), 
    user_id: Optional[int] = None, 
    role: Optional[str] = None
):
    query = db.query(Ticket)
    
    if role and user_id:
        role = role.lower()
        if role == "customer":
            query = query.filter(Ticket.created_by == user_id)
        elif role == "manager":
            # Managers see tickets assigned to them
            query = query.filter(Ticket.assigned_manager_id == user_id)
        elif role == "member":
            # Members see tickets assigned to them
            query = query.filter(Ticket.assigned_member_id == user_id)
        # Admin sees all
        
    return query.order_by(Ticket.created_at.desc()).all()

@app.get("/tickets/{ticket_id}", response_model=TicketOut)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    t = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not t:
        raise HTTPException(404, "Ticket not found")
    return t

@app.put("/tickets/{ticket_id}", response_model=TicketOut)
def update_ticket(ticket_id: int, ticket_update: TicketUpdate, db: Session = Depends(get_db)):
    t = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not t:
        raise HTTPException(404, "Ticket not found")
    
    old_status = t.status
    update_data = ticket_update.dict(exclude_unset=True)
    
    # Track changes for notifications
    status_changed = "status" in update_data and update_data["status"] != old_status
    comments_added = "comments" in update_data and update_data["comments"] and update_data["comments"] != t.comments
    
    for key, value in update_data.items():
        setattr(t, key, value)
    
    db.commit()
    db.refresh(t)
    
    # Notify Customer if status changed or comments added
    # Assuming t.created_by is the customer
    if t.created_by:
        if status_changed:
            create_notification(db, t.created_by, f"Ticket #{t.id} status updated to {t.status}")
        if comments_added:
            create_notification(db, t.created_by, f"New update on Ticket #{t.id}")
            
    # Notify Assigned Member/Manager if assigned (Optional logic, keeping simple for now)
            
    return t

@app.delete("/tickets/{ticket_id}")
def delete_ticket(ticket_id: int, db: Session = Depends(get_db)):
    t = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not t:
        raise HTTPException(404, "Ticket not found")
    db.delete(t)
    db.commit()
    return {"message": "Ticket deleted"}

@app.post("/tickets/{ticket_id}/attachments")
def upload_ticket_attachments(ticket_id: int, files: List[UploadFile] = File(...), db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    upload_dir = os.path.join("uploads", "tickets")
    os.makedirs(upload_dir, exist_ok=True)

    saved_paths = []
    for file in files:
        safe_name = file.filename.replace(" ", "_")
        unique_name = f"{ticket_id}_{int(datetime.utcnow().timestamp())}_{safe_name}"
        file_path = os.path.join(upload_dir, unique_name)
        with open(file_path, "wb") as buffer:
            buffer.write(file.file.read())
        saved_paths.append(file_path)

    existing = []
    if ticket.attachments:
        try:
            existing = json.loads(ticket.attachments)
        except Exception:
            existing = []

    ticket.attachments = json.dumps(existing + saved_paths)
    db.commit()
    db.refresh(ticket)

    return {"message": "Files uploaded", "attachments": json.loads(ticket.attachments)}

# INVOICES
@app.post("/invoices/", response_model=InvoiceOut)
def create_invoice(invoice: InvoiceCreate, db: Session = Depends(get_db)):
    i = Invoice(**invoice.dict())
    db.add(i)
    db.commit()
    db.refresh(i)
    return i

@app.get("/invoices/", response_model=List[InvoiceOut])
def get_invoices(db: Session = Depends(get_db)):
    return db.query(Invoice).all()

# ESTIMATES
@app.post("/estimates/", response_model=EstimateOut)
def create_estimate(estimate: EstimateCreate, db: Session = Depends(get_db)):
    e = Estimate(**estimate.dict())
    db.add(e)
    db.commit()
    db.refresh(e)
    return e

@app.get("/estimates/", response_model=List[EstimateOut])
def get_estimates(db: Session = Depends(get_db)):
    return db.query(Estimate).all()

# CONTRACTS
@app.post("/contracts/", response_model=ContractOut)
def create_contract(contract: ContractCreate, db: Session = Depends(get_db)):
    c = Contract(**contract.dict())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c

@app.get("/contracts/", response_model=List[ContractOut])
def get_contracts(db: Session = Depends(get_db)):
    return db.query(Contract).all()

# EXPENSES
@app.post("/expenses/", response_model=ExpenseOut)
def create_expense(expense: ExpenseCreate, db: Session = Depends(get_db)):
    e = Expense(**expense.dict())
    db.add(e)
    db.commit()
    db.refresh(e)
    return e

@app.get("/expenses/", response_model=List[ExpenseOut])
def get_expenses(db: Session = Depends(get_db)):
    return db.query(Expense).all()

# LEADS
@app.post("/leads/", response_model=LeadOut)
def create_lead(lead: LeadCreate, db: Session = Depends(get_db)):
    l = Lead(**lead.dict())
    db.add(l)
    db.commit()
    db.refresh(l)
    return l

@app.get("/leads/", response_model=List[LeadOut])
def get_leads(db: Session = Depends(get_db)):
    return db.query(Lead).all()

# PROPOSALS
@app.post("/proposals/", response_model=ProposalOut)
def create_proposal(proposal: ProposalCreate, db: Session = Depends(get_db)):
    p = Proposal(**proposal.dict())
    db.add(p)
    db.commit()
    db.refresh(p)
    return p

@app.get("/proposals/", response_model=List[ProposalOut])
def get_proposals(db: Session = Depends(get_db)):
    return db.query(Proposal).all()

@app.post("/logout/{user_id}")
def logout(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if user:
        user.is_logged_in = False
        db.commit()
    return {"message": "Logged out"}

# Get all members (users with role='member' or 'manager')
@app.get("/members/", response_model=List[UserOut])
def get_members(db: Session = Depends(get_db)):
    # Return all users for now, or filter by role != admin if preferred
    return db.query(User).all()

@app.get("/users/", response_model=List[UserOut])
def get_all_users(db: Session = Depends(get_db)):
    return db.query(User).all()

@app.post("/users/", response_model=UserOut)
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user.email).first():
        raise HTTPException(400, "Email already exists")
    
    new_user = User(
        name=user.name,
        email=user.email,
        password=user.password, # In real app, hash this!
        role=user.role.lower(),
        position=user.position,
        bio=user.bio,
        company_name=user.company_name,
        is_active=user.is_active
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.get("/users/{user_id}", response_model=UserOut)
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    return user

@app.put("/users/{user_id}", response_model=UserOut)
def update_user(user_id: int, user_update: UserUpdate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    
    user.name = user_update.name
    user.email = user_update.email
    if user_update.password:
        user.password = user_update.password
    user.role = user_update.role
    user.position = user_update.position
    user.bio = user_update.bio
    user.company_name = user_update.company_name
    user.is_active = user_update.is_active
    
    db.commit()
    db.refresh(user)
    return user

@app.delete("/users/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    db.delete(user)
    db.commit()
    return {"message": "User deleted"}

# ---------------- PROJECTS ----------------

def log_project_action(
    db: Session,
    project_id: Optional[int],
    action: str,
    description: str,
    performed_by: Optional[int] = None,
    task_id: Optional[int] = None,
    status_before: Optional[str] = None,
    status_after: Optional[str] = None,
    priority_before: Optional[str] = None,
    priority_after: Optional[str] = None,
    is_system: bool = False
):
    user_role = None
    if performed_by:
        u = db.query(User).filter(User.id == performed_by).first()
        if u:
            user_role = u.role
            
    log = ProjectLog(
        project_id=project_id,
        task_id=task_id,
        action=action,
        action_description=description,
        performed_by=performed_by,
        user_role=user_role,
        status_before=status_before,
        status_after=status_after,
        priority_before=priority_before,
        priority_after=priority_after,
        is_system_action=is_system,
        timestamp=datetime.utcnow(),
        # Legacy/Compat
        action_type=action,
        new_value=description
    )
    db.add(log)
    db.commit()

@app.post("/projects/", response_model=ProjectOut)
def create_project(project: ProjectCreate, db: Session = Depends(get_db)):
    new_project = Project(
        name=project.name,
        description=project.description,
        status=project.status,
        deadline=project.deadline,
        manager_id=project.manager_id,
        company_name=project.company_name,
        client_id=project.client_id
    )
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    
    # Log the action
    log_project_action(
        db,
        project_id=new_project.id,
        action="created",
        description=f"Project '{new_project.name}' created",
        performed_by=project.manager_id,
        status_after=project.status,
        is_system=False
    )
    
    return new_project

@app.post("/projects/{project_id}/assign-members", response_model=List[ProjectMemberOut])
def assign_project_members(project_id: int, assign: ProjectAssign, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(404, "Project not found")
    
    # Get current members map
    current_members = {m.user_id: m for m in project.members}
    new_user_ids = set(assign.user_ids)
    
    # Remove members not in new list
    for uid, pm in current_members.items():
        if uid not in new_user_ids:
            db.delete(pm)
            
    # Add new members
    for uid in new_user_ids:
        if uid not in current_members:
            new_pm = ProjectMember(project_id=project_id, user_id=uid)
            db.add(new_pm)
            
    db.commit()
    db.refresh(project)
    return project.members

@app.post("/projects/{project_id}/set-head/{user_id}")
def set_project_head(project_id: int, user_id: int, db: Session = Depends(get_db)):
    pm = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id, 
        ProjectMember.user_id == user_id
    ).first()
    
    if not pm:
        raise HTTPException(404, "Member not found in project")
        
    # Unset other heads
    db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id
    ).update({"is_project_head": False})
    
    pm.is_project_head = True
    db.commit()
    return {"message": "Project head updated"}

@app.get("/projects/{project_id}/members", response_model=List[ProjectMemberOut])
def get_project_members(project_id: int, db: Session = Depends(get_db)):
    return db.query(ProjectMember).filter(ProjectMember.project_id == project_id).all()

@app.get("/projects/", response_model=List[ProjectOut])
def get_projects(db: Session = Depends(get_db)):
    return db.query(Project).all()

@app.get("/projects/recent/", response_model=List[ProjectOut])
def get_recent_projects(db: Session = Depends(get_db)):
    return db.query(Project).order_by(Project.created_at.desc()).limit(5).all()

@app.get("/customer-projects/{user_id}", response_model=List[ProjectOut])
def get_customer_projects(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
        
    query = db.query(Project)
    if user.company_name:
        return query.filter(or_(Project.client_id == user_id, Project.company_name == user.company_name)).all()
    return query.filter(Project.client_id == user_id).all()

@app.put("/projects/{project_id}", response_model=ProjectOut)
def update_project(project_id: int, project: ProjectCreate, db: Session = Depends(get_db)):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(404, "Project not found")
    
    p.name = project.name
    p.description = project.description
    p.status = project.status
    p.deadline = project.deadline
    p.manager_id = project.manager_id
    p.company_name = project.company_name
    p.client_id = project.client_id
    
    db.commit()
    db.refresh(p)
    return p

@app.delete("/projects/{project_id}")
def delete_project(project_id: int, db: Session = Depends(get_db)):
    p = db.query(Project).filter(Project.id == project_id).first()
    if not p:
        raise HTTPException(404, "Project not found")
    db.delete(p)
    db.commit()
    return {"message": "Project deleted"}

# ---------------- TASKS ----------------

@app.post("/tasks/", response_model=TaskOut)
def create_task(task: TaskCreate, db: Session = Depends(get_db)):
    new_task = Task(
        title=task.title,
        description=task.description,
        status=task.status,
        priority=task.priority,
        project_id=task.project_id,
        deadline=task.deadline,
        assigned_to=task.assigned_to,
        related_to_type=task.related_to_type,
        related_to_id=task.related_to_id,
        created_by_role="manager" # or from context
    )
    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    # Create Notification if assigned
    if task.assigned_to:
        notif = Notification(
            user_id=task.assigned_to,
            message=f"You have been assigned a new task: {task.title}"
        )
        db.add(notif)
        db.commit()

    # Log the action
    log_project_action(
        db,
        project_id=new_task.project_id,
        task_id=new_task.id,
        action="created",
        description=f"Task '{new_task.title}' created",
        performed_by=None, # System or Manager
        status_after=new_task.status,
        priority_after=new_task.priority,
        is_system=True # Since we don't know who called API yet without auth
    )

    return new_task

@app.get("/tasks/", response_model=List[TaskOut])
def get_tasks(db: Session = Depends(get_db)):
    return db.query(Task).all()

@app.get("/manager/tasks-with-member/", response_model=List[TaskOut])
def get_manager_tasks_with_member(db: Session = Depends(get_db)):
    return db.query(Task).all()

@app.get("/member/tasks/{user_id}", response_model=List[TaskOut])
def get_member_tasks(user_id: int, db: Session = Depends(get_db)):
    return db.query(Task).filter(Task.assigned_to == user_id).all()

@app.put("/tasks/{task_id}", response_model=TaskOut)
def update_task(task_id: int, task: TaskCreate, db: Session = Depends(get_db)):
    t = db.query(Task).filter(Task.id == task_id).first()
    if not t:
        raise HTTPException(404, "Task not found")
    
    # Check if assignment changed
    old_assigned_to = t.assigned_to
    old_status = t.status
    old_priority = t.priority
    old_deadline = t.deadline
    
    t.title = task.title
    t.description = task.description
    t.status = task.status
    t.priority = task.priority
    t.project_id = task.project_id
    t.deadline = task.deadline
    t.assigned_to = task.assigned_to
    t.related_to_type = task.related_to_type
    t.related_to_id = task.related_to_id
    
    db.commit()
    db.refresh(t)
    
    # Log significant changes
    if task.status != old_status or task.priority != old_priority or task.assigned_to != old_assigned_to:
        action = "updated"
        desc = f"Task '{t.title}' updated"
        
        if task.assigned_to != old_assigned_to:
            action = "assigned"
            desc = f"Task assigned to user {task.assigned_to}"
        elif task.status != old_status:
             desc = f"Status changed: {old_status} -> {task.status}"
        
        log_project_action(
            db,
            project_id=t.project_id,
            task_id=t.id,
            action=action,
            description=desc,
            performed_by=None, # System/Manager
            status_before=old_status,
            status_after=task.status,
            priority_before=old_priority,
            priority_after=task.priority,
            is_system=True
        )

    # 1. Assignment Notification
    if task.assigned_to and (task.assigned_to != old_assigned_to):
        create_notification(
            db, 
            task.assigned_to, 
            f"You have been assigned a new task: {task.title}"
        )

    # 2. Status Change Notification (Member updates status -> Notify Manager)
    if task.status != old_status:
        # Find project manager
        project = db.query(Project).filter(Project.id == t.project_id).first()
        if project and project.manager_id:
             assignee_name = t.assigned_user.name if t.assigned_user else "Member"
             create_notification(
                 db,
                 project.manager_id,
                 f"Task '{t.title}' status updated to '{task.status}' by {assignee_name}"
             )

    # 3. Deadline Extension Notification (Manager updates deadline -> Notify Member)
    # Assuming update comes from manager. If deadline changed and assigned user exists.
    if task.deadline != old_deadline and t.assigned_to:
        create_notification(
            db,
            t.assigned_to,
            f"Deadline for task '{t.title}' has been updated to {task.deadline}"
        )

    return t

@app.put("/tasks/{task_id}/submit")
def submit_task_for_review(task_id: int, db: Session = Depends(get_db)):
    t = db.query(Task).filter(Task.id == task_id).first()
    if not t:
        raise HTTPException(404, "Task not found")
    
    t.status = "Under Review"
    t.completed_at = datetime.now()
    
    # Notify Manager (Assuming project manager or admin needs to know)
    # Ideally, we find the project manager. For now, we can skip specific user notification or notify project manager if exists.
    if t.project and t.project.manager_id:
        create_notification(db, t.project.manager_id, f"Task '{t.title}' submitted for review by {t.assigned_user.name if t.assigned_user else 'Unknown'}")

    # Log the action
    log_project_action(
        db,
        project_id=t.project_id,
        task_id=t.id,
        action="updated",
        description=f"Task '{t.title}' submitted for review",
        performed_by=t.assigned_to,
        status_before="In Progress", # Assumed typical flow
        status_after="Under Review",
        is_system=False
    )

    db.commit()
    db.refresh(t)
    return t

# ---------------- REPORTS ----------------

@app.post("/reports/", response_model=ReportOut)
def create_report(report: ReportCreate, db: Session = Depends(get_db), current_user_id: int = 1): # Assuming admin for now or pass via header
    # In real app, get current_user from token. For now, assuming passed or default to admin(1)
    
    try:
        new_report = Report(
            report_title=report.report_title,
            report_type=report.report_type,
            generated_by=current_user_id, # Should be admin
            project_id=report.project_id,
            client_id=report.client_id,
            content=report.content,
            status=report.status
        )
        db.add(new_report)
        db.commit()
        db.refresh(new_report)
        
        # Notify Client
        create_notification(db, report.client_id, f"New Report '{report.report_title}' available for review.")
        
        return new_report
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to create report: {str(e)}")

@app.get("/reports/", response_model=List[ReportOut])
def get_reports(
    db: Session = Depends(get_db), 
    user_id: Optional[int] = None, 
    role: Optional[str] = None
):
    query = db.query(Report)
    if user_id and role:
        if role.lower() == "customer":
            # Customer sees reports sent TO them (client_id) OR generated BY them
            query = query.filter(or_(Report.client_id == user_id, Report.generated_by == user_id))
        # Admin sees all
    return query.order_by(Report.created_at.desc()).all()

@app.get("/reports/{report_id}", response_model=ReportOut)
def get_report(report_id: int, db: Session = Depends(get_db)):
    r = db.query(Report).filter(Report.id == report_id).first()
    if not r:
        raise HTTPException(404, "Report not found")
    return r

@app.put("/reports/{report_id}", response_model=ReportOut)
def update_report(report_id: int, report_update: ReportUpdate, db: Session = Depends(get_db)):
    r = db.query(Report).filter(Report.id == report_id).first()
    if not r:
        raise HTTPException(404, "Report not found")
    
    update_data = report_update.dict(exclude_unset=True)
    
    for key, value in update_data.items():
        setattr(r, key, value)
        
    db.commit()
    db.refresh(r)
    
    # Notifications logic
    if "status" in update_data:
        if update_data["status"] == "Needs Correction":
             # Notify Admin/Generator
             if r.generated_by:
                 create_notification(db, r.generated_by, f"Report '{r.report_title}' returned for correction.")
        elif update_data["status"] == "Approved":
             if r.generated_by:
                 create_notification(db, r.generated_by, f"Report '{r.report_title}' approved by client.")
                 
    return r

# ---------------- PROJECT DETAILS FOR DASHBOARD ----------------

@app.get("/projects/{project_id}/full-details")
def get_project_full_details(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(404, "Project not found")
        
    tasks = db.query(Task).filter(Task.project_id == project_id).all()
    tickets = db.query(Ticket).filter(Ticket.project_id == project_id).all()
    
    # We can return a custom dict structure
    return {
        "project": project,
        "tasks": tasks,
        "tickets": tickets
    }

@app.put("/tasks/{task_id}/review")
def review_task(task_id: int, review: TaskReview, reviewer_id: int, db: Session = Depends(get_db)):
    t = db.query(Task).filter(Task.id == task_id).first()
    if not t:
        raise HTTPException(404, "Task not found")
    
    t.review_status = review.review_status
    t.review_notes = review.review_notes
    t.quality_rating = review.quality_rating
    t.reviewed_by = reviewer_id
    t.reviewed_at = datetime.now()
    
    # Logic: If Approved, finalize status to Completed. If Needs Correction, set to In Progress or similar.
    if review.review_status == "Approved":
        t.status = "Completed"
        
        # Calculate Points
        # Base points for completion: 10
        # On time bonus: 5 (if completed_at <= deadline)
        # Quality bonus: rating * 2
        
        points = 10
        if t.deadline and t.completed_at:
             # Convert date to datetime for comparison if needed, or just compare dates
             # t.deadline is date, t.completed_at is datetime
             if t.completed_at.date() <= t.deadline:
                 points += 5
        
        points += (review.quality_rating or 0) * 2
        
        # Award points to user
        if t.assigned_to:
            user = db.query(User).filter(User.id == t.assigned_to).first()
            if user:
                user.credit_points = (user.credit_points or 0) + points
                # Update performance score (simple average of ratings for now, or just keep points)
                # Let's just track total points for now as requested.
                
                create_notification(db, t.assigned_to, f"Task '{t.title}' approved! You earned {points} credits.")

    elif review.review_status == "Needs Correction":
        t.status = "In Progress" # Send back to member
        if t.assigned_to:
            create_notification(db, t.assigned_to, f"Task '{t.title}' returned for correction. Notes: {review.review_notes}")

    db.commit()
    return {"message": "Task review submitted"}

@app.put("/tasks/{task_id}/status")
def update_task_status(task_id: int, status: str, db: Session = Depends(get_db)):
    t = db.query(Task).filter(Task.id == task_id).first()
    if not t:
        raise HTTPException(404, "Task not found")
    t.status = status
    db.commit()
    return {"message": "Status updated"}

@app.delete("/tasks/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db)):
    t = db.query(Task).filter(Task.id == task_id).first()
    if not t:
        raise HTTPException(404, "Task not found")
    
    # Manually delete associated comments and attachments first to avoid FK constraint errors
    db.query(TaskComment).filter(TaskComment.task_id == task_id).delete()
    db.query(TaskAttachment).filter(TaskAttachment.task_id == task_id).delete()
    
    db.delete(t)
    db.commit()
    return {"message": "Task deleted"}

# ---------------- COMMENTS ----------------

@app.post("/comments/{task_id}", response_model=TaskCommentOut)
def add_comment(task_id: int, comment: TaskCommentCreate, user_id: int, db: Session = Depends(get_db)):
    # Note: user_id should ideally come from auth token
    new_comment = TaskComment(
        task_id=task_id,
        user_id=user_id,
        comment_text=comment.comment_text
    )
    db.add(new_comment)
    db.commit()
    db.refresh(new_comment)
    
    # Notify relevant parties
    t = db.query(Task).filter(Task.id == task_id).first()
    if t:
        commenter = db.query(User).filter(User.id == user_id).first()
        commenter_name = commenter.name if commenter else "Someone"
        
        # If commenter is NOT the assignee, notify the assignee (e.g. Manager Feedback)
        if t.assigned_to and t.assigned_to != user_id:
            create_notification(
                db, 
                t.assigned_to, 
                f"New comment on '{t.title}' from {commenter_name}: {comment.comment_text}"
            )
            
        # If commenter is NOT the manager, notify the manager
        project = db.query(Project).filter(Project.id == t.project_id).first()
        if project and project.manager_id and project.manager_id != user_id:
             create_notification(
                db, 
                project.manager_id, 
                f"New comment on '{t.title}' from {commenter_name}"
            )

    return new_comment

@app.get("/comments/{task_id}", response_model=List[TaskCommentOut])
def get_comments(task_id: int, db: Session = Depends(get_db)):
    return db.query(TaskComment).filter(TaskComment.task_id == task_id).all()

# ---------------- STATS ----------------
@app.get("/stats/")
def get_stats(db: Session = Depends(get_db)):
    total_projects = db.query(Project).count()
    total_tasks = db.query(Task).count()
    total_members = db.query(User).count()
    
    pending = db.query(Task).filter(Task.status == "Pending").count()
    completed = db.query(Task).filter(Task.status == "Completed").count()
    in_progress = db.query(Task).filter(Task.status == "In Progress").count()
    
    return {
        "projects": total_projects,
        "tasks": total_tasks,
        "members": total_members,
        "task_stats": {
            "pending": pending,
            "completed": completed,
            "in_progress": in_progress
        }
    }

def _calculate_member_performance(db: Session, member: User):
    # Assigned Count (Active Tickets: Open or In Progress)
    assigned_count = db.query(Ticket).filter(
        Ticket.assigned_member_id == member.id, 
        Ticket.status.in_(["Open", "In Progress"])
    ).count()
    
    # Resolved Count (Closed Tickets)
    resolved_tickets = db.query(Ticket).filter(
        Ticket.assigned_member_id == member.id,
        Ticket.status == "Closed"
    ).all()
    resolved_count = len(resolved_tickets)
    
    # Avg Resolution Time
    total_seconds = 0
    rated_count = 0
    total_rating = 0
    
    for t in resolved_tickets:
        if t.created_at and t.closed_at:
            delta = t.closed_at - t.created_at
            total_seconds += delta.total_seconds()
        
        if t.rating and t.rating > 0:
            total_rating += t.rating
            rated_count += 1
    
    avg_res_time_str = "0h"
    if resolved_count > 0 and total_seconds > 0:
        avg_seconds = total_seconds / resolved_count
        hours = int(avg_seconds // 3600)
        minutes = int((avg_seconds % 3600) // 60)
        avg_res_time_str = f"{hours}h {minutes}m"
        
    avg_rating = 0.0
    if rated_count > 0:
        avg_rating = round(total_rating / rated_count, 1)
        
    # --- TASK METRICS ---
    completed_tasks = db.query(Task).filter(Task.assigned_to == member.id, Task.status == "Completed").all()
    completed_task_count = len(completed_tasks)
    
    task_rating_sum = 0
    rated_task_count = 0
    total_task_seconds = 0
    
    # Calculate Task Rating based on Deadline Compliance + Early Bonus
    for t in completed_tasks:
        t_created = getattr(t, 'created_at', None)
        t_completed = getattr(t, 'completed_at', None)
        if t_created and t_completed:
            delta = t_completed - t_created
            total_task_seconds += delta.total_seconds()

        task_score = 3.0 
        if t.deadline and t.completed_at:
            deadline_dt = datetime.combine(t.deadline, datetime.max.time())
            if t.completed_at <= deadline_dt:
                task_score = 5.0
                # Early bonus logic
                time_saved = deadline_dt - t.completed_at
                days_saved = time_saved.days
                if days_saved >= 5:
                    task_score += 3.0
                elif days_saved >= 3:
                    task_score += 2.0
                elif days_saved >= 1:
                    task_score += 1.0
            else:
                task_score = 2.0
        else:
            task_score = 4.0
        
        task_rating_sum += task_score
        rated_task_count += 1
            
    avg_task_rating = 0.0
    if rated_task_count > 0:
        avg_task_rating = round(task_rating_sum / rated_task_count, 1)

    avg_task_completion_time_str = "0h"
    if completed_task_count > 0 and total_task_seconds > 0:
        avg_seconds = total_task_seconds / completed_task_count
        hours = int(avg_seconds // 3600)
        minutes = int((avg_seconds % 3600) // 60)
        avg_task_completion_time_str = f"{hours}h {minutes}m"

    # --- PERFORMANCE SCORE CALCULATION ---
    score_components = []
    if rated_task_count > 0:
        base_rating_for_score = min(avg_task_rating, 5.0)
        score_components.append(base_rating_for_score)
        
    base_rating = 0.0
    if score_components:
        base_rating = sum(score_components) / len(score_components)
    elif completed_task_count > 0:
        base_rating = 3.0 
        
    perf_score = base_rating * 2
    total_activity = resolved_count + completed_task_count
    perf_score += min(total_activity * 0.1, 2.0)
    perf_score = min(perf_score, 10.0)
    perf_score = round(perf_score, 1)

    # Performance Mark (0-100)
    perf_mark = avg_task_rating * 10
    perf_mark += min(total_activity * 1.0, 20.0)
    perf_mark = min(perf_mark, 100.0)
    perf_mark = round(perf_mark, 1)

    return {
        "assigned_count": assigned_count,
        "resolved_count": resolved_count,
        "avg_res_time_str": avg_res_time_str,
        "avg_rating": avg_rating,
        "perf_score": perf_score,
        "perf_mark": perf_mark,
        "completed_task_count": completed_task_count,
        "avg_task_rating": avg_task_rating,
        "avg_task_completion_time_str": avg_task_completion_time_str
    }

@app.get("/performance-stats/", response_model=List[MemberPerformanceOut])
def get_performance_stats(db: Session = Depends(get_db)):
    members = db.query(User).filter(User.role == "member", User.is_active == True).all()
    stats = []
    for member in members:
        p = _calculate_member_performance(db, member)
        
        # Persist updated score (automatic)
        if member.performance_score != p["perf_score"]:
            member.performance_score = p["perf_score"]
            db.add(member)
        
        stats.append(MemberPerformanceOut(
            member_id=member.id,
            member_name=member.name,
            assigned_count=p["assigned_count"],
            resolved_count=p["resolved_count"],
            avg_resolution_time=p["avg_res_time_str"],
            avg_rating=p["avg_rating"],
            performance_score=p["perf_score"],
            performance_mark=member.performance_mark or 0.0,
            credit_points=member.credit_points or 0,
            completed_tasks=p["completed_task_count"],
            avg_task_rating=p["avg_task_rating"],
            avg_task_completion_time=p["avg_task_completion_time_str"]
        ))
    db.commit()
    stats.sort(key=lambda x: x.performance_score, reverse=True)
    return stats

@app.post("/performance/auto-calculate-marks/")
def auto_calculate_marks(db: Session = Depends(get_db)):
    members = db.query(User).filter(User.role == "member", User.is_active == True).all()
    updated_count = 0
    for member in members:
        p = _calculate_member_performance(db, member)
        member.performance_mark = p["perf_mark"]
        member.performance_score = p["perf_score"]
        db.add(member)
        updated_count += 1
    db.commit()
    return {"message": f"Successfully updated automatic marks for {updated_count} members.", "count": updated_count}

@app.put("/users/{user_id}/performance")
def update_user_performance(user_id: int, update: PerformanceUpdate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    
    if update.performance_mark is not None:
        user.performance_mark = update.performance_mark
    if update.credit_points is not None:
        user.credit_points = update.credit_points
        
    db.commit()
    db.refresh(user)
    return {"message": "Performance updated successfully", "performance_mark": user.performance_mark, "credit_points": user.credit_points}

@app.post("/tickets/{ticket_id}/rate")
def rate_ticket(ticket_id: int, rating_data: dict, db: Session = Depends(get_db)):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    rating = rating_data.get("rating")
    feedback = rating_data.get("feedback")
    
    if rating is not None:
        ticket.rating = rating
    if feedback:
        # Append to existing comments or store in separate field? 
        # Using comments for now or closure_notes? 
        # Actually ticket model has 'rating' but no 'feedback' field specifically for rating comments.
        # We can append to closure_notes or use comments.
        # Let's use closure_notes for simplicity or append to description?
        # Ideally should add feedback column.
        # For now, let's just log it or append to admin_notes/closure_notes
        if ticket.closure_notes:
            ticket.closure_notes += f"\nCustomer Feedback: {feedback}"
        else:
            ticket.closure_notes = f"Customer Feedback: {feedback}"
            
    db.commit()
    return {"message": "Rating submitted successfully"}

@app.post("/performance/calculate-credits/")
def calculate_credits(multiplier: float = 10.0, db: Session = Depends(get_db)):
    agents = db.query(User).filter(User.role == "member", User.is_active == True).all()
    count = 0
    for agent in agents:
        if agent.performance_score:
            # Simple formula: Score * Multiplier
            agent.credit_points = int(agent.performance_score * multiplier)
            count += 1
    db.commit()
    return {"message": f"Updated credit points for {count} agents based on performance score (Multiplier: {multiplier})"}

# ---------------- ANNOUNCEMENTS ----------------
@app.post("/announcements/", response_model=AnnouncementOut)
def create_announcement(announcement: AnnouncementCreate, user_id: int, db: Session = Depends(get_db)):
    new_ann = Announcement(**announcement.dict(), created_by=user_id)
    db.add(new_ann)
    db.commit()
    db.refresh(new_ann)
    return new_ann

@app.get("/announcements/", response_model=List[AnnouncementOut])
def get_announcements(db: Session = Depends(get_db)):
    return db.query(Announcement).order_by(Announcement.created_at.desc()).all()

# ---------------- REPORTS ----------------
# (Moved to New Modules section below)

# ---------------- AI COMMANDS ----------------
# (Merged into single endpoint below)

# ---------------- NOTES ----------------
@app.post("/notes/", response_model=NoteOut)
def create_note(note: NoteCreate, user_id: int, db: Session = Depends(get_db)):
    new_note = Note(**note.dict(), user_id=user_id)
    db.add(new_note)
    db.commit()
    db.refresh(new_note)
    return new_note

@app.get("/notes/{user_id}", response_model=List[NoteOut])
def get_user_notes(user_id: int, db: Session = Depends(get_db)):
    return db.query(Note).filter(Note.user_id == user_id).order_by(Note.created_at.desc()).all()

@app.delete("/notes/{note_id}")
def delete_note(note_id: int, db: Session = Depends(get_db)):
    n = db.query(Note).filter(Note.id == note_id).first()
    if not n:
        raise HTTPException(404, "Note not found")
    db.delete(n)
    db.commit()
    return {"message": "Note deleted"}

# ---------------- NEW MODULES (Bugs, Features, Meetings, Reports) ----------------

# --- BUGS ---
@app.post("/bugs/", response_model=BugOut)
def create_bug(bug: BugCreate, db: Session = Depends(get_db)):
    new_bug = Bug(**bug.dict())
    db.add(new_bug)
    db.commit()
    db.refresh(new_bug)
    return new_bug

@app.get("/bugs/", response_model=List[BugOut])
def get_bugs(db: Session = Depends(get_db)):
    return db.query(Bug).order_by(Bug.created_at.desc()).all()

# --- FEATURES ---
@app.post("/features/", response_model=FeatureRequestOut)
def create_feature(feature: FeatureRequestCreate, db: Session = Depends(get_db)):
    new_feature = FeatureRequest(**feature.dict())
    db.add(new_feature)
    db.commit()
    db.refresh(new_feature)
    return new_feature

@app.get("/features/", response_model=List[FeatureRequestOut])
def get_features(db: Session = Depends(get_db)):
    return db.query(FeatureRequest).order_by(FeatureRequest.created_at.desc()).all()

# --- MEETINGS ---
@app.post("/meetings/", response_model=MeetingOut)
def create_meeting(meeting: MeetingCreate, user_id: int, db: Session = Depends(get_db)):
    new_meeting = Meeting(**meeting.dict(), created_by=user_id)
    db.add(new_meeting)
    db.commit()
    db.refresh(new_meeting)
    return new_meeting

@app.get("/meetings/", response_model=List[MeetingOut])
def get_meetings(db: Session = Depends(get_db)):
    return db.query(Meeting).order_by(Meeting.date_time.desc()).all()

# --- REPORTS ---
# (Already defined above)


# --- PROJECT LOGS ---
@app.get("/project_logs/", response_model=List[ProjectLogOut])
def get_project_logs(db: Session = Depends(get_db)):
    return db.query(ProjectLog).options(joinedload(ProjectLog.performed_by_user)).order_by(ProjectLog.timestamp.desc()).all()

@app.post("/project_logs/", response_model=ProjectLogOut)
def create_project_log(log: ProjectLogCreate, db: Session = Depends(get_db)):
    # This endpoint allows manual logging if needed
    l = ProjectLog(**log.dict())
    db.add(l)
    db.commit()
    db.refresh(l)
    return l

# ---------------- AI SERVICE ----------------
@app.post("/ai-command/")
def ai_command(req: AICommandRequest, db: Session = Depends(get_db)):
    """
    Simple rule-based NLP for 'Natural Language Commands'
    Input: { "text": "create task Fix Login Bug for Project Alpha", "user_id": 1 }
    """
    text = req.text.lower()
    user_id = req.user_id

    if not text:
        return {"status": "error", "message": "No text provided"}

    # 1. Create Task
    if "create task" in text:
        # Expected format: "create task [title] priority [high/medium/low]"
        # Simple extraction
        if "create task" in text:
            title_part = text.split("create task")[1].strip()
        else:
            title_part = text
            
        priority = "Medium"
        if "priority high" in title_part:
            priority = "High"
            title_part = title_part.replace("priority high", "").strip()
        elif "priority low" in title_part:
            priority = "Low"
            title_part = title_part.replace("priority low", "").strip()
        
        new_task = Task(
            title=title_part.capitalize(),
            description="Created via AI Assistant",
            status="Pending",
            priority=priority,
            created_by_role="AI",
            assigned_to=user_id,  # Assign to self by default
            deadline=date.today()
        )
        db.add(new_task)
        db.commit()
        return {"status": "success", "message": f"Task '{title_part}' created with {priority} priority."}

    # 2. Show Tasks (Advanced)
    elif any(x in text for x in ["show my tasks", "list tasks", "my tasks", "pending tasks", "completed tasks", "deadline tasks"]):
        user = db.query(User).filter(User.id == user_id).first()
        is_manager = user.role in ["manager", "admin"]
        
        # Base query
        q = db.query(Task)
        
        # Contextual filtering
        if "pending" in text:
            q = q.filter(Task.status == "Pending")
            status_label = "Pending"
        elif "completed" in text:
            q = q.filter(Task.status == "Completed")
            status_label = "Completed"
        else:
            status_label = "All"
            
        # Role-based filtering
        if is_manager:
            # Manager sees all (or filtered by their projects if we were strict, but let's show all for visibility)
            pass 
        else:
            # Member sees only assigned
            q = q.filter(Task.assigned_to == user_id)

        # Deadline filtering
        if "deadline" in text:
            today = date.today()
            # Tasks due in next 7 days or overdue
            q = q.filter(Task.deadline != None)
            tasks = q.all()
            # Filter in python for complex date math if needed, or simple query
            # Let's just return tasks sorted by deadline
            tasks = sorted([t for t in tasks if t.deadline], key=lambda x: x.deadline)
            if not tasks:
                 return {"status": "success", "message": "No upcoming deadlines found."}
            msg = "Upcoming Deadlines:\n" + "\n".join([f"- {t.title} ({t.deadline}): {t.status}" for t in tasks[:5]])
            return {"status": "success", "message": msg}

        tasks = q.limit(5).all()
        if not tasks:
            return {"status": "success", "message": f"No {status_label.lower()} tasks found."}
        
        task_list = ", ".join([f"{t.title} ({t.status})" for t in tasks])
        return {"status": "success", "message": f"Here are the {status_label.lower()} tasks: {task_list}"}

    # 3. Create Project
    elif "create project" in text:
        name = text.split("create project")[1].strip()
        new_proj = Project(
            name=name.capitalize(),
            description="Created via AI",
            status="Not Started",
            manager_id=user_id
        )
        db.add(new_proj)
        db.commit()
        return {"status": "success", "message": f"Project '{name}' created."}

    # 4. Project Status (Advanced)
    elif "project status" in text or "how is project" in text:
        # Try to find project name
        projects = db.query(Project).all()
        target_project = None
        for p in projects:
            if p.name.lower() in text:
                target_project = p
                break
        
        if target_project:
            total = len(target_project.tasks)
            completed = len([t for t in target_project.tasks if t.status == "Completed"])
            pending = total - completed
            return {"status": "success", "message": f"Project '{target_project.name}': {total} tasks ({completed} completed, {pending} pending). Status: {target_project.status}."}
        else:
            # List all projects
            summary = ", ".join([f"{p.name} ({p.status})" for p in projects[:5]])
            return {"status": "success", "message": f"Projects: {summary}. Ask 'how is project [name]' for details."}

    # 5. Overdue Tasks
    elif "overdue" in text:
        today = date.today()
        q = db.query(Task).filter(Task.status != "Completed", Task.deadline != None, Task.deadline < today)
        
        # Manager sees all, Member sees assigned
        user = db.query(User).filter(User.id == user_id).first()
        if user.role not in ["manager", "admin"]:
            q = q.filter(Task.assigned_to == user_id)
            
        tasks = q.all()
        if not tasks:
            return {"status": "success", "message": "No overdue tasks found."}
        
        overdue_list = ", ".join([f"{t.title} (Due: {t.deadline})" for t in tasks[:5]])
        return {"status": "success", "message": f"Overdue Tasks: {overdue_list}"}

    # 6. Team Workload (Manager Only)
    elif ("team workload" in text or "who is busy" in text) and db.query(User).filter(User.id == user_id).first().role in ["manager", "admin"]:
        # Get counts of pending tasks per user
        users = db.query(User).all()
        workload = []
        for u in users:
            count = db.query(Task).filter(Task.assigned_to == u.id, Task.status != "Completed").count()
            if count > 0:
                workload.append(f"{u.name}: {count}")
        
        if not workload:
            return {"status": "success", "message": "No active tasks assigned."}
        return {"status": "success", "message": "Team Workload (Pending Tasks): " + ", ".join(workload)}

    # 7. Recommendations
    elif "recommend" in text or "what should i do" in text or "suggestion" in text:
        # Simple logic: Find high priority pending tasks
        task = db.query(Task).filter(Task.assigned_to == user_id, Task.status != "Completed", Task.priority == "High").first()
        if task:
            return {"status": "success", "message": f"I recommend working on '{task.title}' (High Priority)."}
        else:
            return {"status": "success", "message": "You have no high priority tasks. Good job!"}
    
    # 8. Deadline Check
    elif "deadline" in text or "predict deadline" in text:
        # Check tasks due soon
        today = date.today()
        # simplified check
        tasks = db.query(Task).filter(Task.assigned_to == user_id, Task.deadline != None).all()
        due_soon = [t.title for t in tasks if t.deadline and (t.deadline - today).days <= 3]
        if due_soon:
            return {"status": "success", "message": f"Warning: {', '.join(due_soon)} are due soon!"}
        return {"status": "success", "message": "No immediate deadlines found. For prediction, I suggest a 3-day turnaround for standard tasks."}

    return {"status": "unknown", "message": "I didn't understand that command. Try 'Create task...', 'Show my tasks', or 'What should I do?'"}


# ---------------- UPDATES (For Workflows) ----------------

@app.put("/tickets/{ticket_id}", response_model=TicketOut)
def update_ticket(ticket_id: int, ticket: TicketCreate, db: Session = Depends(get_db)):
    t = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not t:
        raise HTTPException(404, "Ticket not found")
    for key, value in ticket.dict().items():
        setattr(t, key, value)
    db.commit()
    db.refresh(t)
    if t.status and t.status.lower() in ["closed", "resolved"]:
        notify_ticket_closed_external(db, t)
    return t

@app.delete("/tickets/{ticket_id}")
def delete_ticket(ticket_id: int, db: Session = Depends(get_db)):
    t = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not t:
        raise HTTPException(404, "Ticket not found")
    db.delete(t)
    db.commit()
    return {"message": "Ticket deleted"}

@app.put("/invoices/{invoice_id}", response_model=InvoiceOut)
def update_invoice(invoice_id: int, invoice: InvoiceCreate, db: Session = Depends(get_db)):
    i = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not i:
        raise HTTPException(404, "Invoice not found")
    for key, value in invoice.dict().items():
        setattr(i, key, value)
    db.commit()
    db.refresh(i)
    return i

@app.put("/estimates/{estimate_id}", response_model=EstimateOut)
def update_estimate(estimate_id: int, estimate: EstimateCreate, db: Session = Depends(get_db)):
    e = db.query(Estimate).filter(Estimate.id == estimate_id).first()
    if not e:
        raise HTTPException(404, "Estimate not found")
    for key, value in estimate.dict().items():
        setattr(e, key, value)
    db.commit()
    db.refresh(e)
    return e

@app.put("/contracts/{contract_id}", response_model=ContractOut)
def update_contract(contract_id: int, contract: ContractCreate, db: Session = Depends(get_db)):
    c = db.query(Contract).filter(Contract.id == contract_id).first()
    if not c:
        raise HTTPException(404, "Contract not found")
    for key, value in contract.dict().items():
        setattr(c, key, value)
    db.commit()
    db.refresh(c)
    return c

@app.put("/expenses/{expense_id}", response_model=ExpenseOut)
def update_expense(expense_id: int, expense: ExpenseCreate, db: Session = Depends(get_db)):
    e = db.query(Expense).filter(Expense.id == expense_id).first()
    if not e:
        raise HTTPException(404, "Expense not found")
    for key, value in expense.dict().items():
        setattr(e, key, value)
    db.commit()
    db.refresh(e)
    return e

@app.put("/leads/{lead_id}", response_model=LeadOut)
def update_lead(lead_id: int, lead: LeadCreate, db: Session = Depends(get_db)):
    l = db.query(Lead).filter(Lead.id == lead_id).first()
    if not l:
        raise HTTPException(404, "Lead not found")
    for key, value in lead.dict().items():
        setattr(l, key, value)
    db.commit()
    db.refresh(l)
    return l

@app.put("/proposals/{proposal_id}", response_model=ProposalOut)
def update_proposal(proposal_id: int, proposal: ProposalCreate, db: Session = Depends(get_db)):
    p = db.query(Proposal).filter(Proposal.id == proposal_id).first()
    if not p:
        raise HTTPException(404, "Proposal not found")
    for key, value in proposal.dict().items():
        setattr(p, key, value)
    db.commit()
    db.refresh(p)
    return p

# ---------------- CONVERSIONS ----------------

@app.post("/proposals/{proposal_id}/convert")
def convert_proposal(proposal_id: int, db: Session = Depends(get_db)):
    p = db.query(Proposal).filter(Proposal.id == proposal_id).first()
    if not p:
        raise HTTPException(404, "Proposal not found")
    
    # Create Contract
    # Defaulting dates if not present
    start_date = p.date or date.today()
    end_date = p.open_till or (date.today() + timedelta(days=30))
    
    contract = Contract(
        title=f"Contract for {p.subject}",
        value=p.total,
        start_date=start_date,
        end_date=end_date,
        client_id=p.client_id,
        contract_type="Fixed",
        status="Active"
    )
    db.add(contract)
    
    # Create Project
    project = Project(
        name=p.subject,
        description=p.scope_of_work or "Generated from Proposal",
        status="Not Started",
        deadline=end_date
    )
    db.add(project)
    db.flush() # Get project.id
    
    # Create Project Log
    log = ProjectLog(
        project_id=project.id,
        action_type="Proposal Converted",
        performed_by=1, # Assuming admin/system
        old_value="Proposal Status: Sent",
        new_value="Proposal Status: Accepted; Project Created",
        timestamp=datetime.utcnow()
    )
    db.add(log)
    
    # Update Proposal Status
    p.status = "Accepted"
    
    db.commit()
    db.refresh(contract)
    db.refresh(project)
    
    return {
        "message": "Proposal converted successfully",
        "contract_id": contract.id,
        "project_id": project.id,
        "contract": contract,
        "project": project
    }

@app.post("/estimates/{estimate_id}/convert")
def convert_estimate(estimate_id: int, db: Session = Depends(get_db)):
    e = db.query(Estimate).filter(Estimate.id == estimate_id).first()
    if not e:
        raise HTTPException(404, "Estimate not found")
        
    # Create Invoice
    invoice = Invoice(
        invoice_number=f"INV-{e.estimate_number}",
        amount=e.amount,
        status="Draft",
        client_id=e.client_id,
        invoice_date=date.today(),
        due_date=date.today() + timedelta(days=14),
        line_items=e.line_items,
        tax=e.tax
    )
    db.add(invoice)
    
    # Create Project (Optional, but requested in workflow)
    project = Project(
        name=f"Project for Estimate {e.estimate_number}",
        description="Generated from Estimate",
        status="Not Started",
        deadline=e.valid_until or (date.today() + timedelta(days=30))
    )
    db.add(project)
    db.flush()

    # Create Project Log
    log = ProjectLog(
        project_id=project.id,
        action_type="Estimate Converted",
        performed_by=1,
        old_value="Estimate Status: Sent",
        new_value="Estimate Status: Approved; Project Created",
        timestamp=datetime.utcnow()
    )
    db.add(log)
    
    # Update Estimate
    e.status = "Approved"
    e.converted_invoice_id = invoice.id # We need to set this after flush, or just rely on relationship if mapped
    
    db.commit()
    db.refresh(invoice)
    db.refresh(project)
    
    # Update estimate with invoice id
    e.converted_invoice_id = invoice.id
    db.commit()
    
    return {
        "message": "Estimate converted successfully",
        "invoice_id": invoice.id,
        "project_id": project.id,
        "invoice": invoice,
        "project": project
    }

@app.post("/leads/{lead_id}/convert_to_client")
def convert_lead_to_client(lead_id: int, db: Session = Depends(get_db)):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(404, "Lead not found")
    
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == lead.email).first()
    if existing_user:
        return {"message": "User already exists", "user_id": existing_user.id}
    
    # Create Client User
    new_user = User(
        name=lead.name,
        email=lead.email,
        password="client123", # Default password, should be changed
        role="client",
        is_active=True
    )
    db.add(new_user)
    
    # Update Lead status
    lead.status = "Won"
    
    # Create Project Log (System Level)
    log = ProjectLog(
        project_id=None,
        action_type="Lead Converted to Client",
        performed_by=1, # Admin
        old_value=f"Lead Status: {lead.status}",
        new_value="Lead Status: Won; Client User Created",
        timestamp=datetime.utcnow()
    )
    db.add(log)
    
    db.commit()
    db.refresh(new_user)
    
    return {
        "message": "Lead converted to Client successfully",
        "user_id": new_user.id,
        "user": new_user
    }

# ---------------- AI CHAT ----------------

@app.post("/ai/chat", response_model=AIChatResponse)
def ai_chat(req: AIChatRequest, db: Session = Depends(get_db)):
    response = process_chat_query(db, req.user_id, req.message)
    return AIChatResponse(response=response)
