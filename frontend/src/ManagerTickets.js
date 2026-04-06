import React, { useState, useEffect, useCallback } from "react";
import { API_URL } from "./config";
import { CheckCircle, XCircle, UserPlus, X } from "lucide-react";

const API = API_URL;

function ManagerTickets({ user }) {
  const [tickets, setTickets] = useState([]);
  const [members, setMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [modalType, setModalType] = useState(null); // "assign", "close"
  const [formData, setFormData] = useState({});

  // Search/Sort State
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const fetchTickets = useCallback(() => {
    fetch(`${API}/tickets/?role=manager&user_id=${user.id}`)
      .then((r) => r.json())
      .then(setTickets);
  }, [user.id]);

  const fetchMembers = useCallback(() => {
    fetch(`${API}/users/`)
      .then((r) => r.json())
      .then((users) => {
        setMembers(users.filter((u) => u.role === "member"));
      });
  }, []);

  const fetchProjects = useCallback(() => {
    fetch(`${API}/projects/`)
      .then((r) => r.json())
      .then(setProjects);
  }, []);

  useEffect(() => {
    fetchTickets();
    fetchMembers();
    fetchProjects();
    const interval = setInterval(fetchTickets, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, [fetchTickets, fetchMembers, fetchProjects]);

  const getProjectName = (id) => {
    const p = projects.find((p) => p.id === id);
    return p ? p.name : "Unknown";
  };

  const handleAssign = (ticket) => {
    setSelectedTicket(ticket);
    setFormData({
      assigned_member_id: ticket.assigned_member_id || "",
      expected_completion_date: ticket.expected_completion_date || "",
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

  const submitAssignment = () => {
    if (!formData.assigned_member_id) return alert("Select a member");
    const payload = {
      assigned_member_id: parseInt(formData.assigned_member_id),
      expected_completion_date: formData.expected_completion_date || null,
      status: "Assigned to Member",
    };
    updateTicket(selectedTicket.id, payload);
  };

  const approveResolution = (ticket) => {
      const payload = {
          status: "Manager Approved",
          admin_notes: (ticket.admin_notes || "") + "\n[Manager] Approved resolution."
      };
      updateTicket(ticket.id, payload);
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

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getFilteredTickets = () => {
    let filtered = tickets.filter(t => 
      (t.subject && t.subject.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (t.category && t.category.toLowerCase().includes(searchTerm.toLowerCase()))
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

  return (
    <div className="animate-fade-in">
      <div className="header-flex mb-2">
        <h2 className="section-title">My Assigned Support Requests</h2>
      </div>

      {/* Search & Filter Controls */}
      <div className="dashboard-controls" style={{ marginBottom: "1rem", padding: "1rem", background: "white", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}>
          <div className="search-bar" style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
              <input
                  type="text"
                  placeholder="Search tickets..."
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
                  <option value="New">New</option>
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
              <th onClick={() => handleSort('subject')} style={{cursor:'pointer'}}>Subject {sortConfig.key==='subject' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
              <th>Project</th>
              <th onClick={() => handleSort('category')} style={{cursor:'pointer'}}>Category {sortConfig.key==='category' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
              <th onClick={() => handleSort('priority')} style={{cursor:'pointer'}}>Priority {sortConfig.key==='priority' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
              <th onClick={() => handleSort('status')} style={{cursor:'pointer'}}>Status {sortConfig.key==='status' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
              <th>Admin Notes</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {getFilteredTickets().map((t) => (
              <tr key={t.id}>
                <td>{t.subject}</td>
                <td>{getProjectName(t.project_id)}</td>
                <td>{t.category}</td>
                <td>{t.priority}</td>
                <td>
                  <span className={`badge badge-${t.status === "Closed" ? "secondary" : "info"}`}>
                    {t.status}
                  </span>
                </td>
                <td>{t.admin_notes || "-"}</td>
                <td>
                  <button className="btn btn-sm btn-primary" onClick={() => handleAssign(t)} style={{ marginRight: "5px", display: "flex", alignItems: "center", gap: "0.5rem" }} disabled={t.status === "Closed" || t.status === "Resolved" || t.status === "Manager Approved"}>
                    <UserPlus size={16} /> Assign Member
                  </button>
                  {t.status === "Resolved" && (
                      <button className="btn btn-sm btn-success" onClick={() => approveResolution(t)} style={{ marginRight: "5px", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <CheckCircle size={16} /> Approve
                      </button>
                  )}
                  <button className="btn btn-sm btn-danger" onClick={() => handleClose(t)} disabled={t.status === "Closed"} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <XCircle size={16} /> Close
                  </button>
                </td>
              </tr>
            ))}
            {getFilteredTickets().length === 0 && tickets.length > 0 && (
              <tr>
                <td colSpan="7" className="text-center text-muted">
                  No matching tickets found
                </td>
              </tr>
            )}
            {tickets.length === 0 && (
              <tr>
                <td colSpan="7" className="text-center text-muted">
                  No support requests assigned
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalType && (
        <div className="modal-overlay">
          <div className="modal-content animate-scale-in">
            <h3>{modalType === "assign" ? "Assign Team Member" : "Close Ticket"}</h3>
            
            <div className="mb-2">
                <p><strong>Subject:</strong> {selectedTicket.subject}</p>
                {selectedTicket.admin_notes && (
                  <p><strong>Admin Notes:</strong> {selectedTicket.admin_notes}</p>
                )}
            </div>

            {modalType === "assign" && (
              <div className="flex-col-gap-1">
                <div className="form-group">
                  <label>Select Member</label>
                  <select
                    className="form-control"
                    value={formData.assigned_member_id}
                    onChange={(e) => setFormData({ ...formData, assigned_member_id: e.target.value })}
                  >
                    <option value="">-- Select Member --</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Expected Completion Date</label>
                  <input
                    type="date"
                    min="2026-01-01"
                    className="form-control"
                    value={formData.expected_completion_date}
                    onChange={(e) => setFormData({ ...formData, expected_completion_date: e.target.value })}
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

export default ManagerTickets;
