
# ---------------- REPORTS ----------------

@app.post("/reports/", response_model=ReportOut)
def create_report(report: ReportCreate, db: Session = Depends(get_db), current_user_id: int = 1): # Assuming admin for now or pass via header
    # In real app, get current_user from token. For now, assuming passed or default to admin(1)
    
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

@app.get("/reports/", response_model=List[ReportOut])
def get_reports(
    db: Session = Depends(get_db), 
    user_id: Optional[int] = None, 
    role: Optional[str] = None
):
    query = db.query(Report)
    if user_id and role:
        if role.lower() == "customer":
            query = query.filter(Report.client_id == user_id)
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
