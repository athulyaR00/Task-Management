import React, { useState, useEffect, useCallback } from "react";
import { API_URL } from "./config";
import NotificationBell from "./NotificationBell";
import { ArrowLeft, Edit, Trash2, Plus, Send, X, Save, MessageSquare, Download, Play, CheckSquare, Bot } from "lucide-react";
import RealisticRobot from "./components/RealisticRobot";

const API = API_URL;

function CustomerDashboard({ user, logout }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [projects, setProjects] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [newTicket, setNewTicket] = useState({
    subject: "",
    priority: "Medium",
    category: "Support",
    description: "",
    project_id: "",
    preferred_contact_method: "Email",
    consent: false
  });
  const [uploadFiles, setUploadFiles] = useState([]);
  const [profile, setProfile] = useState(user || {});
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectDetails, setProjectDetails] = useState(null); // { project, tasks, tickets }
  const [reports, setReports] = useState([]);
  const [editingTicketId, setEditingTicketId] = useState(null);
  
  // Feedback Tab State
  const [pendingFeedback, setPendingFeedback] = useState([]);
  const [feedbackForm, setFeedbackForm] = useState({ ticket_id: null, rating: 5, comment: "" });
  const [showFeedbackFormModal, setShowFeedbackFormModal] = useState(false);

  // Report State
  const [showReportModal, setShowReportModal] = useState(false);
  const [editingReportId, setEditingReportId] = useState(null);
  const [adminId, setAdminId] = useState(1);
  // Feedback Modal State
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [selectedReportId, setSelectedReportId] = useState(null);
  
  const [newReport, setNewReport] = useState({
      project_id: "",
      report_title: "",
      report_type: "Issue Report",
      content: "",
      client_id: 1 // Default to Admin
  });

  const fetchReports = useCallback(() => {
    if (!user.id) return;
    fetch(`${API}/reports/?user_id=${user.id}&role=customer`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to fetch reports");
        return r.json();
      })
      .then(data => {
        if (Array.isArray(data)) setReports(data);
        else setReports([]);
      })
      .catch(err => console.error("Error fetching reports:", err));
  }, [user.id]);


  const fetchProjects = useCallback(() => {
    if (!user.id) return;
    fetch(`${API}/customer-projects/${user.id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to fetch projects");
        return r.json();
      })
      .then(data => {
        if (Array.isArray(data)) setProjects(data);
        else setProjects([]);
      })
      .catch(err => console.error("Error fetching projects:", err));
  }, [user.id]);

  const fetchTickets = useCallback(() => {
    if (!user.id) return;
    fetch(`${API}/tickets/?user_id=${user.id}&role=customer`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to fetch tickets");
        return r.json();
      })
      .then(data => {
        if (Array.isArray(data)) {
            setTickets(data);
            // Filter tickets that are closed but have no rating (0)
            const pending = data.filter(t => t.status === "Closed" && (t.rating === 0 || t.rating === null));
            setPendingFeedback(pending);
        }
        else {
            setTickets([]);
            setPendingFeedback([]);
        }
      })
      .catch(err => console.error("Error fetching tickets:", err));
  }, [user.id]);

  useEffect(() => {
    fetchProjects();
    fetchTickets();
    fetchReports();
    fetch(`${API}/projects/`)
      .then(res => {
        if (!res.ok) throw new Error("Failed to fetch all projects");
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data)) setAllProjects(data);
        else setAllProjects([]);
      })
      .catch(err => console.error("Error fetching all projects:", err));

    // Fetch Admin ID
    fetch(`${API}/users/`)
      .then(r => r.json())
      .then(users => {
          if (Array.isArray(users)) {
            const admin = users.find(u => u.role === 'admin');
            if (admin) setAdminId(admin.id);
          }
      })
      .catch(e => console.error("Error fetching admin", e));
  }, [fetchProjects, fetchTickets, fetchReports]);

  const handleCreateTicket = (e) => {
    e.preventDefault();
    if (!newTicket.project_id) {
      alert("Please select a project");
      return;
    }
    
    const baseData = {
      subject: newTicket.subject,
      priority: newTicket.priority,
      category: newTicket.category,
      description: newTicket.description,
      project_id: parseInt(newTicket.project_id),
      preferred_contact_method: newTicket.preferred_contact_method
    };

    if (!newTicket.consent && !editingTicketId) {
        alert("Please provide your consent to submit the ticket.");
        return;
    }

    if (editingTicketId) {
       fetch(`${API}/tickets/${editingTicketId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(baseData),
      })
      .then(async res => {
        if (!res.ok) {
            const text = await res.text();
            throw new Error(`Failed to update ticket: ${text}`);
        }
        return res.json();
      })
      .then(async () => {
        if (uploadFiles.length > 0) {
          const formData = new FormData();
          uploadFiles.forEach(f => formData.append("files", f));
          await fetch(`${API}/tickets/${editingTicketId}/attachments`, {
            method: "POST",
            body: formData
          }).catch(() => {});
        }
        alert("Ticket updated successfully!");
        setNewTicket({ subject: "", priority: "Medium", category: "Support", description: "", project_id: "", preferred_contact_method: "Email", consent: false });
        setUploadFiles([]);
        setEditingTicketId(null);
        setActiveTab("tickets");
        fetchTickets();
      })
      .catch(err => alert(err.message));
    } else {
      if (!user || !user.id) {
          alert("User session invalid. Please login again.");
          return;
      }
      const createData = {
        ...baseData,
        created_by: user.id,
        status: "Open"
      };
      
      console.log("Creating ticket with data:", createData);

      fetch(`${API}/tickets/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createData),
      })
        .then(async res => {
          if (!res.ok) {
              const text = await res.text();
              throw new Error(`Failed to create ticket: ${text}`);
          }
          return res.json();
        })
        .then(async created => {
          if (uploadFiles.length > 0 && created && created.id) {
            const formData = new FormData();
            uploadFiles.forEach(f => formData.append("files", f));
            await fetch(`${API}/tickets/${created.id}/attachments`, {
              method: "POST",
              body: formData
            }).catch(() => {});
          }
          alert("Ticket created successfully!");
          setNewTicket({ subject: "", priority: "Medium", category: "Support", description: "", project_id: "", preferred_contact_method: "Email", consent: false });
          setUploadFiles([]);
          setActiveTab("tickets");
          fetchTickets();
        })
        .catch(err => {
            console.error("Create ticket error:", err);
            alert(err.message);
        });
    }
  };

  const handleEditTicket = (ticket) => {
    setNewTicket({
      subject: ticket.subject,
      priority: ticket.priority,
      category: ticket.category,
      description: ticket.description,
      project_id: String(ticket.project_id),
      preferred_contact_method: ticket.preferred_contact_method || "Email",
      consent: true
    });
    setUploadFiles([]);
    setEditingTicketId(ticket.id);
    setActiveTab("create-ticket");
  };

  const handleDeleteTicket = (id) => {
    if(!window.confirm("Delete this ticket?")) return;
    fetch(`${API}/tickets/${id}`, { method: "DELETE" })
    .then(res => {
        if(res.ok) {
            alert("Ticket deleted");
            fetchTickets();
        } else {
            alert("Failed to delete ticket");
        }
    });
  };

  const updateProfile = () => {
    const payload = { ...profile };
    if (!payload.password || payload.password.trim() === "") {
        delete payload.password;
    }

    fetch(`${API}/users/${user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).then(res => {
        if(res.ok) alert("Profile Updated!");
        else alert("Update failed");
    });
  };

  const handleUpdateReportStatus = (reportId, status, feedback) => {
    fetch(`${API}/reports/${reportId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, feedback })
    })
    .then(async res => {
        if(!res.ok) {
            const text = await res.text();
            throw new Error(`Failed to update report: ${text}`);
        }
        return res.json();
    })
    .then(() => {
        alert(`Report marked as ${status}`);
        fetchReports();
        // Close modal if open
        setShowFeedbackModal(false);
        setFeedbackText("");
        setSelectedReportId(null);
    })
    .catch(err => alert(err.message));
  };

  const openFeedbackModal = (reportId) => {
      setSelectedReportId(reportId);
      setFeedbackText("");
      setShowFeedbackModal(true);
  };

  const submitFeedback = () => {
      if (!feedbackText.trim()) {
          alert("Feedback is required for requesting changes.");
          return;
      }
      if (selectedReportId) {
          handleUpdateReportStatus(selectedReportId, "Needs Correction", feedbackText);
      }
  };

  const handleCreateReport = (e) => {
      e.preventDefault();
      if (!newReport.project_id) {
          alert("Please select a project");
          return;
      }

      const payload = {
          ...newReport,
          project_id: parseInt(newReport.project_id),
      };

      if (!editingReportId) {
          payload.client_id = adminId; // Always send to Admin
          payload.status = "Sent";
      }

      const url = editingReportId 
          ? `${API}/reports/${editingReportId}`
          : `${API}/reports/?current_user_id=${user.id}`;
      
      const method = editingReportId ? "PUT" : "POST";

      fetch(url, {
          method: method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
      })
      .then(r => {
          if(!r.ok) throw new Error("Failed");
          return r.json();
      })
      .then(() => {
          alert(editingReportId ? "Report updated!" : "Report sent to Admin!");
          setShowReportModal(false);
          setNewReport({ project_id: "", report_title: "", report_type: "Issue Report", content: "", client_id: 1 });
          setEditingReportId(null);
          fetchReports();
      })
      .catch(e => alert(e.message));
  };

  const openEditReport = (report) => {
      setNewReport({
          project_id: String(report.project_id),
          report_title: report.report_title,
          report_type: report.report_type,
          content: report.content,
          client_id: report.client_id,
          status: report.status,
          feedback: report.feedback || ""
      });
      setEditingReportId(report.id);
      setShowReportModal(true);
  };

  const handleSubmitRating = (e) => {
    e.preventDefault();
    if (!feedbackForm.ticket_id) return;
    
    // We can use a specific endpoint or update the ticket directly
    fetch(`${API}/tickets/${feedbackForm.ticket_id}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
            rating: parseInt(feedbackForm.rating), 
            feedback: feedbackForm.comment 
        })
    })
    .then(r => {
        if (!r.ok) throw new Error("Failed to submit rating");
        return r.json();
    })
    .then(() => {
        alert("Thank you for your feedback!");
        setShowFeedbackFormModal(false);
        setFeedbackForm({ ticket_id: null, rating: 5, comment: "" });
        fetchTickets(); // Refresh to remove from pending list
    })
    .catch(e => alert(e.message));
  };

  const openRatingForm = (ticket) => {
    setFeedbackForm({
      ticket_id: ticket.id,
      rating: 5,
      comment: ""
    });
    setActiveTab("feedback");
    setShowFeedbackFormModal(true);
  };

  const getRatedTickets = () => {
    return tickets.filter(t => t.rating && t.rating > 0);
  };

  const Sidebar = () => (
    <div className="sidebar">
      <div className="sidebar-brand">
        <img src="/logo.png" alt="ProManage" className="sidebar-logo-img" />
        <span>ProManage</span>
      </div>
      <nav className="sidebar-nav">
        <div className="sidebar-section-label">CUSTOMER MENU</div>
        <div 
          className="nav-item"
          onClick={() => window.dispatchEvent(new Event('toggle-ai-chat'))}
        >
          <span><Bot size={20} /></span> AI Assistant
        </div>
        <div 
          className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab("dashboard")}
        >
          <span>📊</span> Dashboard
        </div>
        <div 
          className={`nav-item ${activeTab === 'projects' ? 'active' : ''}`}
          onClick={() => setActiveTab("dashboard")}
        >
          <span>📁</span> Projects
        </div>
        <div 
                className={`nav-item ${activeTab === 'tickets' ? 'active' : ''}`}
                onClick={() => setActiveTab("tickets")}
              >
                <span>🎫</span> Support Requests
              </div>

        <div 
          className={`nav-item ${activeTab === 'feedback' ? 'active' : ''}`}
          onClick={() => setActiveTab("feedback")}
        >
          <span>⭐</span> Feedback
        </div>
        <div 
          className={`nav-item ${activeTab === 'create-ticket' ? 'active' : ''}`}
          onClick={() => {
            setNewTicket({ subject: "", priority: "Medium", category: "Support", description: "", project_id: "" });
            setEditingTicketId(null);
            setActiveTab("create-ticket");
          }}
        >
          <span>➕</span>
          <span>Raise Support Request</span>
        </div>
        <div 
          className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab("profile")}
        >
          <span>👤</span>
          <span>My Profile</span>
        </div>
      </nav>
      <div className="sidebar-footer">
        <div className="sidebar-footer-info">
          Logged in as <strong>{user.name}</strong>
          <div style={{fontSize:"0.8em", opacity:0.8}}>{user.company_name}</div>
        </div>
        <button className="btn btn-danger sidebar-footer-btn" onClick={logout}>
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <div className="main-content animate-fade-in">
        <div className="header-actions">
           <NotificationBell user={user} />
        </div>

        {activeTab === "dashboard" && !selectedProject && (
          <div>
            <header className="mb-4">
              <h1 className="section-title">Customer Dashboard</h1>
              <p className="section-subtitle">Welcome back, {user.name} from {user.company_name}</p>
            </header>

            <div className="mb-4">
              <input 
                type="text" 
                placeholder="Search projects..." 
                className="form-input" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{maxWidth: "300px"}}
              />
            </div>

            <h2 className="section-title mb-2">Project Progress</h2>
            <div className="grid-gap-15">
              {projects
                .filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
                .map(p => (
                <div key={p.id} className="card" onClick={() => setSelectedProject(p)} style={{cursor: "pointer", transition: "transform 0.2s"}}>
                  <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"10px"}}>
                    <h3 style={{margin:0}}>{p.name}</h3>
                    <span className={`badge ${p.status === 'Completed' ? 'badge-success' : 'badge-info'}`}>{p.status}</span>
                  </div>
                  <p className="text-muted">{p.description}</p>
                  <div style={{marginTop:"10px", fontSize:"0.9em"}}>
                    <strong>Deadline:</strong> {p.deadline || "None"}
                  </div>
                </div>
              ))}
              {projects.length === 0 && <p className="text-muted">No projects found.</p>}
            </div>
          </div>
        )}

        {activeTab === "dashboard" && selectedProject && (
          <div>
             <button className="btn btn-secondary mb-4" onClick={() => {setSelectedProject(null); setProjectDetails(null);}} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><ArrowLeft size={16} /> Back to Projects</button>
             
             <div className="card mb-4">
               <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"20px"}}>
                  <h1 className="section-title" style={{margin:0}}>{selectedProject.name}</h1>
                  <span className={`badge ${selectedProject.status === 'Completed' ? 'badge-success' : 'badge-info'}`} style={{fontSize:"1rem"}}>{selectedProject.status}</span>
               </div>
               <p style={{fontSize:"1.1rem", color:"#555", marginBottom:"20px"}}>{selectedProject.description}</p>
               
               <div style={{display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(200px, 1fr))", gap:"20px", background:"#f8fafc", padding:"20px", borderRadius:"8px"}}>
                 <div>
                   <label style={{display:"block", fontSize:"0.85rem", color:"#64748b", marginBottom:"5px"}}>DEADLINE</label>
                   <div style={{fontWeight:600}}>{selectedProject.deadline || "N/A"}</div>
                 </div>
                 <div>
                   <label style={{display:"block", fontSize:"0.85rem", color:"#64748b", marginBottom:"5px"}}>CREATED AT</label>
                   <div style={{fontWeight:600}}>{new Date(selectedProject.created_at).toLocaleDateString()}</div>
                 </div>
                 <div>
                   <label style={{display:"block", fontSize:"0.85rem", color:"#64748b", marginBottom:"5px"}}>YOUR ROLE</label>
                   <div style={{fontWeight:600}}>Client / Stakeholder</div>
                 </div>
               </div>
             </div>

             {/* TASK DETAILS */}
             <h3 className="section-title mb-3">Project Tasks</h3>
             <div className="grid-gap-15 mb-4">
               {projectDetails && projectDetails.tasks && projectDetails.tasks.length > 0 ? (
                 projectDetails.tasks.map(task => (
                   <div key={task.id} className="card">
                     <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"10px"}}>
                        <span style={{fontWeight:600}}>{task.title}</span>
                        <span className={`badge ${task.status === 'Completed' ? 'badge-success' : 'badge-info'}`}>{task.status}</span>
                     </div>
                     <p className="text-muted" style={{fontSize:"0.9rem"}}>{task.description}</p>
                     <div style={{fontSize:"0.85rem", color:"#64748b", marginTop:"10px"}}>
                       Deadline: {task.deadline || "None"}
                     </div>
                   </div>
                 ))
               ) : (
                 <p className="text-muted">No tasks visible for this project.</p>
               )}
             </div>

             <h3 className="section-title mb-3">Related Support Requests</h3>
             <div className="grid-gap-15">
                {projectDetails && projectDetails.tickets && projectDetails.tickets.length > 0 ? (
                  projectDetails.tickets.map(t => (
                   <div key={t.id} className="card">
                      <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"10px"}}>
                        <span style={{fontWeight:600}}>#{t.id} - {t.subject}</span>
                        <span className={`badge ${t.status === 'Open' ? 'badge-info' : 'badge-success'}`}>{t.status}</span>
                      </div>
                      <p className="text-muted" style={{fontSize:"0.9rem"}}>{t.description.substring(0, 100)}...</p>
                      {t.closure_notes && (
                        <div style={{marginTop:"10px", padding:"10px", background:"#f0fdf4", borderRadius:"4px", fontSize:"0.9rem"}}>
                           <strong>Resolution:</strong> {t.closure_notes}
                        </div>
                      )}
                   </div>
                ))
               ) : (
                  <p className="text-muted">No tickets raised for this project.</p>
               )}
             </div>
             
             <div style={{marginTop:"20px"}}>
               <button className="btn btn-primary" onClick={() => {
                 setNewTicket({ subject: "", priority: "Medium", category: "Support", description: "", project_id: String(selectedProject.id) });
                 setEditingTicketId(null);
                 setActiveTab("create-ticket");
                 setSelectedProject(null);
               }}>Raise Support Request for this Project</button>
             </div>
          </div>
        )}

        {activeTab === "tickets" && (
          <div>
            <header className="mb-4">
              <h1 className="section-title">My Support Requests</h1>
            </header>
            
            <div className="grid-gap-15">
              {tickets.map(t => {
                const canRate = t.status === "Closed" && (!t.rating || t.rating === 0);
                return (
                  <div key={t.id} className="card">
                    <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"10px"}}>
                      <h3 style={{margin:0, fontSize:"1.2rem"}}>#{t.id} - {t.subject}</h3>
                      <span className={`badge ${
                        t.status === 'Open' ? 'badge-info' :
                        t.status === 'Resolved' || t.status === 'Closed' ? 'badge-success' :
                        'badge-warning'
                      }`}>{t.status}</span>
                    </div>
                    <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:"10px", fontSize:"0.9rem", color:"#555", marginBottom:"10px"}}>
                      <div><strong>Customer ID:</strong> {t.created_by}</div>
                      <div><strong>Category:</strong> {t.category}</div>
                      <div><strong>Priority:</strong> <span className={t.priority === 'High' ? 'text-red' : ''}>{t.priority}</span></div>
                      <div><strong>Project:</strong> {allProjects.find(p=>p.id === t.project_id)?.name || "Unknown"}</div>
                      <div><strong>Created:</strong> {new Date(t.created_at).toLocaleString()}</div>
                      <div><strong>Assigned Manager:</strong> {t.assigned_manager ? t.assigned_manager.name : "Pending"}</div>
                      <div><strong>Assigned Member:</strong> {t.assigned_member ? t.assigned_member.name : "Pending"}</div>
                      {t.rating > 0 && (
                        <div>
                          <strong>Your Rating:</strong>{" "}
                          <span style={{color:"#eab308"}}>{"★".repeat(t.rating)}</span>
                        </div>
                      )}
                    </div>
                    <p style={{background:"#f8fafc", padding:"10px", borderRadius:"8px"}}>{t.description}</p>
                    
                    {t.admin_notes && (
                      <div style={{marginTop:"10px", fontSize:"0.9rem", color:"#64748b"}}>
                        <strong>Member Response:</strong> {t.admin_notes}
                      </div>
                    )}
                    {t.closure_notes && (
                      <div style={{marginTop:"10px", fontSize:"0.9rem", color:"#10b981"}}>
                        <strong>Closure Notes:</strong> {t.closure_notes}
                      </div>
                    )}
                    
                    <div style={{display:"flex", gap:"10px", marginTop:"15px", borderTop:"1px solid #eee", paddingTop:"10px"}}>
                      {canRate && (
                        <button
                          className="btn btn-primary btn-sm"
                          style={{fontSize:"0.8rem", padding:"5px 10px", display:"flex", alignItems:"center", gap:"0.5rem"}}
                          onClick={() => openRatingForm(t)}
                        >
                          Rate Ticket
                        </button>
                      )}
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{fontSize:"0.8rem", padding:"5px 10px", display:"flex", alignItems:"center", gap:"0.5rem"}}
                        onClick={() => handleEditTicket(t)}
                      >
                        <Edit size={14} /> Edit
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        style={{fontSize:"0.8rem", padding:"5px 10px", display:"flex", alignItems:"center", gap:"0.5rem"}}
                        onClick={() => handleDeleteTicket(t.id)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
              {tickets.length === 0 && <p className="text-muted">No support requests raised yet.</p>}
            </div>
          </div>
        )}

        {activeTab === "reports" && (
          <div>
             <header className="header-flex mb-4">
              <div>
                <h1 className="section-title">Project Reports</h1>
                <p className="text-muted">View reports from Admin and send reports to Admin.</p>
              </div>
              <button className="btn btn-primary" onClick={() => {
                  setNewReport({ project_id: "", report_title: "", report_type: "Issue Report", content: "", client_id: 1 });
                  setEditingReportId(null);
                  setShowReportModal(true);
              }}>+ Generate New Report</button>
            </header>

            {/* Report Generation Modal */}
            {showReportModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>{editingReportId ? "Edit Report" : "Generate Report for Admin"}</h2>
                        <form onSubmit={handleCreateReport}>
                            <div className="form-group">
                                <label>Project</label>
                                <select 
                                    className="form-input" 
                                    value={newReport.project_id}
                                    onChange={e => setNewReport({...newReport, project_id: e.target.value})}
                                    required
                                >
                                    <option value="">Select Project</option>
                                    {projects.map(p => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Report Title</label>
                                <input 
                                    type="text" 
                                    className="form-input"
                                    value={newReport.report_title}
                                    onChange={e => setNewReport({...newReport, report_title: e.target.value})}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Report Type</label>
                                <select 
                                    className="form-input"
                                    value={newReport.report_type}
                                    onChange={e => setNewReport({...newReport, report_type: e.target.value})}
                                >
                                    <option>Issue Report</option>
                                    <option>Requirement Update</option>
                                    <option>Feedback</option>
                                    <option>Other</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Content</label>
                                <textarea 
                                    className="form-input"
                                    rows="5"
                                    value={newReport.content}
                                    onChange={e => setNewReport({...newReport, content: e.target.value})}
                                    placeholder="Enter report details..."
                                    required
                                ></textarea>
                            </div>
                            <div className="flex-gap-10" style={{justifyContent:"flex-end", marginTop:"15px"}}>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowReportModal(false)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><X size={16} /> Cancel</button>
                                <button type="submit" className="btn btn-success" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Send size={16} /> {editingReportId ? "Update Report" : "Send to Admin"}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Feedback Modal */}
            {showFeedbackModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2>Request Changes / Feedback</h2>
                        <div className="form-group">
                            <label>Feedback</label>
                            <textarea
                                className="form-input"
                                rows="4"
                                value={feedbackText}
                                onChange={e => setFeedbackText(e.target.value)}
                                placeholder="Describe what needs to be changed..."
                            />
                        </div>
                        <div className="flex-gap-10" style={{justifyContent:"flex-end", marginTop:"15px"}}>
                            <button className="btn btn-secondary" onClick={() => setShowFeedbackModal(false)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><X size={16} /> Cancel</button>
                            <button className="btn btn-warning" onClick={submitFeedback} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Send size={16} /> Submit Request</button>
                        </div>
                    </div>
                </div>
            )}

            <div className="card">
                <div className="table-responsive">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Title</th>
                                <th>Type</th>
                                <th>Status</th>
                                <th>Created At</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reports.map(r => (
                                <tr key={r.id}>
                                    <td>{r.id}</td>
                                    <td>{r.report_title}</td>
                                    <td>{r.report_type}</td>
                                    <td>
                                        <span className={`badge ${
                                            r.status === 'Sent' ? 'badge-info' :
                                            r.status === 'Approved' ? 'badge-success' :
                                            r.status === 'Needs Correction' ? 'badge-warning' :
                                            'badge-secondary'
                                        }`}>{r.status}</span>
                                    </td>
                                    <td>{new Date(r.created_at).toLocaleDateString()}</td>
                                    <td>
                                        <div style={{display:"flex", gap:"5px"}}>
                                            <button className="btn btn-primary btn-sm" onClick={() => openEditReport(r)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Edit size={14} /> View/Edit</button>
                                            <button className="btn btn-warning btn-sm" onClick={() => openFeedbackModal(r.id)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><MessageSquare size={14} /> Request Changes</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {reports.length === 0 && (
                                <tr><td colSpan="6" className="text-center">No reports found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
          </div>
        )}

        {activeTab === "feedback" && (
          <div className="animate-fade-in">
            <header className="mb-4">
              <h1 className="section-title">Feedback & Ratings</h1>
              <p className="section-subtitle">
                Share your experience on resolved support requests to help us continuously improve our service.
              </p>
            </header>

            <div className="grid-gap-15">
              <div className="card">
                <h2 className="section-title mb-3">Pending Feedback</h2>
                <p className="text-muted" style={{ marginBottom: "1rem" }}>
                  The following resolved requests are awaiting your professional rating and comments.
                </p>
                {pendingFeedback.length === 0 && (
                  <p className="text-muted">No tickets waiting for feedback right now.</p>
                )}
                {pendingFeedback.length > 0 && (
                  <div className="grid-gap-15">
                    {pendingFeedback.map(t => (
                      <div key={t.id} className="card" style={{ border: "1px dashed #e2e8f0" }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: "8px"
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 600 }}>
                              #{t.id} - {t.subject}
                            </div>
                            <div
                              style={{
                                fontSize: "0.85rem",
                                color: "#64748b",
                                marginTop: "4px"
                              }}
                            >
                              Closed on {t.closed_at ? new Date(t.closed_at).toLocaleString() : "N/A"}
                            </div>
                          </div>
                          <span className="badge badge-success">Closed</span>
                        </div>
                        <p
                          className="text-muted"
                          style={{ fontSize: "0.9rem", marginBottom: "10px" }}
                        >
                          {t.description}
                        </p>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => openRatingForm(t)}
                          style={{
                            fontSize: "0.8rem",
                            padding: "6px 12px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.4rem"
                          }}
                        >
                          <span>⭐</span> Rate this ticket
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card">
                <h2 className="section-title mb-3">Your Submitted Feedback</h2>
                <p className="text-muted" style={{ marginBottom: "1rem" }}>
                  A history of the tickets you have already reviewed and rated.
                </p>
                {getRatedTickets().length === 0 && (
                  <p className="text-muted">You have not submitted any ratings yet.</p>
                )}
                {getRatedTickets().length > 0 && (
                  <div className="grid-gap-15">
                    {getRatedTickets().map(t => (
                      <div key={t.id} className="card">
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: "8px"
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 600 }}>
                              #{t.id} - {t.subject}
                            </div>
                            <div
                              style={{
                                fontSize: "0.85rem",
                                color: "#64748b",
                                marginTop: "4px"
                              }}
                            >
                              {new Date(t.created_at).toLocaleString()}
                            </div>
                          </div>
                          <div style={{ color: "#eab308", fontWeight: 600 }}>
                            {"★".repeat(t.rating || 0)}
                            {"☆".repeat(5 - (t.rating || 0))}
                          </div>
                        </div>
                        {t.closure_notes && (
                          <div
                            style={{
                              background: "#f8fafc",
                              padding: "8px 10px",
                              borderRadius: "6px",
                              fontSize: "0.9rem",
                              color: "#475569"
                            }}
                          >
                            {t.closure_notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {showFeedbackFormModal && (
              <div className="modal-overlay">
                <div className="modal-content">
                  <h3 className="section-title mb-3">Rate Your Experience</h3>
                  <form onSubmit={handleSubmitRating}>
                    <div className="form-group">
                      <label className="form-label">Overall Satisfaction</label>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        {[1, 2, 3, 4, 5].map(val => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setFeedbackForm({ ...feedbackForm, rating: val })
                            }
                            style={{
                              border: "none",
                              background: "transparent",
                              cursor: "pointer",
                              fontSize: "1.4rem",
                              color:
                                feedbackForm.rating >= val ? "#eab308" : "#cbd5f5"
                            }}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Detailed Feedback (optional)</label>
                      <textarea
                        className="form-input"
                        rows="4"
                        placeholder="Describe what went well and where we can improve..."
                        value={feedbackForm.comment}
                        onChange={e =>
                          setFeedbackForm({
                            ...feedbackForm,
                            comment: e.target.value
                          })
                        }
                      />
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: "10px",
                        marginTop: "16px",
                        justifyContent: "flex-end"
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          setShowFeedbackFormModal(false);
                          setFeedbackForm({
                            ticket_id: null,
                            rating: 5,
                            comment: ""
                          });
                        }}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary">
                        Submit Rating
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "create-ticket" && (
          <div className="card" style={{maxWidth:"800px", margin:"0 auto"}}>
            <h2 className="section-title mb-4">{editingTicketId ? "Edit Support Request" : "Create Support Request"}</h2>
            <form onSubmit={handleCreateTicket}>
              
              <div className="form-group">
                <label className="form-label">Request Title</label>
                <input className="form-input" value={newTicket.subject} onChange={(e)=>setNewTicket({...newTicket, subject: e.target.value})} required placeholder="Brief summary of the issue" />
              </div>
              
              <div className="form-grid-2">
                <div className="form-group">
                   <label className="form-label">Issue Category</label>
                   <select className="form-select" value={newTicket.category} onChange={(e)=>setNewTicket({...newTicket, category: e.target.value})}>
                     <option>Bug</option>
                     <option>Support</option>
                     <option>Feature Request</option>
                     <option>Billing</option>
                     <option>Other</option>
                   </select>
                </div>
                <div className="form-group">
                   <label className="form-label">Priority</label>
                   <select className="form-select" value={newTicket.priority} onChange={(e)=>setNewTicket({...newTicket, priority: e.target.value})}>
                     <option>Low</option>
                     <option>Medium</option>
                     <option>High</option>
                     <option>Critical</option>
                   </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Related Project</label>
                <select 
                  className="form-select" 
                  value={String(newTicket.project_id)} 
                  onChange={(e)=>setNewTicket({...newTicket, project_id: e.target.value})} 
                  required
                >
                  <option value="">Select Project</option>
                  {allProjects.map(p => (
                    <option key={p.id} value={String(p.id)}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Issue Description</label>
                <textarea className="form-input" rows="5" value={newTicket.description} onChange={(e)=>setNewTicket({...newTicket, description: e.target.value})} required placeholder="Detailed explanation of the issue..." />
              </div>

              <div className="form-grid-2">
                 <div className="form-group">
                    <label className="form-label">Preferred Contact Method</label>
                    <select className="form-select" value={newTicket.preferred_contact_method} onChange={(e)=>setNewTicket({...newTicket, preferred_contact_method: e.target.value})}>
                        <option>Email</option>
                        <option>Phone (Optional)</option>
                    </select>
                 </div>
                <div className="form-group">
                    <label className="form-label">Upload Files / Screenshots</label>
                    <input
                      type="file"
                      className="form-input"
                      multiple
                      accept="image/*,.pdf,.doc,.docx,.xlsx,.txt"
                      onChange={e => setUploadFiles(Array.from(e.target.files || []))}
                    />
                    <small className="text-muted">Attach screenshots or documents directly from your device.</small>
                </div>
              </div>

              {!editingTicketId && (
                  <div className="form-group" style={{display:"flex", alignItems:"center", gap:"10px", margin:"20px 0"}}>
                      <input type="checkbox" id="consent" checked={newTicket.consent} onChange={(e)=>setNewTicket({...newTicket, consent: e.target.checked})} style={{width:"auto"}} />
                      <label htmlFor="consent" style={{cursor:"pointer", userSelect:"none"}}>I consent to proManage processing this ticket request.</label>
                  </div>
              )}

              <div style={{display:"flex", gap:"10px", marginTop:"20px"}}>
                <button className="btn btn-primary" type="submit" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Save size={16} /> {editingTicketId ? "Update Ticket" : "Submit Ticket"}</button>
                <button className="btn btn-secondary" type="button" onClick={() => {
                    setNewTicket({ subject: "", priority: "Medium", category: "Support", description: "", project_id: "", preferred_contact_method: "Email", consent: false });
                    setUploadFiles([]);
                    setEditingTicketId(null);
                    setActiveTab("tickets");
                }} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><X size={16} /> Cancel</button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "profile" && (
            <div className="card" style={{maxWidth:"600px", margin:"0 auto"}}>
                <h2 className="section-title mb-4">My Profile</h2>
                <div className="form-group">
                    <label className="form-label">Name</label>
                    <input className="form-input" value={profile.name || ""} onChange={(e)=>setProfile({...profile, name:e.target.value})} />
                </div>
                <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" value={profile.email || ""} disabled />
                </div>
                <div className="form-group">
                    <label className="form-label">Company Name</label>
                    <input className="form-input" value={profile.company_name || ""} onChange={(e)=>setProfile({...profile, company_name:e.target.value})} />
                </div>
                <div className="form-group">
                    <label className="form-label">New Password (leave blank to keep current)</label>
                    <input className="form-input" type="password" value={profile.password || ""} onChange={(e)=>setProfile({...profile, password:e.target.value})} />
                </div>
                <button className="btn btn-primary" onClick={updateProfile} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Save size={16} /> Update Profile</button>
            </div>
        )}

      </div>
      <RealisticRobot user={user} />
    </div>
  );
}

export default CustomerDashboard;
