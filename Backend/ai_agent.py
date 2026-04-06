from datetime import datetime, timedelta, date
from sqlalchemy.orm import Session
from sqlalchemy import or_, func, desc
from models import Task, Project, User, Notification, ProjectLog, Ticket, Bug, ProjectMember

def create_notification(db: Session, user_id: int, message: str):
    # Check if a similar notification was sent today to avoid spam
    today_start = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    existing = db.query(Notification).filter(
        Notification.user_id == user_id,
        Notification.message == message,
        Notification.created_at >= today_start
    ).first()
    
    if not existing:
        notif = Notification(user_id=user_id, message=message, created_at=datetime.now())
        db.add(notif)
        db.commit()
        return True
    return False

def check_deadlines_and_notify(db: Session):
    print(f"[{datetime.now()}] AI Agent: Checking deadlines...")
    today = datetime.now().date()
    
    # 1. Fetch active tasks
    tasks = db.query(Task).filter(Task.status != "Completed").all()
    
    admins = db.query(User).filter(User.role == "admin").all()
    
    for task in tasks:
        if not task.deadline:
            continue
            
        # Manager of the project
        manager = None
        if task.project and task.project.manager_id:
             manager = db.query(User).filter(User.id == task.project.manager_id).first()

        # Check for Missed Deadlines
        if task.deadline < today:
            # Mark as Delayed if not already
            if task.status != "Delayed":
                task.status = "Delayed"
                # Log the delay
                log = ProjectLog(
                    project_id=task.project_id,
                    task_id=task.id,
                    action="updated",
                    action_description=f"AI Agent: Marked task '{task.title}' as Delayed due to missed deadline.",
                    is_system_action=True,
                    status_after="Delayed"
                )
                db.add(log)
                db.commit()
            
            # Warning to User
            if task.assigned_to:
                msg = f"Warning: Task '{task.title}' is overdue (Deadline: {task.deadline}). Please update status."
                create_notification(db, task.assigned_to, msg)
            
            # Escalate to Manager
            if manager:
                msg = f"Escalation: Task '{task.title}' (Assigned to: {task.assigned_user.name if task.assigned_user else 'Unassigned'}) is overdue."
                create_notification(db, manager.id, msg)
            
            # Escalate to Admins
            for admin in admins:
                msg = f"Escalation: Task '{task.title}' is overdue."
                create_notification(db, admin.id, msg)

        # Check for Upcoming Deadlines (Tomorrow)
        elif task.deadline == today + timedelta(days=1):
             if task.assigned_to:
                msg = f"Reminder: Task '{task.title}' is due tomorrow ({task.deadline})."
                create_notification(db, task.assigned_to, msg)
    
    print(f"[{datetime.now()}] AI Agent: Deadline check complete.")

def admin_hi_summary(db: Session, user: User) -> str:
    total_tasks = db.query(Task).count()
    open_tasks = db.query(Task).filter(Task.status != "Completed").count()
    today = date.today()
    overdue_tasks = db.query(Task).filter(Task.deadline != None, Task.deadline < today, Task.status != "Completed").count()
    upcoming_window = today + timedelta(days=3)
    upcoming_tasks = db.query(Task).filter(Task.deadline != None, Task.deadline >= today, Task.deadline <= upcoming_window, Task.status != "Completed").count()
    pending_reviews = db.query(Task).filter(Task.review_status == "Pending Review").count()
    open_tickets = db.query(Ticket).filter(Ticket.status == "Open").count()
    parts = []
    parts.append(f"Hello {user.name}, here is your admin summary:")
    parts.append(f"- Tasks: {open_tasks} open out of {total_tasks} total")
    parts.append(f"- Overdue tasks: {overdue_tasks}")
    parts.append(f"- Tasks due in next 3 days: {upcoming_tasks}")
    parts.append(f"- Tasks pending review/approval: {pending_reviews}")
    parts.append(f"- Open support tickets: {open_tickets}")
    parts.append("")
    parts.append("Would you like details on overdue tasks, upcoming deadlines, or pending approvals?")
    return "\n".join(parts)

def manager_hi_summary(db: Session, user: User) -> str:
    today = date.today()
    upcoming_window = today + timedelta(days=3)
    projects = db.query(Project).filter(Project.manager_id == user.id).all()
    if not projects:
        return f"Hi {user.name}, you are not currently managing any active projects."
    project_ids = [p.id for p in projects]
    parts = []
    parts.append(f"Hi {user.name}, here is your manager overview:")
    for p in projects:
        total = db.query(Task).filter(Task.project_id == p.id).count()
        completed = db.query(Task).filter(Task.project_id == p.id, Task.status == "Completed").count()
        overdue = db.query(Task).filter(Task.project_id == p.id, Task.deadline != None, Task.deadline < today, Task.status != "Completed").count()
        parts.append(f"- {p.name}: {p.status} ({completed}/{total} tasks done, {overdue} overdue)")
    overdue_tasks = db.query(Task).filter(Task.project_id.in_(project_ids), Task.deadline != None, Task.deadline < today, Task.status != "Completed").count()
    upcoming_tasks = db.query(Task).filter(Task.project_id.in_(project_ids), Task.deadline != None, Task.deadline >= today, Task.deadline <= upcoming_window, Task.status != "Completed").count()
    parts.append("")
    parts.append(f"Across your projects: {overdue_tasks} tasks overdue, {upcoming_tasks} due in the next 3 days.")
    parts.append("Do you want to see overdue tasks by project or check team workload?")
    return "\n".join(parts)

def member_hi_summary(db: Session, user: User) -> str:
    today = date.today()
    upcoming_window = today + timedelta(days=3)
    tasks = db.query(Task).filter(Task.assigned_to == user.id).all()
    if not tasks:
        return f"Hi {user.name}, you currently have no tasks assigned. Would you like to create or request new work?"
    total_assigned = len(tasks)
    active = [t for t in tasks if t.status != "Completed"]
    overdue = [t for t in active if t.deadline and t.deadline < today]
    upcoming = [t for t in active if t.deadline and today <= t.deadline <= upcoming_window]
    parts = []
    parts.append(f"Hi {user.name}, here is your personal work summary:")
    parts.append(f"- Total tasks assigned: {total_assigned}")
    parts.append(f"- Active tasks: {len(active)}")
    parts.append(f"- Overdue tasks: {len(overdue)}")
    parts.append(f"- Tasks due in next 3 days: {len(upcoming)}")
    if overdue:
        parts.append("")
        parts.append("Overdue items:")
        for t in overdue[:5]:
            parts.append(f"- {t.title} (Due: {t.deadline}, Status: {t.status})")
    parts.append("")
    parts.append("Would you like to focus on overdue work or plan upcoming tasks first?")
    return "\n".join(parts)

def customer_hi_summary(db: Session, user: User) -> str:
    today = date.today()
    projects = db.query(Project).filter(Project.client_id == user.id).all()
    tickets = db.query(Ticket).filter(Ticket.created_by == user.id).order_by(desc(Ticket.created_at)).all()
    parts = []
    parts.append(f"Hi {user.name}, here is a quick summary of your account:")
    if not projects:
        parts.append("- Projects: No active projects found.")
    else:
        parts.append(f"- Projects: {len(projects)} active")
        for p in projects:
            total = db.query(Task).filter(Task.project_id == p.id).count()
            completed = db.query(Task).filter(Task.project_id == p.id, Task.status == "Completed").count()
            percent = int((completed / total) * 100) if total > 0 else 0
            parts.append(f"  • {p.name}: {p.status}, {percent}% completed")
    open_tickets = [t for t in tickets if t.status != "Closed"]
    if not tickets:
        parts.append("- Support: No support tickets on record.")
    else:
        parts.append(f"- Support: {len(open_tickets)} open, {len(tickets) - len(open_tickets)} closed")
        recent = tickets[:3]
        parts.append("  Recent tickets:")
        for t in recent:
            parts.append(f"  • #{t.id} {t.subject}: {t.status}")
    parts.append("")
    parts.append("Would you like more detail on project timelines or on your support tickets?")
    return "\n".join(parts)
def handle_admin_query(db: Session, user: User, msg: str):
    """
    Admin: Full system monitoring, all tasks, all projects, performance, critical issues.
    """
    
    # 1. System Overview / Status
    if any(x in msg for x in ["status", "overview", "summary", "update"]):
        total_projects = db.query(Project).count()
        active_projects = db.query(Project).filter(Project.status == "Active").count()
        delayed_tasks = db.query(Task).filter(Task.status == "Delayed").count()
        open_tickets = db.query(Ticket).filter(Ticket.status == "Open").count()
        
        return (
            f"**System Overview:**\n"
            f"- Total Projects: {total_projects} (Active: {active_projects})\n"
            f"- Delayed Tasks: {delayed_tasks}\n"
            f"- Open Support Tickets: {open_tickets}\n"
            f"Everything is running. Is there a specific area you want to check?"
        )

    # 2. Deadlines / Overdue
    if any(x in msg for x in ["deadline", "overdue", "late"]):
        overdue_tasks = db.query(Task).filter(
            Task.deadline < date.today(), 
            Task.status != "Completed"
        ).limit(5).all()
        
        if not overdue_tasks:
            return "Good news! There are no overdue tasks in the system."
            
        response = "**Critical Overdue Tasks:**\n"
        for t in overdue_tasks:
            assignee = t.assigned_user.name if t.assigned_user else "Unassigned"
            response += f"- {t.title} (Due: {t.deadline}, Assigned: {assignee})\n"
        
        return response + "\nPlease advise managers to take action."

    # 3. Performance
    if "performance" in msg:
        # Simple metric: Users with most completed tasks
        top_users = db.query(User).order_by(desc(User.performance_score)).limit(3).all()
        
        response = "**Top Performers (System-wide):**\n"
        for u in top_users:
            response += f"- {u.name}: Score {u.performance_score}\n"
        return response

    # 4. Critical Issues / Approvals
    if any(x in msg for x in ["issue", "bug", "approval", "pending"]):
        critical_bugs = db.query(Bug).filter(Bug.priority == "High", Bug.status == "Open").count()
        pending_reviews = db.query(Task).filter(Task.review_status == "Pending Review").count()
        
        return (
            f"**Action Required:**\n"
            f"- Critical Bugs: {critical_bugs}\n"
            f"- Tasks Pending Review: {pending_reviews}\n"
        )

    return "I am ready, Administrator. Ask me about system status, deadlines, performance, or critical issues."

def handle_manager_query(db: Session, user: User, msg: str):
    """
    Manager: Projects they manage, their team, their deadlines.
    """
    # Get projects managed by this user
    my_projects = db.query(Project).filter(Project.manager_id == user.id).all()
    my_project_ids = [p.id for p in my_projects]
    
    if not my_projects:
        return "You are not currently managing any active projects."

    # 1. Status / Progress
    if any(x in msg for x in ["status", "progress", "update", "project"]):
        response = "**Your Projects Status:**\n"
        for p in my_projects:
            total = db.query(Task).filter(Task.project_id == p.id).count()
            completed = db.query(Task).filter(Task.project_id == p.id, Task.status == "Completed").count()
            response += f"- {p.name}: {p.status} ({completed}/{total} tasks done)\n"
        return response

    # 2. Deadlines / Overdue
    if any(x in msg for x in ["deadline", "due", "late", "overdue"]):
        overdue = db.query(Task).filter(
            Task.project_id.in_(my_project_ids),
            Task.deadline < date.today(),
            Task.status != "Completed"
        ).all()
        
        if not overdue:
            return "Your projects are on track! No overdue tasks."
            
        response = "**Team Overdue Tasks:**\n"
        for t in overdue:
             assignee = t.assigned_user.name if t.assigned_user else "Unassigned"
             response += f"- {t.title} (Assigned: {assignee})\n"
        return response

    # 3. Team Performance
    if any(x in msg for x in ["team", "performance", "member"]):
        # Find members in my projects
        # This is a bit complex, simplifying to just show names
        response = "**Team Members in your projects:**\n"
        members = db.query(User).join(ProjectMember).filter(ProjectMember.project_id.in_(my_project_ids)).distinct().all()
        
        for m in members:
            # Get pending tasks for this member in my projects
            pending = db.query(Task).filter(
                Task.assigned_to == m.id, 
                Task.project_id.in_(my_project_ids),
                Task.status != "Completed"
            ).count()
            response += f"- {m.name}: {pending} pending tasks\n"
        return response

    return "Manager, I can help with Project Status, Team Deadlines, and Performance tracking."

def handle_customer_query(db: Session, user: User, msg: str):
    """
    Customer: Only their projects, tickets. Polite, strictly no internal info.
    """
    # 1. Project Progress / Timeline
    if any(x in msg for x in ["status", "project", "progress", "timeline", "delivery"]):
        projects = db.query(Project).filter(Project.client_id == user.id).all()
        if not projects:
            return "I don't see any active projects linked to your account at the moment."
        
        response = "Here is the update on your projects:\n"
        for p in projects:
            # Calculate simple percentage
            total = db.query(Task).filter(Task.project_id == p.id).count()
            completed = db.query(Task).filter(Task.project_id == p.id, Task.status == "Completed").count()
            percent = int((completed / total) * 100) if total > 0 else 0
            
            response += f"**{p.name}**\n"
            response += f"Status: {p.status}\n"
            response += f"Progress: {percent}% completed\n"
            if p.deadline:
                response += f"Expected Completion: {p.deadline}\n"
            response += "\n"
        return response

    # 2. Tickets / Support
    if any(x in msg for x in ["ticket", "support", "issue", "help"]):
        tickets = db.query(Ticket).filter(Ticket.created_by == user.id).order_by(desc(Ticket.created_at)).limit(3).all()
        if not tickets:
            return "You have no open support tickets. Let me know if you need to raise one."
        
        response = "**Your Recent Tickets:**\n"
        for t in tickets:
            response += f"- #{t.id} {t.subject}: {t.status}\n"
        return response

    return (
        "Hello! I am here to assist you with your project updates and support tickets. "
        "How can I help you today?"
    )

def handle_member_query(db: Session, user: User, msg: str):
    """
    Member: Their tasks, their deadlines.
    """
    # 1. My Tasks
    if any(x in msg for x in ["task", "work", "todo", "status"]):
        tasks = db.query(Task).filter(Task.assigned_to == user.id, Task.status != "Completed").all()
        if not tasks:
            return "You have no pending tasks. Great job!"
        
        response = "**Your Pending Tasks:**\n"
        for t in tasks:
            response += f"- {t.title}: {t.status} (Due: {t.deadline})\n"
        return response

    # 2. Deadlines
    if any(x in msg for x in ["deadline", "due", "when"]):
        tasks = db.query(Task).filter(Task.assigned_to == user.id, Task.status != "Completed").order_by(Task.deadline).all()
        if not tasks:
            return "No upcoming deadlines."
        
        response = "**Your Deadlines:**\n"
        for t in tasks:
             days = (t.deadline - date.today()).days
             if days < 0:
                 response += f"- {t.title}: OVERDUE ({abs(days)} days)\n"
             else:
                 response += f"- {t.title}: Due in {days} days\n"
        return response

    return "I can help you track your Tasks and Deadlines."

def handle_guest_query(msg: str):
    """
    Guest: Not logged in.
    """
    return (
        "Hello! I am Nexora, the ProManage AI assistant. "
        "I can help you with your tasks and projects once you are logged in. "
        "Please log in to access your personalized dashboard."
    )

def process_chat_query(db: Session, user_id: int, message: str):
    msg = message.lower().strip()
    
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return handle_guest_query(msg)
    
    role = user.role.lower()
    normalized = msg.replace("!", "").replace(".", "").strip()
    if normalized in ["hi", "hello", "hey", "hai"]:
        if role == "admin":
            return admin_hi_summary(db, user)
        elif role == "manager":
            return manager_hi_summary(db, user)
        elif role == "customer":
            return customer_hi_summary(db, user)
        else:
            return member_hi_summary(db, user)
    
    if role == "admin":
        return handle_admin_query(db, user, msg)
    elif role == "manager":
        return handle_manager_query(db, user, msg)
    elif role == "customer":
        return handle_customer_query(db, user, msg)
    else:
        return handle_member_query(db, user, msg)
