from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime

# -------- USER (Replaces Member) --------
class UserBase(BaseModel):
    name: str
    email: str
    role: str
    position: Optional[str] = None
    bio: Optional[str] = None
    company_name: Optional[str] = None
    is_active: bool = True

class UserCreate(UserBase):
    password: str

class UserUpdate(UserBase):
    password: Optional[str] = None

class UserOut(UserBase):
    id: int
    login_count: Optional[int] = 0
    is_logged_in: Optional[bool] = False
    last_login: Optional[datetime] = None
    credit_points: Optional[int] = 0
    performance_score: Optional[float] = 0.0
    performance_mark: Optional[float] = 0.0

    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    email: str
    password: str
    role: str

# -------- TASK COMMENT --------
class TaskCommentCreate(BaseModel):
    comment_text: str

class TaskCommentOut(BaseModel):
    id: int
    task_id: int
    user_id: int
    comment_text: str
    created_at: datetime
    user: Optional[UserOut] = None

    class Config:
        from_attributes = True

# -------- PROJECT --------
class ProjectCreate(BaseModel):
    name: str
    description: str
    status: str
    deadline: Optional[date] = None
    manager_id: Optional[int] = None
    company_name: Optional[str] = None
    client_id: Optional[int] = None

class ProjectMemberOut(BaseModel):
    user_id: int
    project_id: int
    is_project_head: bool
    user: Optional[UserOut] = None

    class Config:
        from_attributes = True

class ProjectOut(ProjectCreate):
    id: int
    client_id: Optional[int] = None
    created_at: datetime
    manager: Optional[UserOut] = None
    members: List[ProjectMemberOut] = []

    class Config:
        from_attributes = True

class ProjectAssign(BaseModel):
    user_ids: List[int]

# -------- TASK --------
class TaskCreate(BaseModel):
    title: str
    description: str
    status: str
    priority: str
    project_id: Optional[int] = None
    deadline: Optional[date] = None
    assigned_to: Optional[int] = None
    related_to_type: Optional[str] = None
    related_to_id: Optional[int] = None

class TaskReview(BaseModel):
    review_status: str
    review_notes: Optional[str] = None
    quality_rating: Optional[int] = 0

class TaskOut(TaskCreate):
    id: int
    created_by_role: Optional[str] = None
    assigned_user: Optional[UserOut] = None
    project: Optional[ProjectOut] = None
    comments: List[TaskCommentOut] = []

    completed_at: Optional[datetime] = None
    quality_rating: Optional[int] = 0
    feedback: Optional[str] = None
    review_status: Optional[str] = None
    review_notes: Optional[str] = None

    class Config:
        from_attributes = True

# -------- NOTIFICATION --------
class NotificationCreate(BaseModel):
    user_id: int
    message: str

class NotificationOut(BaseModel):
    id: int
    user_id: Optional[int] = None
    message: str
    is_read: bool
    created_at: datetime
    user: Optional[UserOut] = None
    
    class Config:
        from_attributes = True

# -------- TICKET --------
class TicketCreate(BaseModel):
    subject: str
    priority: str
    status: Optional[str] = "Open"
    description: Optional[str] = None
    category: Optional[str] = None
    project_id: Optional[int] = None
    created_by: Optional[int] = None
    assigned_manager_id: Optional[int] = None
    assigned_member_id: Optional[int] = None
    due_date: Optional[date] = None
    sla_deadline: Optional[date] = None
    expected_completion_date: Optional[date] = None
    preferred_contact_method: Optional[str] = None
    attachments: Optional[str] = None
    comments: Optional[str] = None
    admin_notes: Optional[str] = None
    review_status: Optional[str] = None
    reopen_count: Optional[int] = 0
    escalation_level: Optional[int] = 0
    closure_notes: Optional[str] = None
    rating: Optional[int] = 0

class TicketUpdate(BaseModel):
    subject: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    project_id: Optional[int] = None
    assigned_manager_id: Optional[int] = None
    assigned_member_id: Optional[int] = None
    due_date: Optional[date] = None
    sla_deadline: Optional[date] = None
    expected_completion_date: Optional[date] = None
    preferred_contact_method: Optional[str] = None
    attachments: Optional[str] = None
    comments: Optional[str] = None
    admin_notes: Optional[str] = None
    review_status: Optional[str] = None
    reopen_count: Optional[int] = None
    escalation_level: Optional[int] = None
    closure_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    assignment_date: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    closed_by: Optional[int] = None
    rating: Optional[int] = None

class TicketOut(TicketCreate):
    id: int
    created_at: datetime
    reviewed_at: Optional[datetime] = None
    assignment_date: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    closed_by: Optional[int] = None
    rating: Optional[int] = None
    
    assigned_manager: Optional[UserOut] = None
    assigned_member: Optional[UserOut] = None
    creator: Optional[UserOut] = None

    class Config:
        from_attributes = True

# -------- INVOICE --------
class InvoiceCreate(BaseModel):
    invoice_number: str
    amount: int
    status: str
    client_id: Optional[int] = None
    invoice_date: Optional[date] = None
    due_date: Optional[date] = None
    linked_project_id: Optional[int] = None

class InvoiceOut(InvoiceCreate):
    id: int
    class Config:
        from_attributes = True

# -------- ESTIMATE --------
class EstimateCreate(BaseModel):
    estimate_number: str
    amount: int
    status: str
    client_id: Optional[int] = None
    valid_until: Optional[date] = None
    line_items: Optional[str] = None
    estimated_hours: Optional[int] = None
    tax: Optional[float] = 0.0
    converted_invoice_id: Optional[int] = None

class EstimateOut(EstimateCreate):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

# -------- CONTRACT --------
class ContractCreate(BaseModel):
    title: str
    value: int
    start_date: date
    end_date: date
    client_id: Optional[int] = None
    payment_terms: Optional[str] = None
    contract_type: Optional[str] = None
    renewal_option: Optional[bool] = False
    signed_document_path: Optional[str] = None
    status: Optional[str] = "Active"

class ContractOut(ContractCreate):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

# -------- EXPENSE --------
class ExpenseCreate(BaseModel):
    note: str
    amount: int
    date: date
    category: str
    payment_method: Optional[str] = None
    linked_project_id: Optional[int] = None
    receipt_path: Optional[str] = None
    reimbursable: Optional[bool] = False
    approved_by_id: Optional[int] = None

class ExpenseOut(ExpenseCreate):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

# -------- LEAD --------
class LeadCreate(BaseModel):
    name: str
    status: str
    source: str
    email: str
    phone: Optional[str] = None
    interest_level: Optional[str] = None
    assigned_to: Optional[int] = None
    follow_up_date: Optional[date] = None
    notes: Optional[str] = None

class LeadOut(LeadCreate):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

# -------- PROPOSAL --------
class ProposalCreate(BaseModel):
    subject: str
    total: int
    date: date
    open_till: date
    status: str
    to_lead: Optional[int] = None
    client_id: Optional[int] = None
    scope_of_work: Optional[str] = None
    deliverables: Optional[str] = None
    timeline: Optional[str] = None
    cost_breakdown: Optional[str] = None
    terms_conditions: Optional[str] = None

class ProposalOut(ProposalCreate):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

# -------- ANNOUNCEMENT --------
class AnnouncementCreate(BaseModel):
    title: str
    content: str

class AnnouncementOut(AnnouncementCreate):
    id: int
    created_at: datetime
    created_by: Optional[int] = None
    class Config:
        from_attributes = True

# -------- NOTE --------
class NoteCreate(BaseModel):
    content: str

class NoteOut(NoteCreate):
    id: int
    user_id: int
    created_at: datetime
    class Config:
        from_attributes = True

# -------- BUG --------
class BugCreate(BaseModel):
    title: str
    description: str
    status: str
    priority: str
    deadline: date
    reported_by: int
    assigned_to: Optional[int] = None

class BugOut(BugCreate):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

# -------- FEATURE REQUEST --------
class FeatureRequestCreate(BaseModel):
    title: str
    description: str
    status: str
    priority: str
    deadline: Optional[date] = None
    requested_by: int
    assigned_to: Optional[int] = None

class FeatureRequestOut(FeatureRequestCreate):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

# -------- MEETING --------
class MeetingCreate(BaseModel):
    subject: str
    description: str
    date_time: datetime
    created_by: int
    attendees: str

class MeetingOut(MeetingCreate):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

# -------- REPORT --------
class ReportCreate(BaseModel):
    report_title: str
    report_type: str
    project_id: int
    client_id: int
    content: str
    status: Optional[str] = "Draft"

class ReportUpdate(BaseModel):
    report_title: Optional[str] = None
    report_type: Optional[str] = None
    content: Optional[str] = None
    status: Optional[str] = None
    feedback: Optional[str] = None

class ReportOut(ReportCreate):
    id: int
    generated_by: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    feedback: Optional[str] = None
    
    project: Optional[ProjectOut] = None
    client: Optional[UserOut] = None
    generator: Optional[UserOut] = None

    class Config:
        from_attributes = True

# -------- PROJECT LOG --------
class ProjectLogCreate(BaseModel):
    project_id: Optional[int] = None
    task_id: Optional[int] = None
    action: Optional[str] = None
    action_description: Optional[str] = None
    performed_by: Optional[int] = None
    user_role: Optional[str] = None
    status_before: Optional[str] = None
    status_after: Optional[str] = None
    priority_before: Optional[str] = None
    priority_after: Optional[str] = None
    is_system_action: bool = False
    
    # Legacy
    action_type: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    ip_address: Optional[str] = None

class ProjectLogOut(ProjectLogCreate):
    id: int
    timestamp: datetime
    performed_by_user: Optional[UserOut] = None # To show name
    
    class Config:
        from_attributes = True

# -------- AI COMMAND --------
class AIChatRequest(BaseModel):
    user_id: int
    message: str

class AIChatResponse(BaseModel):
    response: str

class AICommandRequest(BaseModel):
    command: str

# -------- PERFORMANCE --------
class MemberPerformanceOut(BaseModel):
    member_id: int
    member_name: str
    assigned_count: int
    resolved_count: int
    avg_resolution_time: str
    avg_rating: float
    performance_score: float
    performance_mark: float = 0.0
    credit_points: int
    completed_tasks: Optional[int] = 0
    avg_task_rating: Optional[float] = 0.0
    avg_task_completion_time: Optional[str] = None

class PerformanceUpdate(BaseModel):
    performance_mark: Optional[float] = None
    credit_points: Optional[int] = None
