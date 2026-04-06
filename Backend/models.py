from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, Date, Float, Text
from datetime import datetime
from sqlalchemy.orm import relationship
from db import Base

class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String)
    description = Column(String)
    status = Column(String)
    priority = Column(String)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    created_by_role = Column(String)
    deadline = Column(Date)
    
    # Review & Points
    completed_at = Column(DateTime, nullable=True)
    quality_rating = Column(Integer, default=0) # 0-5 stars
    feedback = Column(Text, nullable=True)
    review_status = Column(String(50), nullable=True) # Approved, Needs Correction
    review_notes = Column(Text, nullable=True)
    reviewed_by = Column(Integer, nullable=True)
    reviewed_at = Column(DateTime, nullable=True)

    # Polymorphic relation for "Related To"
    related_to_type = Column(String, nullable=True) # e.g., "project", "ticket", "lead"
    related_to_id = Column(Integer, nullable=True)

    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    assigned_user = relationship("User", back_populates="tasks")
    project = relationship("Project", back_populates="tasks")


class TaskComment(Base):
    __tablename__ = "task_comments"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"))
    user_id = Column(Integer, ForeignKey("users.id"))
    comment_text = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User")

class TaskAttachment(Base):
    __tablename__ = "task_attachments"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"))
    file_name = Column(String(255))
    file_path = Column(String(255))
    uploaded_at = Column(DateTime, default=datetime.utcnow)

class Status(Base):
    __tablename__ = "status_master"

    id = Column(Integer, primary_key=True, index=True)
    status_name = Column(String(50))

class Priority(Base):
    __tablename__ = "priority_master"

    id = Column(Integer, primary_key=True, index=True)
    priority_name = Column(String(50))

class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    report_title = Column(String(150))
    report_type = Column(String(100))
    generated_by = Column(Integer, ForeignKey("users.id")) # Admin who generated it
    project_id = Column(Integer, ForeignKey("projects.id"))
    client_id = Column(Integer, ForeignKey("users.id")) # Customer it is sent to
    content = Column(Text) # The actual report content
    status = Column(String(50), default="Draft") # Draft, Sent, Reviewed, Approved, Needs Correction
    feedback = Column(Text, nullable=True) # Customer feedback
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    project = relationship("Project")
    client = relationship("User", foreign_keys=[client_id])
    generator = relationship("User", foreign_keys=[generated_by])

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))
    email = Column(String(100), unique=True)
    password = Column(String(100))
    role = Column(String(50)) # admin, manager, member
    
    position = Column(String(100), nullable=True)
    bio = Column(String(500), nullable=True)
    company_name = Column(String(100), nullable=True)
    is_active = Column(Boolean, default=True)

    credit_points = Column(Integer, default=0)
    performance_score = Column(Float, default=0.0)
    performance_mark = Column(Float, default=0.0)

    login_count = Column(Integer, default=0)
    is_logged_in = Column(Boolean, default=False)
    last_login = Column(DateTime)

    tasks = relationship("Task", back_populates="assigned_user")
    assigned_projects = relationship("ProjectMember", back_populates="user", cascade="all, delete-orphan")
    # projects_managed defined below to avoid ambiguous FK error


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))
    description = Column(String(255))
    status = Column(String(50))
    deadline = Column(Date)
    company_name = Column(String(100), nullable=True)
    manager_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    client_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)

    manager = relationship("User", foreign_keys=[manager_id], back_populates="projects_managed")
    client = relationship("User", foreign_keys=[client_id])
    tasks = relationship("Task", back_populates="project")
    members = relationship("ProjectMember", back_populates="project", cascade="all, delete-orphan")

class ProjectMember(Base):
    __tablename__ = "project_members"
    project_id = Column(Integer, ForeignKey("projects.id"), primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    is_project_head = Column(Boolean, default=False)
    
    project = relationship("Project", back_populates="members")
    user = relationship("User", back_populates="assigned_projects")

User.projects_managed = relationship("Project", foreign_keys=[Project.manager_id], back_populates="manager")

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    message = Column(String(255))
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="notifications")

User.notifications = relationship("Notification", back_populates="user")

class Ticket(Base):
    __tablename__ = "tickets"
    id = Column(Integer, primary_key=True, index=True)
    subject = Column(String(150))
    status = Column(String(50)) # Open, In Progress, Closed
    priority = Column(String(50)) # Low, Medium, High
    description = Column(Text, nullable=True)
    category = Column(String(50), nullable=True) # Bug, Feature, Support, Maintenance
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    assigned_manager_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    assignment_date = Column(DateTime, nullable=True)
    assigned_member_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    due_date = Column(Date, nullable=True)
    sla_deadline = Column(Date, nullable=True)
    expected_completion_date = Column(Date, nullable=True)
    preferred_contact_method = Column(String(50), nullable=True) # Email, Phone
    attachments = Column(Text, nullable=True) # JSON string for paths
    comments = Column(Text, nullable=True) # JSON string or text
    admin_notes = Column(Text, nullable=True)
    review_status = Column(String(50), nullable=True) # Approved, Need Clarification
    reviewed_at = Column(DateTime, nullable=True)
    reopen_count = Column(Integer, default=0)
    escalation_level = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    closed_at = Column(DateTime, nullable=True)
    closed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    closure_notes = Column(Text, nullable=True)
    rating = Column(Integer, default=0) # 0-5 stars

    assigned_manager = relationship("User", foreign_keys=[assigned_manager_id])
    assigned_member = relationship("User", foreign_keys=[assigned_member_id])
    creator = relationship("User", foreign_keys=[created_by])

class Invoice(Base):
    __tablename__ = "invoices"
    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String(50), unique=True)
    amount = Column(Integer) # Total amount
    status = Column(String(50)) # Draft, Sent, Paid, Overdue
    client_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    invoice_date = Column(Date, nullable=True)
    due_date = Column(Date, nullable=True)
    linked_project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    line_items = Column(Text, nullable=True) # JSON string: [{desc, qty, rate, amount}]
    tax = Column(Float, default=0.0)
    discount = Column(Float, default=0.0)
    payment_method = Column(String(50), nullable=True)
    payment_reference_id = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Estimate(Base):
    __tablename__ = "estimates"
    id = Column(Integer, primary_key=True, index=True)
    estimate_number = Column(String(50), unique=True)
    amount = Column(Integer)
    status = Column(String(50)) # Draft, Sent, Approved, Rejected
    client_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    valid_until = Column(Date, nullable=True)
    line_items = Column(Text, nullable=True) # JSON string
    estimated_hours = Column(Integer, nullable=True)
    tax = Column(Float, default=0.0)
    converted_invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Contract(Base):
    __tablename__ = "contracts"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150)) # Changed from subject to title per request
    value = Column(Integer)
    start_date = Column(Date)
    end_date = Column(Date)
    client_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    payment_terms = Column(Text, nullable=True)
    contract_type = Column(String(50), nullable=True) # Fixed, Hourly
    renewal_option = Column(Boolean, default=False)
    signed_document_path = Column(String(255), nullable=True)
    status = Column(String(50), default="Active") # Active, Expired, Terminated
    created_at = Column(DateTime, default=datetime.utcnow)

class Expense(Base):
    __tablename__ = "expenses"
    id = Column(Integer, primary_key=True, index=True)
    note = Column(String(255))
    amount = Column(Integer)
    date = Column(Date)
    category = Column(String(100)) # Travel, Software, Salary
    payment_method = Column(String(50), nullable=True)
    linked_project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    receipt_path = Column(String(255), nullable=True)
    reimbursable = Column(Boolean, default=False)
    approved_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Lead(Base):
    __tablename__ = "leads"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100))
    status = Column(String(50)) # New, Contacted, Qualified, Won, Lost
    source = Column(String(100))
    email = Column(String(100))
    phone = Column(String(50), nullable=True)
    interest_level = Column(String(50), nullable=True)
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)
    follow_up_date = Column(Date, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Proposal(Base):
    __tablename__ = "proposals"
    id = Column(Integer, primary_key=True, index=True)
    subject = Column(String(150))
    total = Column(Integer)
    date = Column(Date)
    open_till = Column(Date)
    status = Column(String(50)) # Draft, Sent, Accepted, Rejected
    to_lead = Column(Integer, ForeignKey("leads.id"), nullable=True)
    client_id = Column(Integer, ForeignKey("users.id"), nullable=True) # Can also be to a client
    scope_of_work = Column(Text, nullable=True)
    deliverables = Column(Text, nullable=True)
    timeline = Column(String(255), nullable=True)
    cost_breakdown = Column(Text, nullable=True) # JSON
    terms_conditions = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class ProjectLog(Base):
    __tablename__ = "project_logs"
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=True)
    
    action = Column(String(50)) # created, updated, assigned, completed, reviewed
    action_description = Column(String(255))
    
    performed_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_role = Column(String(50), nullable=True)
    
    status_before = Column(String(50), nullable=True)
    status_after = Column(String(50), nullable=True)
    priority_before = Column(String(50), nullable=True)
    priority_after = Column(String(50), nullable=True)
    
    is_system_action = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    # Legacy/Generic fields (keep for compatibility or detailed diffs)
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    ip_address = Column(String(50), nullable=True)
    action_type = Column(String(100), nullable=True) # Keeping for backward compat if needed, or map to 'action'

    performed_by_user = relationship("User", foreign_keys=[performed_by])

class Announcement(Base):
    __tablename__ = "announcements"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150))
    content = Column(String(500))
    created_at = Column(DateTime, default=datetime.utcnow)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)

class Note(Base):
    __tablename__ = "notes"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    content = Column(String(1000))
    created_at = Column(DateTime, default=datetime.utcnow)

class Bug(Base):
    __tablename__ = "bugs"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150))
    description = Column(String(500))
    status = Column(String(50)) # Open, Fixed, Closed
    priority = Column(String(50))
    deadline = Column(Date)
    reported_by = Column(Integer, ForeignKey("users.id"))
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class FeatureRequest(Base):
    __tablename__ = "feature_requests"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150))
    description = Column(String(500))
    status = Column(String(50)) # Requested, Approved, Implemented
    priority = Column(String(50))
    deadline = Column(Date, nullable=True)
    requested_by = Column(Integer, ForeignKey("users.id"))
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Meeting(Base):
    __tablename__ = "meetings"
    id = Column(Integer, primary_key=True, index=True)
    subject = Column(String(150))
    description = Column(String(500))
    date_time = Column(DateTime)
    created_by = Column(Integer, ForeignKey("users.id"))
    attendees = Column(String(500)) # JSON string of user IDs or emails
    created_at = Column(DateTime, default=datetime.utcnow)
