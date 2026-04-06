import React, { useEffect, useState } from "react";
import { API_URL } from "./config";
import { Edit, Trash2, Send, CheckSquare, Plus, X, Save } from "lucide-react";

const API = API_URL;

function Tasks({ refreshDashboard, user, isAdmin, reviewTaskId, setReviewTaskId }) {

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);

  // Review Modal State
  const [reviewTaskData, setReviewTaskData] = useState(null);
  const [taskComments, setTaskComments] = useState([]);
  const [reviewStatus, setReviewStatus] = useState("Approved");
  const [reviewNotes, setReviewNotes] = useState("");
  const [qualityRating, setQualityRating] = useState(5);

  // Related Modules Data
  const [relatedModules, setRelatedModules] = useState({
    ticket: [],
    invoice: [],
    estimate: [],
    contract: [],
    expense: [],
    lead: [],
    proposal: []
  });

  // Form State
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [status, setStatus] = useState("Not Started");
  const [priority, setPriority] = useState("Medium");
  const [projectId, setProjectId] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  
  // New Related To Fields
  const [relatedToType, setRelatedToType] = useState("");
  const [relatedToId, setRelatedToId] = useState("");

  const [editTask, setEditTask] = useState(null);

  // Search/Sort State
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const loadData = () => {
    fetch(API + "/tasks/").then(r => r.json()).then(setTasks);
    fetch(API + "/projects/").then(r => r.json()).then(setProjects);
    fetch(API + "/users/").then(r => r.json()).then(users => {
        setMembers(users.filter(u => u.role !== "admin")); 
    });

    Promise.all([
      fetch(API + "/tickets/").then(r=>r.json()).catch(()=>[]),
      fetch(API + "/invoices/").then(r=>r.json()).catch(()=>[]),
      fetch(API + "/estimates/").then(r=>r.json()).catch(()=>[]),
      fetch(API + "/contracts/").then(r=>r.json()).catch(()=>[]),
      fetch(API + "/expenses/").then(r=>r.json()).catch(()=>[]),
      fetch(API + "/leads/").then(r=>r.json()).catch(()=>[]),
      fetch(API + "/proposals/").then(r=>r.json()).catch(()=>[])
    ]).then(([tickets, invoices, estimates, contracts, expenses, leads, proposals]) => {
      setRelatedModules({
        ticket: tickets,
        invoice: invoices,
        estimate: estimates,
        contract: contracts,
        expense: expenses,
        lead: leads,
        proposal: proposals
      });
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  // Update members when project changes
  useEffect(() => {
    if (projectId) {
      fetch(API + `/projects/${projectId}/members`)
        .then(r => r.json())
        .then(data => {
          // data is List[ProjectMemberOut], each has .user
          setMembers(data.map(pm => pm.user));
        })
        .catch(() => setMembers([]));
    } else {
      // Clear members if no project is selected so they strictly see ASSIGNED members of a project
      setMembers([]);
    }
  }, [projectId]);

  // Also handle editTask project change
  useEffect(() => {
    if (editTask?.project_id) {
        fetch(API + `/projects/${editTask.project_id}/members`)
        .then(r => r.json())
        .then(data => {
            setMembers(data.map(pm => pm.user));
        });
    } else if (editTask) {
        // Clear members if no project is selected
        setMembers([]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editTask?.project_id]);

  // CREATE
  const createTask = () => {
    if(!title) return alert("Enter title");

    const payload = {
      title,
      description,
      status,
      priority,
      deadline: deadline || null,
      project_id: projectId ? parseInt(projectId) : null,
      assigned_to: assignedTo ? parseInt(assignedTo) : null,
      related_to_type: relatedToType || null,
      related_to_id: relatedToId ? parseInt(relatedToId) : null
    };

    fetch(API + "/tasks/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    .then(r => {
      if(!r.ok) throw new Error("Create failed");
      return r.json();
    })
    .then(() => {
      resetForm();
      loadData();
      if(typeof refreshDashboard === 'function') refreshDashboard();
      setShowForm(false);
    })
    .catch(err=>alert("Task create failed"));
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setDeadline("");
    setStatus("Not Started");
    setPriority("Medium");
    setProjectId("");
    setAssignedTo("");
    setRelatedToType("");
    setRelatedToId("");
  };

  const handleEdit = (t) => {
    setEditTask(t);
    setTitle(t.title);
    setDescription(t.description);
    setStatus(t.status);
    setPriority(t.priority);
    setDeadline(t.deadline || "");
    setProjectId(t.project_id || "");
    setAssignedTo(t.assigned_to || "");
    setRelatedToType(t.related_to_type || "");
    setRelatedToId(t.related_to_id || "");
    setShowForm(true);
  };

  // DELETE
  const deleteTask = id => {
    if(!window.confirm("Are you sure?")) return;
    fetch(API + "/tasks/" + id, { method: "DELETE" })
      .then(() => {
        loadData();
        if(typeof refreshDashboard === 'function') refreshDashboard();
      });
  };

  // UPDATE
  const updateTask = () => {
    if (!editTask) return;
    
    const payload = {
      title: editTask.title,
      description: editTask.description,
      status: editTask.status,
      priority: editTask.priority,
      deadline: editTask.deadline,
      project_id: editTask.project_id ? parseInt(editTask.project_id) : null,
      assigned_to: editTask.assigned_to ? parseInt(editTask.assigned_to) : null,
      related_to_type: editTask.related_to_type || null,
      related_to_id: editTask.related_to_id ? parseInt(editTask.related_to_id) : null
    };

    fetch(API + "/tasks/" + editTask.id, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(() => {
      setEditTask(null);
          loadData();
        });
  };

  // Helper to find name
  const getProjectName = (pid) => {
    const p = projects.find(x => x.id === pid);
    return p ? (
      <span className="badge badge-gray">
        {p.name}
      </span>
    ) : "-";
  };

  const getUserName = (uid) => {
    const u = members.find(x => x.id === uid);
    return u ? (
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <div style={{ width: "24px", height: "24px", borderRadius: "50%", background: "#0f766e", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.75rem", fontWeight: "bold", flexShrink: 0 }}>
          {u.name.charAt(0).toUpperCase()}
        </div>
        <div style={{ display: "flex", flexDirection: "column", lineHeight: "1.2" }}>
          <span>{u.name}</span>
          <span style={{ fontSize: "0.75rem", color: "#64748b" }}>{u.position || u.role}</span>
        </div>
      </div>
    ) : <span style={{ color: "#94a3b8" }}>Unassigned</span>;
  };

  const getTaskProgress = (status) => {
    switch(status) {
      case "Completed": return 100;
      case "In Progress": return 50;
      default: return 0;
    }
  };

  const getRelatedName = (type, id) => {
    if (!type || !id) return "-";
    const list = type === 'project' ? projects : (relatedModules[type] || []);
    const item = list.find(x => x.id === id);
    return item ? (
      <span style={{ fontSize: "0.85em", color: "#64748b" }}>
        {type.charAt(0).toUpperCase() + type.slice(1)}: #{id}
      </span>
    ) : "-";
  };

  const submitForReview = (taskId) => {
    if(!window.confirm("Submit this task for manager review?")) return;
    
    const comment = window.prompt("Optionally, add a comment for your submission:");
    fetch(API + `/tasks/${taskId}/submit`, { method: "PUT" })
      .then(r => r.json())
      .then(d => {
        if (comment && comment.trim() !== "") {
            return fetch(API + `/comments/${taskId}?user_id=${user?.id}`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({comment_text: `[Submission Comment] ${comment}`})
            }).then(() => d);
        }
        return d;
      })
      .then(d => {
        alert(d.message || "Task submitted for manager review!");
        if (typeof loadData === 'function') loadData();
      })
      .catch(e => alert("Error submitting task"));
  };

  const handleReviewSubmit = () => {
    if(!reviewTaskData) return;
    
    const payload = {
      review_status: reviewStatus,
      review_notes: reviewNotes,
      quality_rating: parseInt(qualityRating)
    };

    fetch(API + `/tasks/${reviewTaskData.id}/review?reviewer_id=${user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    .then(r => r.json())
    .then(d => {
      alert(d.message);
      setReviewTaskData(null);
      if (setReviewTaskId) setReviewTaskId(null);
      loadData();
    })
    .catch(e => alert("Error submitting review"));
  };

  // Filter Logic
  const filteredTasks = tasks.filter(t => {
    const matchSearch = (t.title && t.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
                        (t.description && t.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchStatus = statusFilter ? t.status === statusFilter : true;
    const matchPriority = priorityFilter ? t.priority === priorityFilter : true;
    return matchSearch && matchStatus && matchPriority;
  });

  if (sortConfig.key) {
    filteredTasks.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];
      
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }
      
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }

  return (
    <div className="animate-fade-in">
      
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <h2 className="section-title">✅ Task Management</h2>
        {!isAdmin && (
        <button 
          className="btn btn-primary"
          onClick={() => {
            resetForm();
            setShowForm(!showForm);
          }}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        >
          {showForm ? <><X size={16} /> Cancel</> : <><Plus size={16} /> Create Task</>}
        </button>
        )}
      </div>

      {/* Search & Filter Controls */}
      <div className="dashboard-controls" style={{ marginBottom: "1rem", padding: "1rem", background: "white", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}>
          <div className="search-bar" style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
              <input
                  type="text"
                  placeholder="Search tasks..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="form-input"
                  style={{ flex: 1 }}
              />
          </div>
          <div className="filter-controls" style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <select 
                  className="form-select" 
                  value={statusFilter} 
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{ flex: 1, minWidth: "150px" }}
              >
                  <option value="">All Statuses</option>
                  <option value="Not Started">Not Started</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
              </select>
              <select 
                  className="form-select" 
                  value={priorityFilter} 
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  style={{ flex: 1, minWidth: "150px" }}
              >
                  <option value="">All Priorities</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
              </select>
              <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
                  <span className="text-muted text-sm">Sort by:</span>
                  <button className="btn btn-secondary" style={{padding:"4px 8px", fontSize:"0.8rem"}} onClick={() => handleSort('deadline')}>Deadline {sortConfig.key==='deadline' && (sortConfig.direction==='asc'?'↑':'↓')}</button>
                  <button className="btn btn-secondary" style={{padding:"4px 8px", fontSize:"0.8rem"}} onClick={() => handleSort('priority')}>Priority {sortConfig.key==='priority' && (sortConfig.direction==='asc'?'↑':'↓')}</button>
              </div>
          </div>
      </div>

      {/* CREATE FORM (Toggleable) */}
      {showForm && (
        <div className="card animate-fade-in-up" style={{ marginBottom: "2rem" }}>
          <h3 style={{marginTop:0, marginBottom: "1.5rem"}}>{editTask ? "Update Task" : "Create New Task"}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.5rem" }}>
            
            <div style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Task Title</label>
              <input className="form-input" placeholder="Enter task title..."
                value={title} onChange={e=>setTitle(e.target.value)} />
            </div>

            <div>
              <label className="form-label">Status</label>
              <select className="form-select" value={status} onChange={e=>setStatus(e.target.value)}>
                <option>Not Started</option>
                <option>Pending</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>
            </div>

            <div>
              <label className="form-label">Priority</label>
              <select className="form-select" value={priority} onChange={e=>setPriority(e.target.value)}>
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
            </div>

            <div>
              <label className="form-label">Deadline</label>
              <input className="form-input" type="date" min="2026-01-01"
                value={deadline} onChange={e=>setDeadline(e.target.value)} />
            </div>

            <div>
              <label className="form-label">Project</label>
              <select className="form-select" value={projectId} onChange={e=>setProjectId(e.target.value)}>
                <option value="">Select Project...</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>

            {!isAdmin && (
            <div>
              <label className="form-label">Assign To</label>
              <select className="form-select" value={assignedTo} onChange={e=>setAssignedTo(e.target.value)} disabled={!projectId}>
                <option value="">{projectId ? "Select Assigned Member..." : "Select a Project first..."}</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name} ({m.position || m.role})</option>)}
              </select>
            </div>
            )}

            <div style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Description</label>
              <textarea className="form-textarea" placeholder="Task details..." style={{ minHeight: "100px" }}
                value={description} onChange={e=>setDescription(e.target.value)} />
            </div>

            {/* Related Modules Section (Optional) */}
            <div style={{ gridColumn: "1 / -1", background: "#f8fafc", padding: "1rem", borderRadius: "8px" }}>
              <h4 style={{ marginTop: 0, fontSize: "0.9rem", color: "#64748b" }}>Related Items (Optional)</h4>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                    <label className="form-label">Related Type</label>
                    <select className="form-select" value={relatedToType} onChange={e=>{setRelatedToType(e.target.value); setRelatedToId("");}}>
                        <option value="">None</option>
                        <option value="project">Project</option>
                        <option value="ticket">Ticket</option>
                        <option value="invoice">Invoice</option>
                        <option value="estimate">Estimate</option>
                        <option value="contract">Contract</option>
                        <option value="expense">Expense</option>
                        <option value="lead">Lead</option>
                        <option value="proposal">Proposal</option>
                    </select>
                </div>
                {relatedToType && (
                    <div>
                        <label className="form-label">Related Item</label>
                        <select className="form-select" value={relatedToId} onChange={e=>setRelatedToId(e.target.value)}>
                            <option value="">Select Item...</option>
                            {(relatedToType === 'project' ? projects : relatedModules[relatedToType])?.map(item => (
                            <option key={item.id} value={item.id}>
                                #{item.id} {item.subject || item.name || item.title || ""}
                            </option>
                            ))}
                        </select>
                    </div>
                )}
              </div>
            </div>

          </div>
          
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "1.5rem" }}>
             <button className="btn btn-secondary" onClick={() => setShowForm(false)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><X size={16} /> Cancel</button>
             <button className="btn btn-primary" onClick={editTask ? updateTask : createTask} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Save size={16} /> {editTask ? "Update Task" : "Create Task"}
             </button>
          </div>
        </div>
      )}

      {/* TABLE */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th onClick={() => handleSort('id')} style={{ cursor: "pointer" }}>ID {sortConfig.key === 'id' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('title')} style={{ cursor: "pointer" }}>Title {sortConfig.key === 'title' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th>Project</th>
              <th>Assigned To</th>
              <th>Related</th>
              <th onClick={() => handleSort('deadline')} style={{ cursor: "pointer" }}>Deadline {sortConfig.key === 'deadline' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('status')} style={{ cursor: "pointer" }}>Status {sortConfig.key === 'status' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('priority')} style={{ cursor: "pointer" }}>Priority {sortConfig.key === 'priority' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTasks.map(t=>(
              <tr key={t.id}>
                <td>#{t.id}</td>
                <td>
                  <strong style={{ display: "block", marginBottom: "4px", color: "#1e293b" }}>{t.title}</strong>
                  <div style={{fontSize:"0.85em", color:"#64748b"}}>{t.description}</div>
                </td>
                <td>{getProjectName(t.project_id)}</td>
                <td>{getUserName(t.assigned_to)}</td>
                <td>{getRelatedName(t.related_to_type, t.related_to_id)}</td>
                <td>{t.deadline}</td>
                <td>
                  <span className={`badge ${
                    t.status === 'Completed' ? 'badge-success' :
                    t.status === 'In Progress' ? 'badge-info' :
                    t.status === 'Pending' ? 'badge-warning' :
                    'badge-gray'
                  }`}>
                    {t.status}
                  </span>
                  <div className="progress-container" style={{ width: "80px", margin: "5px 0 0 0", height: "4px" }}>
                    <div className="progress-fill" style={{ width: `${getTaskProgress(t.status)}%` }}></div>
                  </div>
                </td>
                <td>
                  <span className={`badge ${
                    t.priority === 'High' ? 'badge-danger' :
                    t.priority === 'Medium' ? 'badge-warning' :
                    'badge-success'
                  }`}>
                    {t.priority}
                  </span>
                </td>
                <td>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button className="btn btn-secondary" style={{ padding: "0.4rem" }} onClick={()=>setEditTask({...t})} title="Edit">
                      <Edit size={16} />
                    </button>
                    <button className="btn btn-danger" style={{ padding: "0.4rem" }} onClick={()=>deleteTask(t.id)} title="Delete">
                      <Trash2 size={16} />
                    </button>
                    
                    {user?.role === 'member' && t.status !== 'Completed' && t.status !== 'Under Review' && (
                        <button className="btn btn-success" style={{ padding: "0.4rem", fontSize:"0.8rem", display: "flex", alignItems: "center", gap: "0.5rem" }} onClick={()=>submitForReview(t.id)} title="Submit for Review">
                            <Send size={16} /> Submit
                        </button>
                    )}

                    {user?.role === 'manager' && t.status === 'Under Review' && (
                        <button className="btn btn-primary" style={{ padding: "0.4rem", fontSize:"0.8rem", display: "flex", alignItems: "center", gap: "0.5rem" }} onClick={()=>{
                            setReviewTaskData(t);
                            setReviewStatus("Approved");
                            setReviewNotes("");
                            setQualityRating(5);
                            fetch(`${API}/comments/${t.id}`).then(r => r.json()).then(data => setTaskComments(data)).catch(() => setTaskComments([]));
                        }} title="Review Task">
                            <CheckSquare size={16} /> Review
                        </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* REVIEW MODAL */}
      {reviewTaskData && (
        <div className="modal-overlay" onClick={(e) => { if(e.target.className === 'modal-overlay') setReviewTaskData(null); }}>
          <div className="modal-content">
            <h3 style={{ marginTop: 0, marginBottom: "1.5rem" }}>Review Task: {reviewTaskData.title}</h3>
            
            {taskComments && taskComments.length > 0 && (
              <div style={{ marginBottom: "1.5rem", padding: "1rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <h4 style={{ marginTop: 0, marginBottom: "0.5rem", fontSize: "0.9rem", color: "#64748b" }}>Member Comments</h4>
                <div style={{ maxHeight: "150px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {taskComments.map(c => (
                    <div key={c.id} style={{ fontSize: "0.85rem", background: "white", padding: "0.5rem", borderRadius: "4px", border: "1px solid #e2e8f0" }}>
                      <strong style={{ color: "#0f766e" }}>{c.user?.name || c.user_name || "Member"}:</strong> {c.comment_text}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div>
                    <label className="form-label">Review Status</label>
                    <select className="form-select" value={reviewStatus} onChange={e=>setReviewStatus(e.target.value)}>
                        <option value="Approved">Approve (Award Points)</option>
                        <option value="Needs Correction">Request Correction</option>
                    </select>
                </div>

                <div>
                    <label className="form-label">Quality Rating (1-5)</label>
                    <select className="form-select" value={qualityRating} onChange={e=>setQualityRating(e.target.value)}>
                        <option value="1">1 - Poor</option>
                        <option value="2">2 - Fair</option>
                        <option value="3">3 - Good</option>
                        <option value="4">4 - Very Good</option>
                        <option value="5">5 - Excellent</option>
                    </select>
                </div>

                <div>
                    <label className="form-label">Review Notes / Feedback</label>
                    <textarea className="form-textarea" 
                        value={reviewNotes} 
                        onChange={e=>setReviewNotes(e.target.value)} 
                        placeholder="Provide feedback to the member..."
                        style={{ minHeight: "100px" }}
                    />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "1rem" }}>
                    <button className="btn btn-secondary" onClick={()=>{
                        setReviewTaskData(null);
                        if(setReviewTaskId) setReviewTaskId(null);
                    }} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><X size={16} /> Cancel</button>
                    <button className="btn btn-primary" onClick={handleReviewSubmit} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Save size={16} /> Submit Review</button>
                </div>
            </div>
          </div>
        </div>
      )}

      {/* UPDATE MODAL */}
      {editTask && (
        <div className="modal-overlay" onClick={(e) => { if(e.target.className === 'modal-overlay') setEditTask(null); }}>
          <div className="modal-content">
            <h3 style={{ marginTop: 0, marginBottom: "1.5rem" }}>Edit Task</h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label className="form-label">Title</label>
                <input className="form-input"
                  value={editTask.title}
                  onChange={e=>setEditTask({...editTask,title:e.target.value})}
                />
              </div>

              <div>
                <label className="form-label">Description</label>
                <textarea className="form-textarea"
                  value={editTask.description || ""}
                  onChange={e=>setEditTask({...editTask,description:e.target.value})}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label className="form-label">Status</label>
                  <select className="form-select"
                    value={editTask.status}
                    onChange={e=>setEditTask({...editTask,status:e.target.value})}
                  >
                    <option>Not Started</option>
                    <option>Pending</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Priority</label>
                  <select className="form-select"
                    value={editTask.priority}
                    onChange={e=>setEditTask({...editTask,priority:e.target.value})}
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label className="form-label">Deadline</label>
                  <input type="date" className="form-input" min="2026-01-01"
                    value={editTask.deadline || ""}
                    onChange={e=>setEditTask({...editTask,deadline:e.target.value})}
                  />
                </div>
                <div>
                  <label className="form-label">Assigned To</label>
                  <select className="form-select"
                    value={editTask.assigned_to || ""}
                    onChange={e=>setEditTask({...editTask,assigned_to:e.target.value ? parseInt(e.target.value) : null})}
                  >
                    <option value="">Unassigned</option>
                    {members.map(m => <option key={m.id} value={m.id}>{m.name} ({m.position || m.role})</option>)}
                  </select>
                </div>
              </div>
              
              <div>
                  <label className="form-label">Project</label>
                  <select className="form-select"
                    value={editTask.project_id || ""}
                    onChange={e=>setEditTask({...editTask,project_id:e.target.value ? parseInt(e.target.value) : null})}
                  >
                    <option value="">No Project</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label className="form-label">Related Type</label>
                  <select className="form-select"
                    value={editTask.related_to_type || ""}
                    onChange={e=>setEditTask({...editTask, related_to_type: e.target.value, related_to_id: null})}
                  >
                    <option value="">None</option>
                    <option value="project">Project</option>
                    <option value="ticket">Ticket</option>
                    <option value="invoice">Invoice</option>
                    <option value="estimate">Estimate</option>
                    <option value="contract">Contract</option>
                    <option value="expense">Expense</option>
                    <option value="lead">Lead</option>
                    <option value="proposal">Proposal</option>
                  </select>
                </div>
                {editTask.related_to_type && (
                  <div>
                    <label className="form-label">Related ID</label>
                    <select className="form-select"
                      value={editTask.related_to_id || ""}
                      onChange={e=>setEditTask({...editTask, related_to_id: e.target.value ? parseInt(e.target.value) : null})}
                    >
                      <option value="">Select Item...</option>
                      {(editTask.related_to_type === 'project' ? projects : relatedModules[editTask.related_to_type])?.map(item => (
                        <option key={item.id} value={item.id}>
                          #{item.id} {item.subject || item.name || item.title || ""}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

            </div>

            <div style={{textAlign:"right", marginTop:"2rem", display: "flex", gap: "1rem", justifyContent: "flex-end"}}>
              <button className="btn btn-secondary" onClick={()=>setEditTask(null)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><X size={16} /> Cancel</button>
              <button className="btn btn-primary" onClick={updateTask} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Save size={16} /> Update Task</button>
            </div>
          </div>
        </div>
      )}

      {/* UPDATE MODAL REMOVED - using shared form above */}

    </div>
  );
}

export default Tasks;
