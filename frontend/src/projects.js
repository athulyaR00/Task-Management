import React, { useState, useEffect } from "react";
import { API_URL } from "./config";
import { Edit, Eye, Trash2, Crown, Plus, X } from "lucide-react";

const API = API_URL;

function Projects({ isAdmin }) {

  const [projects, setProjects] = useState([]);
  const [allMembers, setAllMembers] = useState([]); // All available users
  const [tasks, setTasks] = useState([]);

  const [showForm, setShowForm] = useState(false); // Toggle form visibility
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("Not Started");
  const [deadline, setDeadline] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]); // Array of user IDs
  
  // For Manager: Project Head management
  const [projectMembers, setProjectMembers] = useState([]); // List of {user, is_project_head}
  
  const [editId, setEditId] = useState(null);

  // Search, Sort, Filter State
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [statusFilter, setStatusFilter] = useState("");

  const fetchProjects = () => {
    fetch(API + "/projects/")
      .then(res => res.json())
      .then(data => setProjects(data));
  };

  const fetchMembers = () => {
    fetch(API + "/users/")
      .then(res => res.json())
      .then(data => setAllMembers(data));
  };

  const fetchTasks = () => {
    fetch(API + "/tasks/")
      .then(res => res.json())
      .then(setTasks);
  };

  useEffect(() => {
    fetchProjects();
    fetchMembers();
    fetchTasks();
  }, []);

  const saveProject = () => {
    const method = editId ? "PUT" : "POST";
    const url = editId
      ? API + "/projects/" + editId
      : API + "/projects/";

    const projectData = {
      name,
      description,
      status,
      deadline,
      company_name: companyName,
      manager_id: null // Removed as per request, or handle logic if needed
    };

    fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(projectData)
    })
    .then(res => res.json())
    .then(data => {
      // After project is created/updated, assign members
      const projectId = editId || data.id;
      
      // If we have selected members, assign them
      // Note: For edit, this overwrites. User requested "assign group", implies full set.
      return fetch(API + `/projects/${projectId}/assign-members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_ids: selectedMembers.map(id => parseInt(id)) })
      });
    })
    .then(() => {
      clearForm();
      setShowForm(false);
      fetchProjects();
    })
    .catch(err => console.error("Error saving project:", err));
  };

  const deleteProject = (id) => {
    if(window.confirm("Are you sure you want to delete this project?")) {
      fetch(API + "/projects/" + id, { method: "DELETE" })
        .then(() => fetchProjects());
    }
  };

  const clearForm = () => {
    setName("");
    setDescription("");
    setStatus("Not Started");
    setDeadline("");
    setCompanyName("");
    setSelectedMembers([]);
    setEditId(null);
  };

  const handleEdit = (p) => {
    setEditId(p.id);
    setName(p.name);
    setDescription(p.description);
    setStatus(p.status);
    setDeadline(p.deadline);
    setCompanyName(p.company_name || "");
    
    // Fetch current members for this project to populate selection
    fetch(API + `/projects/${p.id}/members`)
      .then(res => res.json())
      .then(members => {
        // members is List[ProjectMemberOut] -> {user, is_project_head}
        setProjectMembers(members);
        setSelectedMembers(members.map(m => m.user.id));
        setShowForm(true);
      });
  };

  const setProjectHead = (userId) => {
    if (!editId) return;
    fetch(API + `/projects/${editId}/set-head/${userId}`, { method: "POST" })
        .then(res => {
            if(res.ok) {
                alert("Project Head updated!");
                // Refresh members
                fetch(API + `/projects/${editId}/members`)
                    .then(r => r.json())
                    .then(setProjectMembers);
            }
        });
  };

  const getProgress = (pid) => {
    const projectTasks = tasks.filter(t => t.project_id === pid);
    if (projectTasks.length === 0) return 0;
    const completed = projectTasks.filter(t => t.status === "Completed").length;
    return Math.round((completed / projectTasks.length) * 100);
  };

  const toggleMemberSelection = (userId) => {
    const id = parseInt(userId);
    setSelectedMembers(prev => {
      if (prev.includes(id)) {
        return prev.filter(mid => mid !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredProjects = projects.filter(p => {
    const matchSearch = (p.name && p.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                        (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
                        (p.company_name && p.company_name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchStatus = statusFilter ? p.status === statusFilter : true;
    return matchSearch && matchStatus;
  });

  if (sortConfig.key) {
    filteredProjects.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];
      
      if (sortConfig.key === 'progress') {
          aVal = getProgress(a.id);
          bVal = getProgress(b.id);
      }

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
        <h2 className="section-title">📁 Project Management</h2>
        <button 
          className="btn btn-primary"
          onClick={() => {
            clearForm();
            setShowForm(!showForm);
          }}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        >
          {showForm ? <><X size={16} /> Cancel</> : <><Plus size={16} /> Create Project</>}
        </button>
      </div>

      {/* Search & Filter Controls */}
      <div className="dashboard-controls" style={{ marginBottom: "1rem", padding: "1rem", background: "white", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}>
          <div className="search-bar" style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
              <input
                  type="text"
                  placeholder="Search projects..."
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
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
              </select>
              <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
                  <span className="text-muted text-sm">Sort by:</span>
                  <button className="btn btn-secondary" style={{padding:"4px 8px", fontSize:"0.8rem"}} onClick={() => handleSort('deadline')}>Deadline {sortConfig.key==='deadline' && (sortConfig.direction==='asc'?'↑':'↓')}</button>
                  <button className="btn btn-secondary" style={{padding:"4px 8px", fontSize:"0.8rem"}} onClick={() => handleSort('progress')}>Progress {sortConfig.key==='progress' && (sortConfig.direction==='asc'?'↑':'↓')}</button>
              </div>
          </div>
      </div>

      {/* FORM CARD (Toggleable) */}
      {showForm && (
        <div className="card animate-fade-in-up" style={{ maxWidth: "800px", marginBottom: "2rem" }}>
          <h3 style={{ marginTop: 0, marginBottom: "1.5rem" }}>{editId ? "Update Project" : "Create New Project"}</h3>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <label className="form-label">Project Name</label>
              <input
                placeholder="Enter project name..."
                value={name}
                onChange={e => setName(e.target.value)}
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Company Name</label>
              <input
                placeholder="Client / Company..."
                value={companyName}
                onChange={e => setCompanyName(e.target.value)}
                className="form-input"
              />
            </div>

            <div>
              <label className="form-label">Status</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value)}
                className="form-select"
              >
                <option>Not Started</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>
            </div>
            
            <div>
              <label className="form-label">Deadline</label>
              <input
                type="date"
                min="2026-01-01"
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          <div style={{ marginTop: "1.5rem" }}>
            <label className="form-label">Description</label>
            <textarea
              placeholder="Project details..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="form-textarea"
              style={{ minHeight: "100px" }}
            />
          </div>

          <div style={{ marginTop: "1.5rem" }}>
            <label className="form-label">
                {isAdmin ? "Assign Members (Select Group)" : "Project Team & Head"}
            </label>
            
            {isAdmin ? (
                <div style={{ 
                  border: "1px solid #cbd5e1", 
                  borderRadius: "8px", 
                  padding: "1rem", 
                  maxHeight: "200px", 
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem"
                }}>
                  {allMembers.map(m => (
                    <label key={m.id} style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "0.9rem" }}>
                      <input 
                        type="checkbox" 
                        checked={selectedMembers.includes(m.id)}
                        onChange={() => toggleMemberSelection(m.id)}
                      />
                      <span>{m.name} <span style={{fontSize: "0.8em", color: "#64748b"}}>({m.position || m.role})</span></span>
                    </label>
                  ))}
                </div>
            ) : (
                <div style={{ 
                  border: "1px solid #cbd5e1", 
                  borderRadius: "8px", 
                  padding: "1rem", 
                  maxHeight: "200px", 
                  overflowY: "auto"
                }}>
                   {projectMembers.length === 0 ? <p className="text-muted">No members assigned.</p> : (
                       <table style={{width: "100%", fontSize: "0.9rem"}}>
                           <thead>
                               <tr style={{textAlign:"left", borderBottom: "1px solid #e2e8f0"}}>
                                   <th style={{paddingBottom:"8px"}}>Name</th>
                                   <th style={{paddingBottom:"8px"}}>Role</th>
                                   <th style={{paddingBottom:"8px"}}>Action</th>
                               </tr>
                           </thead>
                           <tbody>
                               {projectMembers.map(pm => (
                                   <tr key={pm.user.id} style={{borderBottom: "1px solid #f1f5f9"}}>
                                       <td style={{padding:"8px 0"}}>{pm.user.name} {pm.is_project_head && "👑"}</td>
                                       <td style={{padding:"8px 0"}}>{pm.user.role}</td>
                                       <td style={{padding:"8px 0"}}>
                                           {pm.is_project_head ? (
                                               <span className="badge badge-success">Project Head</span>
                                           ) : (
                                               <button className="btn btn-sm btn-secondary" onClick={()=>setProjectHead(pm.user.id)} style={{padding: "2px 8px", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: "0.5rem"}}>
                                                   <Crown size={14} /> Set as Head
                                               </button>
                                           )}
                                       </td>
                                   </tr>
                               ))}
                           </tbody>
                       </table>
                   )}
                </div>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "2rem" }}>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={saveProject}>
              {editId ? "Update Project" : "Create Project"}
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
              <th onClick={() => handleSort('name')} style={{ cursor: "pointer" }}>Name {sortConfig.key === 'name' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('company_name')} style={{ cursor: "pointer" }}>Company {sortConfig.key === 'company_name' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('status')} style={{ cursor: "pointer" }}>Status {sortConfig.key === 'status' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('deadline')} style={{ cursor: "pointer" }}>Deadline {sortConfig.key === 'deadline' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('progress')} style={{ cursor: "pointer" }}>Progress {sortConfig.key === 'progress' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredProjects.map(p => (
              <tr key={p.id}>
                <td>#{p.id}</td>
                <td>
                  <strong style={{ display: "block", color: "#0f172a" }}>{p.name}</strong>
                  <div style={{ fontSize: "0.85em", color: "#64748b" }}>{p.description}</div>
                </td>
                <td>{p.company_name || "-"}</td>
                <td>
                  <span className={`badge ${
                    p.status === 'Completed' ? 'badge-success' :
                    p.status === 'In Progress' ? 'badge-info' :
                    'badge-gray'
                  }`}>
                    {p.status}
                  </span>
                </td>
                <td>{p.deadline}</td>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div className="progress-container" style={{ width: "80px", height: "6px" }}>
                      <div className="progress-fill" style={{ width: `${getProgress(p.id)}%`, background: p.status === 'Completed' ? '#10b981' : '#3b82f6' }}></div>
                    </div>
                    <span style={{ fontSize: "0.75rem", color: "#64748b" }}>{getProgress(p.id)}%</span>
                  </div>
                </td>
                <td>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      className="btn btn-secondary"
                      style={{ padding: "0.4rem", minWidth: "auto" }}
                      onClick={() => handleEdit(p)}
                      title={isAdmin ? "Edit" : "View/Manage"}
                    >
                      {isAdmin ? <Edit size={16} /> : <Eye size={16} />}
                    </button>
                    {isAdmin && (
                      <button
                        className="btn btn-danger"
                        style={{ padding: "0.4rem", minWidth: "auto" }}
                        onClick={() => deleteProject(p.id)}
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {projects.length === 0 && (
              <tr>
                <td colSpan="7" style={{ textAlign: "center", padding: "3rem", color: "#94a3b8" }}>
                  No projects found. Create one to get started!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}

export default Projects;