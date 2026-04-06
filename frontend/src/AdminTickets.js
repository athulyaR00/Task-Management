import React, { useState, useEffect, useCallback } from "react";
import { API_URL } from "./config";
import { Eye, UserPlus, XCircle, Save, X, Check } from "lucide-react";

const API = API_URL;

function AdminTickets({ user }) {
  const [tickets, setTickets] = useState([]);
  const [managers, setManagers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [modalType, setModalType] = useState(null); // "review", "assign", "close"
  const [formData, setFormData] = useState({});

  // Search/Sort State
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const fetchTickets = useCallback(() => {
    fetch(`${API}/tickets/?role=admin&user_id=${user.id}`)
      .then((r) => r.json())
      .then(setTickets);
  }, [user.id]);

  const fetchManagers = useCallback(() => {
    fetch(`${API}/users/`)
      .then((r) => r.json())
      .then((users) => {
        setManagers(users.filter((u) => u.role === "manager"));
      });
  }, []);

  const fetchProjects = useCallback(() => {
    fetch(`${API}/projects/`)
      .then((r) => r.json())
      .then(setProjects);
  }, []);

  useEffect(() => {
    fetchTickets();
    fetchManagers();
    fetchProjects();
    const interval = setInterval(fetchTickets, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, [fetchTickets, fetchManagers, fetchProjects]);

  const handleReview = (ticket) => {
    setSelectedTicket(ticket);
    setFormData({
      admin_notes: ticket.admin_notes || "",
      review_status: ticket.review_status || "Approved",
    });
    setModalType("review");
  };

  const handleAssign = (ticket) => {
    setSelectedTicket(ticket);
    let assignedId = ticket.assigned_manager_id || "";
    if (!assignedId && managers.length === 1) {
      assignedId = managers[0].id;
    }
    setFormData({
      assigned_manager_id: assignedId,
      admin_notes: "",
    });
    setModalType("assign");
  };

  const handleClose = (ticket) => {
    setSelectedTicket(ticket);
    setFormData({
      closure_notes: "",
    });
    setModalType("close");
  };

  const submitReview = () => {
    const payload = {
      admin_notes: formData.admin_notes,
      review_status: formData.review_status,
      reviewed_at: new Date().toISOString(),
    };

    updateTicket(selectedTicket.id, payload);
  };

  const submitAssignment = () => {
    if (!formData.assigned_manager_id) return alert("Select a manager");
    const payload = {
      assigned_manager_id: parseInt(formData.assigned_manager_id),
      assignment_date: new Date().toISOString(),
      status: "Assigned to Manager",
      admin_notes: formData.admin_notes || selectedTicket.admin_notes || "",
    };
    updateTicket(selectedTicket.id, payload);
  };

  const submitClosure = () => {
    const payload = {
      status: "Closed",
      closure_notes: formData.closure_notes,
      closed_by: user.id,
      closed_at: new Date().toISOString(),
    };
    updateTicket(selectedTicket.id, payload);
  };

  const updateTicket = (id, payload) => {
    fetch(`${API}/tickets/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Update failed");
        return res.json();
      })
      .then(() => {
        alert("Support Request updated!");
        setModalType(null);
        fetchTickets();
      })
      .catch((err) => alert(err.message));
  };

  const getProjectName = (id) => {
    const p = projects.find((p) => p.id === id);
    return p ? p.name : "Unknown";
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredTickets = tickets.filter(t => {
      const matchSearch = (t.subject && t.subject.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          (t.creator && t.creator.name && t.creator.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          (String(t.id).includes(searchTerm));
      const matchStatus = statusFilter ? t.status === statusFilter : true;
      const matchPriority = priorityFilter ? t.priority === priorityFilter : true;
      return matchSearch && matchStatus && matchPriority;
  });

  if (sortConfig.key) {
    filteredTickets.sort((a, b) => {
        let aVal = a[sortConfig.key];
        let bVal = b[sortConfig.key];
        
        // Handle nested or special keys
        if (sortConfig.key === 'creator.name') {
             aVal = a.creator ? a.creator.name : '';
             bVal = b.creator ? b.creator.name : '';
        }
        if (sortConfig.key === 'project') {
             aVal = getProjectName(a.project_id);
             bVal = getProjectName(b.project_id);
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
      <div className="header-flex mb-2">
        <h2 className="section-title">Support Request Management</h2>
      </div>

      {/* Search & Filter Controls */}
      <div className="dashboard-controls" style={{ marginBottom: "1rem", padding: "1rem", background: "white", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}>
          <div className="search-bar" style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
              <input
                  type="text"
                  placeholder="Search tickets by ID, Subject, Customer..."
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
                  <option value="Open">Open</option>
                  <option value="Assigned to Manager">Assigned to Manager</option>
                  <option value="Assigned to Member">Assigned to Member</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Manager Approved">Manager Approved</option>
                  <option value="Closed">Closed</option>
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
                  <button className="btn btn-secondary" style={{padding:"4px 8px", fontSize:"0.8rem"}} onClick={() => handleSort('priority')}>Priority {sortConfig.key==='priority' && (sortConfig.direction==='asc'?'↑':'↓')}</button>
                  <button className="btn btn-secondary" style={{padding:"4px 8px", fontSize:"0.8rem"}} onClick={() => handleSort('status')}>Status {sortConfig.key==='status' && (sortConfig.direction==='asc'?'↑':'↓')}</button>
              </div>
          </div>
      </div>

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('id')} style={{cursor:'pointer'}}>ID {sortConfig.key==='id' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
              <th onClick={() => handleSort('creator.name')} style={{cursor:'pointer'}}>Customer {sortConfig.key==='creator.name' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
              <th onClick={() => handleSort('subject')} style={{cursor:'pointer'}}>Subject {sortConfig.key==='subject' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
              <th onClick={() => handleSort('status')} style={{cursor:'pointer'}}>Status {sortConfig.key==='status' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
              <th onClick={() => handleSort('priority')} style={{cursor:'pointer'}}>Priority {sortConfig.key==='priority' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
              <th onClick={() => handleSort('project')} style={{cursor:'pointer'}}>Project {sortConfig.key==='project' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTickets.map((t) => (
              <tr key={t.id}>
                <td>#{t.id}</td>
                <td>
                  {t.creator ? (
                    <div>
                      <div>{t.creator.name}</div>
                      {t.creator.company_name && (
                        <small className="text-muted">{t.creator.company_name}</small>
                      )}
                    </div>
                  ) : (
                    <span className="text-muted">Unknown (ID: {t.created_by})</span>
                  )}
                </td>
                <td>{t.subject}</td>
                <td>
                  <span className={`badge badge-${t.status === "Open" ? "warning" : "success"}`}>
                    {t.status}
                  </span>
                </td>
                <td>{t.priority}</td>
                <td>{getProjectName(t.project_id)}</td>
                <td>
                  <button className="btn btn-sm btn-outline" onClick={() => handleReview(t)} style={{ marginRight: "5px", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Eye size={16} /> Review
                  </button>
                  <button className="btn btn-sm btn-primary" onClick={() => handleAssign(t)} style={{ marginRight: "5px", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <UserPlus size={16} /> Assign
                  </button>
                  <button className="btn btn-sm btn-danger" onClick={() => handleClose(t)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <XCircle size={16} /> Close
                  </button>
                </td>
              </tr>
            ))}
            {filteredTickets.length === 0 && (
              <tr>
                <td colSpan="7" className="text-center text-muted">
                  No support requests found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalType && (
        <div className="modal-overlay">
          <div className="modal-content animate-scale-in">
            <h3>
              {modalType === "review"
                ? "Review Ticket"
                : modalType === "assign"
                ? "Assign Manager"
                : "Close Ticket"}
            </h3>
            
            <div className="mb-2" style={{background: "#f8fafc", padding: "10px", borderRadius: "5px"}}>
                <p><strong>Subject:</strong> {selectedTicket.subject}</p>
                <p><strong>Category:</strong> {selectedTicket.category}</p>
                <p><strong>Priority:</strong> {selectedTicket.priority}</p>
                <p><strong>Contact:</strong> {selectedTicket.preferred_contact_method}</p>
                <p><strong>Description:</strong> {selectedTicket.description}</p>
                {selectedTicket.attachments && (
                  <p><strong>Attachments:</strong> <a href={selectedTicket.attachments} target="_blank" rel="noopener noreferrer">View File</a></p>
                )}
            </div>

            {modalType === "review" && (
              <div className="flex-col-gap-1">
                <div className="form-group">
                  <label>Review Status</label>
                  <select
                    className="form-control"
                    value={formData.review_status}
                    onChange={(e) => setFormData({ ...formData, review_status: e.target.value })}
                  >
                    <option value="Approved">Approved</option>
                    <option value="Need Clarification">Need Clarification</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Admin Notes</label>
                  <textarea
                    className="form-control"
                    value={formData.admin_notes}
                    onChange={(e) => setFormData({ ...formData, admin_notes: e.target.value })}
                  />
                </div>
                <div className="flex-gap-10 mt-2">
                  <button className="btn btn-primary" onClick={submitReview} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Save size={16} /> Save Review</button>
                  <button className="btn btn-outline" onClick={() => setModalType(null)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><X size={16} /> Cancel</button>
                </div>
              </div>
            )}

            {modalType === "assign" && (
              <div className="flex-col-gap-1">
                <div className="form-group">
                  <label>Assign to Manager</label>
                  {managers.length === 1 ? (
                    <div className="text-sm">
                      This support request will be assigned to the manager.
                    </div>
                  ) : (
                    <select
                      className="form-control"
                      value={formData.assigned_manager_id}
                      onChange={(e) => setFormData({ ...formData, assigned_manager_id: e.target.value })}
                    >
                      {managers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="form-group">
                  <label>Admin Notes</label>
                  <textarea
                    className="form-control"
                    value={formData.admin_notes}
                    onChange={(e) => setFormData({ ...formData, admin_notes: e.target.value })}
                    placeholder="Notes for the assigned manager..."
                  />
                </div>
                <div className="flex-gap-10 mt-2">
                  <button className="btn btn-primary" onClick={submitAssignment} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><UserPlus size={16} /> Assign</button>
                  <button className="btn btn-outline" onClick={() => setModalType(null)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><X size={16} /> Cancel</button>
                </div>
              </div>
            )}

            {modalType === "close" && (
              <div className="flex-col-gap-1">
                <div className="form-group">
                  <label>Closure Notes</label>
                  <textarea
                    className="form-control"
                    value={formData.closure_notes}
                    onChange={(e) => setFormData({ ...formData, closure_notes: e.target.value })}
                    placeholder="Describe resolution..."
                  />
                </div>
                <div className="flex-gap-10 mt-2">
                  <button className="btn btn-danger" onClick={submitClosure} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><XCircle size={16} /> Close Ticket</button>
                  <button className="btn btn-outline" onClick={() => setModalType(null)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><X size={16} /> Cancel</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminTickets;
