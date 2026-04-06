import React, { useState, useEffect, useCallback } from "react";
import { API_URL } from "./config";
import NotificationBell from "./NotificationBell";
import { Play, CheckSquare, Save, Plus, Trash2, Bot } from "lucide-react";
import GenericModule from "./GenericModule";

import MemberTickets from "./MemberTickets";
import RealisticRobot from "./components/RealisticRobot";

const API = API_URL;

function MemberDashboard({ user, logout }) {
  const [tasks, setTasks] = useState([]);
  const [activeTab, setActiveTab] = useState("tasks");
  const [profile, setProfile] = useState(user || {});
  const [comments, setComments] = useState({});
  const [newComment, setNewComment] = useState({});
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState("");
  const [announcements, setAnnouncements] = useState([]);
  const [editTaskData, setEditTaskData] = useState(null);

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

  const getFilteredTasks = () => {
    let filtered = tasks.filter(t => 
      (t.title && t.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (t.description && t.description.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (statusFilter) {
      filtered = filtered.filter(t => t.status === statusFilter);
    }
    if (priorityFilter) {
      filtered = filtered.filter(t => t.priority === priorityFilter);
    }

    if (sortConfig.key) {
      filtered.sort((a, b) => {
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
    return filtered;
  };

  const fetchComments = useCallback((taskId) => {
    fetch(`${API}/comments/${taskId}`)
      .then((r) => r.json())
      .then((data) => {
        setComments((prev) => ({ ...prev, [taskId]: data }));
      });
  }, []);

  const fetchNotes = useCallback(() => {
    fetch(`${API}/notes/${user.id}`)
      .then((r) => r.json())
      .then(setNotes);
  }, [user.id]);

  const fetchTasks = useCallback(() => {
    fetch(`${API}/member/tasks/${user.id}`)
      .then((r) => r.json())
      .then((data) => {
        setTasks(data);
        data.forEach((t) => fetchComments(t.id));
      });
  }, [user.id, fetchComments]);

  const fetchProfile = useCallback(() => {
    fetch(`${API}/users/${user.id}`)
      .then((r) => r.json())
      .then(setProfile);
  }, [user.id]);

  useEffect(() => {
    if (user && user.id) {
      fetchTasks();
      fetchProfile();
      fetchNotes();
      fetch(`${API}/announcements/`).then(r=>r.json()).then(setAnnouncements);
    }
  }, [user, fetchTasks, fetchProfile, fetchNotes]);

  const submitForReview = (taskId) => {
    if(!window.confirm("Are you sure you want to submit this task for review?")) return;
    
    const comment = window.prompt("Optionally, add a comment for the Manager:");
    fetch(`${API}/tasks/${taskId}/submit`, { method: "PUT" })
        .then(() => {
            if (comment && comment.trim() !== "") {
                return fetch(`${API}/comments/${taskId}?user_id=${user?.id}`, {
                    method: "POST",
                    headers: {"Content-Type": "application/json"},
                    body: JSON.stringify({comment_text: `[Submission Comment] ${comment}`})
                });
            }
        })
        .then(() => {
            fetchTasks();
            alert("Task submitted for review!");
        })
        .catch(e => alert("Error submitting task"));
  };

  const handleDeleteTask = (id) => {
    if(!window.confirm("Are you sure you want to delete this task?")) return;
    fetch(`${API}/tasks/${id}`, { method: "DELETE" })
    .then(() => {
        fetchTasks();
        alert("Task deleted!");
    })
    .catch(e => alert("Error deleting task"));
  };

  const handleUpdateTask = () => {
      if(!editTaskData) return;
      fetch(`${API}/tasks/${editTaskData.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(editTaskData)
      })
      .then(res => {
          if(res.ok) {
              alert("Task updated!");
              setEditTaskData(null);
              fetchTasks();
          } else {
              alert("Update failed");
          }
      });
  };

  const updateStatus = (taskId, status) => {
    fetch(`${API}/tasks/${taskId}/status?status=${status}`, {
      method: "PUT",
    }).then(() => {
      fetchTasks();
      alert("Status updated!");
    });
  };

  const postComment = (taskId) => {
    if (!newComment[taskId]) return;
    fetch(`${API}/comments/${taskId}?user_id=${user.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ comment_text: newComment[taskId] }),
    }).then(() => {
      setNewComment((prev) => ({ ...prev, [taskId]: "" }));
      fetchComments(taskId);
    });
  };

  const updateProfile = () => {
    // Only send password if it's actually being changed
    const payload = { ...profile };
    // If password is empty string, remove it so backend ignores it (via Optional schema)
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

  const handleAddNote = () => {
    if(!newNote) return;
    fetch(`${API}/notes/?user_id=${user.id}`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({content: newNote})
    }).then(() => {
        setNewNote("");
        fetchNotes();
    });
  };

  const handleDeleteNote = (id) => {
      fetch(`${API}/notes/${id}`, { method: "DELETE" }).then(fetchNotes);
  };

  const getNotifications = () => {
    const today = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(today.getDate() + 3);

    return tasks.filter(t => {
      if (!t.deadline || t.status === "Completed") return false;
      const d = new Date(t.deadline);
      return d >= today && d <= threeDaysFromNow;
    });
  };

  const notifications = getNotifications();

  const getOverallProgress = () => {
    if (tasks.length === 0) return 0;
    const completed = tasks.filter(t => t.status === "Completed").length;
    return Math.round((completed / tasks.length) * 100);
  };

  const getTaskProgress = (status) => {
    switch(status) {
      case "Completed": return 100;
      case "In Progress": return 50;
      default: return 0;
    }
  };

  const Sidebar = () => (
    <div className="sidebar">
      <div className="sidebar-brand">
        <img src="/logo.png" alt="ProManage" className="sidebar-logo-img" />
        <span>ProManage</span>
      </div>
      <nav className="sidebar-nav">
        <div className="sidebar-section-label">MEMBER MENU</div>
        <div 
          className="nav-item"
          onClick={() => window.dispatchEvent(new Event('toggle-ai-chat'))}
        >
          <span><Bot size={20} /></span>
          <span>AI Assistant</span>
        </div>
        <div 
          className={`nav-item ${activeTab === 'tasks' ? 'active' : ''}`}
          onClick={() => setActiveTab("tasks")}
        >
          <span>📋</span>
          <span>My Tasks</span>
        </div>
        <div 
          className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab("profile")}
        >
          <span>👤</span>
          <span>My Profile</span>
        </div>
        <div 
          className={`nav-item ${activeTab === 'notes' ? 'active' : ''}`}
          onClick={() => setActiveTab("notes")}
        >
          <span>📝</span>
          <span>My Notes</span>
        </div>
        <div 
          className={`nav-item ${activeTab === 'meetings' ? 'active' : ''}`}
          onClick={() => setActiveTab("meetings")}
        >
          <span>📅</span>
          <span>Meetings</span>
        </div>
      </nav>
      <div className="sidebar-footer">
        <div className="sidebar-footer-info">
          Logged in as <strong>{user.name}</strong>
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

      {/* Content */}
      <div className="main-content animate-fade-in">
        <div className="header-actions">
             <NotificationBell user={user} />
        </div>

        {activeTab === "tasks" && (
          <div>
            <header className="mb-2 header-flex">
              <div>
                <h1 className="section-title">My Workspace</h1>
                <p className="section-subtitle">Manage your tasks and track your progress</p>
              </div>
              <button className="btn btn-secondary" onClick={() => setActiveTab("tickets")}>
                My Support Tasks
              </button>
            </header>

            {/* Stats Overview */}
            <div className="stat-grid">
                <Stat title="Credit Points" value={profile.credit_points || 0} color="#8b5cf6" icon="🏆" />
                <Stat title="Completed" value={tasks.filter(t=>t.status==="Completed").length} color="#10b981" icon="✅" />
                <Stat title="In Progress" value={tasks.filter(t=>t.status==="In Progress" || t.status==="Under Review").length} color="#3b82f6" icon="⚡" />
                <Stat title="Pending" value={tasks.filter(t=>t.status==="Pending").length} color="#f59e0b" icon="🔥" />
            </div>

            <div className="dashboard-main-grid">
                {/* Main Task Column */}
                <div>
                    <div className="header-flex" style={{ marginBottom: "1rem" }}>
                      <h2 className="section-title m-0">My Tasks</h2>
                      <div style={{ width: "200px" }}>
                        <div className="progress-info">
                          <span>Overall Progress</span>
                          <span>{getOverallProgress()}%</span>
                        </div>
                        <div className="progress-container">
                          <div className="progress-fill" style={{ width: `${getOverallProgress()}%`, background: "#10b981" }}></div>
                        </div>
                      </div>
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
                                <option value="Pending">Pending</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Under Review">Under Review</option>
                                <option value="Completed">Completed</option>
                                <option value="Needs Correction">Needs Correction</option>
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
                                <button className="btn btn-secondary" style={{padding:"4px 8px", fontSize:"0.8rem"}} onClick={() => handleSort('status')}>Status {sortConfig.key==='status' && (sortConfig.direction==='asc'?'↑':'↓')}</button>
                            </div>
                        </div>
                    </div>

                    <div className="grid-gap-15">
                      {getFilteredTasks().map((task) => (
                        <div key={task.id} className="card task-card">
                          <div className="task-card-header">
                            <div style={{flex:1}}>
                                <h3 className="task-card-title">{task.title}</h3>
                                <span className={`badge ${
                                task.status === 'Completed' ? 'badge-success' :
                                task.status === 'In Progress' ? 'badge-info' :
                                'badge-warning'
                                }`}>
                                {task.status}
                                </span>
                            </div>
                            <div style={{display:"flex", gap:"5px", alignSelf:"flex-start"}}>
                                <button className="btn" style={{padding:"2px 6px"}} onClick={()=>setEditTaskData(task)} title="Edit">✏️</button>
                                <button className="btn" style={{padding:"2px 6px", color:"red"}} onClick={()=>handleDeleteTask(task.id)} title="Delete">🗑️</button>
                            </div>
                          </div>
                          
                          <p className="task-card-desc">{task.description}</p>
                          
                          <div className="workload-progress-wrapper">
                             <div className="progress-info">
                                <span>Progress</span>
                                <span>{getTaskProgress(task.status)}%</span>
                             </div>
                             <div className="progress-container">
                                <div className="progress-fill" style={{ width: `${getTaskProgress(task.status)}%`, background: "#3b82f6" }}></div>
                             </div>
                          </div>

                          <div className="task-card-meta">
                            <div><strong>Deadline:</strong><br/> {task.deadline || "None"}</div>
                            <div><strong>Priority:</strong><br/> 
                              <span className={task.priority === 'High' ? 'text-red' : ''}>{task.priority}</span>
                            </div>
                          </div>
                          
                          <div style={{ marginBottom: "15px" }}>
                            <label className="form-label">Status Action:</label>
                            {["Pending", "In Progress", "Needs Correction"].includes(task.status) ? (
                              <div style={{display:"flex", gap:"10px"}}>
                                {task.status === "Pending" && (
                                    <button 
                                        className="btn btn-primary" 
                                        onClick={() => updateStatus(task.id, "In Progress")}
                                        style={{flex:1, display: "flex", alignItems: "center", gap: "0.5rem", justifyContent: "center"}}
                                    >
                                        <Play size={16} /> Start Task
                                    </button>
                                )}
                                {(task.status === "In Progress" || task.status === "Needs Correction") && (
                                    <button 
                                        className="btn btn-success" 
                                        onClick={() => submitForReview(task.id)}
                                        style={{flex:1, display: "flex", alignItems: "center", gap: "0.5rem", justifyContent: "center"}}
                                        title="Submit for Manager Review"
                                    >
                                        <CheckSquare size={16} /> Submit for Review
                                    </button>
                                )}
                              </div>
                            ) : (
                              <div className={`alert ${task.status === 'Completed' ? 'alert-success' : 'alert-info'}`}>
                                {task.status === 'Under Review' ? '⏳ Under Review by Manager' : 
                                 task.status === 'Completed' ? '✅ Completed (Approved)' : task.status}
                              </div>
                            )}
                          </div>

                          {/* Comments Section */}
                          <div className="task-card-comments">
                            <h4 className="task-card-comments-title">💬 Comments</h4>
                            <div className="comments-list">
                                {comments[task.id] && comments[task.id].map(c => (
                                    <div key={c.id} className="comment-item">
                                        <strong>{c.user_name}:</strong> {c.comment_text}
                                    </div>
                                ))}
                            </div>
                            <div className="comment-input-group">
                                <input 
                                    type="text" 
                                    placeholder="Add a comment..."
                                    value={newComment[task.id] || ""}
                                    onChange={(e) => setNewComment({...newComment, [task.id]: e.target.value})}
                                />
                                <button onClick={() => postComment(task.id)}>Send</button>
                            </div>
                          </div>
                        </div>
                      ))}
                      {tasks.length === 0 && <p className="text-muted">No tasks assigned to you.</p>}
                    </div>
                </div>

                {/* Right Column: Deadlines / Notifications */}
                <div className="flex-col-gap-1-5">
                    {/* Notifications */}
                    <div className="card">
                        <h3 className="section-title" style={{ fontSize: "1.25rem", marginBottom: "1rem" }}>⚠️ Due Soon</h3>
                        <div className="grid-gap-10">
                            {notifications.length > 0 ? notifications.map(t => (
                                <div key={t.id} className="deadline-item">
                                    <div>
                                        <div style={{ fontWeight: "600", color: "#c2410c" }}>{t.title}</div>
                                        <div style={{ fontSize: "0.85rem", color: "#ea580c" }}>Due: {t.deadline}</div>
                                    </div>
                                </div>
                            )) : <p className="text-muted">No urgent deadlines.</p>}
                        </div>
                    </div>
                    
                    {/* Announcements */}
                    {announcements.length > 0 && (
                      <div className="card">
                        <h3 className="section-title" style={{ fontSize: "1.25rem", marginBottom: "1rem" }}>📢 Announcements</h3>
                        <div className="grid-gap-10">
                          {announcements.slice(0, 3).map(a => (
                            <div key={a.id} className="announcement-item">
                              <div className="announcement-title">{a.title}</div>
                              <div className="announcement-content">{a.content}</div>
                              <div className="announcement-date">{new Date(a.created_at).toLocaleDateString()}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Quick Notes */}
                    <div className="card">
                        <h3 className="section-title" style={{ fontSize: "1.25rem", marginBottom: "1rem" }}>📝 My Notes</h3>
                        <div className="flex-gap-10 mb-2">
                            <input 
                                type="text" 
                                className="form-input" 
                                placeholder="New note..." 
                                value={newNote}
                                onChange={(e)=>setNewNote(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                            />
                            <button className="btn btn-primary" onClick={handleAddNote}>+</button>
                        </div>
                        <ul className="notes-list">
                            {notes.map(n => (
                                <li key={n.id} className="note-item">
                                    <span>{n.content}</span>
                                    <button onClick={()=>handleDeleteNote(n.id)} style={{border:"none", background:"transparent", color:"#ef4444", cursor:"pointer"}}>×</button>
                                </li>
                            ))}
                            {notes.length === 0 && <p className="text-muted text-sm">No notes yet.</p>}
                        </ul>
                    </div>
                </div>
            </div>
          </div>
        )}

        {editTaskData && (
        <div className="modal-overlay" onClick={(e) => { if(e.target.className === 'modal-overlay') setEditTaskData(null); }}>
          <div className="modal-content">
            <h3 style={{ marginTop: 0, marginBottom: "1.5rem" }}>Edit Task</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label className="form-label">Title</label>
                <input className="form-input"
                  value={editTaskData.title}
                  onChange={e=>setEditTaskData({...editTaskData,title:e.target.value})}
                />
              </div>
              <div>
                <label className="form-label">Description</label>
                <textarea className="form-textarea"
                  value={editTaskData.description || ""}
                  onChange={e=>setEditTaskData({...editTaskData,description:e.target.value})}
                />
              </div>
              <div>
                  <label className="form-label">Priority</label>
                  <select className="form-select"
                    value={editTaskData.priority}
                    onChange={e=>setEditTaskData({...editTaskData,priority:e.target.value})}
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
              </div>
              <div>
                  <label className="form-label">Status</label>
                  <select className="form-select"
                    value={editTaskData.status}
                    onChange={e=>setEditTaskData({...editTaskData,status:e.target.value})}
                    disabled={["Under Review", "Completed"].includes(editTaskData.status)}
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    {["Under Review", "Completed"].includes(editTaskData.status) && (
                        <option value={editTaskData.status}>{editTaskData.status}</option>
                    )}
                  </select>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "1rem" }}>
                  <button className="btn btn-secondary" onClick={()=>setEditTaskData(null)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleUpdateTask}>Save Changes</button>
              </div>
            </div>
          </div>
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
                    <label className="form-label">Credit Points</label>
                    <input className="form-input" value={profile.credit_points || 0} disabled style={{fontWeight:"bold", color:"#0f766e"}} />
                </div>
                <div className="form-group">
                    <label className="form-label">New Password (leave blank to keep current)</label>
                    <input className="form-input" type="password" value={profile.password || ""} onChange={(e)=>setProfile({...profile, password:e.target.value})} />
                </div>
                <button className="btn btn-primary" onClick={updateProfile} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Save size={16} /> Update Profile</button>
            </div>
        )}

        {activeTab === "notes" && (
             <div className="card">
                <h2 className="section-title mb-4">My Notes</h2>
                <div className="flex-gap-10 mb-4">
                    <input 
                        type="text" 
                        className="form-input" 
                        placeholder="New note..." 
                        value={newNote}
                        onChange={(e)=>setNewNote(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                    />
                    <button className="btn btn-primary" onClick={handleAddNote} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Plus size={16} /> Add Note</button>
                </div>
                <div className="grid-gap-10">
                    {notes.map(n => (
                        <div key={n.id} className="summary-item">
                            <span>{n.content}</span>
                            <button onClick={()=>handleDeleteNote(n.id)} className="btn btn-danger" style={{padding:"0.25rem 0.5rem", fontSize:"0.8rem", display: "flex", alignItems: "center", gap: "0.5rem"}}><Trash2 size={14} /> Delete</button>
                        </div>
                    ))}
                </div>
             </div>
        )}

        {activeTab === "meetings" && (
             <GenericModule 
                user={user} 
                title="Meetings" 
                endpoint="meetings" 
                columns={[{key:"id",label:"ID"}, {key:"subject",label:"Subject"}, {key:"date_time",label:"Date/Time"}]} 
                createFields={[]} 
                readOnly={true}
             />
        )}

        {activeTab === "tickets" && (
            <MemberTickets user={user} />
        )}

      </div>
      <RealisticRobot user={user} />
    </div>
  );
}

const Stat = ({ title, value, color, icon }) => (
  <div className="card stat-card">
    <div className="stat-icon" style={{ background: color }}>
      {icon}
    </div>
    <div className="stat-info">
      <div className="stat-label">{title}</div>
      <div className="stat-value">{value}</div>
    </div>
  </div>
);

export default MemberDashboard;
