import React, { useState, useEffect, useCallback } from "react";
import { API_URL } from "./config";
import { Save, X, Edit } from "lucide-react";

const API = API_URL;

function MemberTickets({ user }) {
  const [tickets, setTickets] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [modalType, setModalType] = useState(null); // "work"
  const [formData, setFormData] = useState({});
  const [uploadFiles, setUploadFiles] = useState([]);

  // Search/Sort State
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const fetchTickets = useCallback(() => {
    fetch(`${API}/tickets/?role=member&user_id=${user.id}`)
      .then((r) => r.json())
      .then(setTickets);
  }, [user.id]);

  const fetchProjects = useCallback(() => {
    fetch(`${API}/projects/`)
      .then((r) => r.json())
      .then(setProjects);
  }, []);

  useEffect(() => {
    fetchTickets();
    fetchProjects();
    const interval = setInterval(fetchTickets, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, [fetchTickets, fetchProjects]);

  const getProjectName = (id) => {
    const p = projects.find((p) => p.id === id);
    return p ? p.name : "Unknown";
  };

  const handleWork = (ticket) => {
    setSelectedTicket(ticket);
    setFormData({
      status: ticket.status || "In Progress",
      comments: "",
      explanation: ""
    });
    setUploadFiles([]);
    setModalType("work");
  };

  const submitWork = () => {
    // Append new comment to existing comments (handled by backend or we append here)
    // For simplicity, we just send the new comment string and backend should handle it? 
    // Actually, backend model stores JSON string. 
    // Let's assume we just update 'comments' field with new text for now, or append.
    // The requirement says "Member update fields: Work Notes / Comments".
    // I'll format it as "Old Comments \n [Date] User: New Comment"
    
    const timestamp = new Date().toLocaleString();
    const newComment = `[${timestamp}] ${user.name}: ${formData.comments}`;
    const updatedComments = selectedTicket.comments ? `${selectedTicket.comments}\n${newComment}` : newComment;

    const payload = {
      status: formData.status,
      comments: formData.comments ? updatedComments : selectedTicket.comments,
      admin_notes: formData.explanation
        ? `${selectedTicket.admin_notes ? selectedTicket.admin_notes + "\n" : ""}[${timestamp}] Member ${user.name}: ${formData.explanation}`
        : selectedTicket.admin_notes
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
      .then(async () => {
        if (uploadFiles.length > 0) {
          const fd = new FormData();
          uploadFiles.forEach((f) => fd.append("files", f));
          try {
            await fetch(`${API}/tickets/${id}/attachments`, {
              method: "POST",
              body: fd
            });
          } catch (e) {
            // ignore upload error for now, main update already succeeded
          }
        }
        alert("Work updated!");
        setModalType(null);
        setUploadFiles([]);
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
        <h2 className="section-title">My Support Tasks</h2>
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
                  <option value="Assigned to Member">Assigned to Member</option>
                  <option value="In Progress">In Progress</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Resolved">Resolved</option>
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
              <th>Category</th>
              <th onClick={() => handleSort('priority')} style={{cursor:'pointer'}}>Priority {sortConfig.key==='priority' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
              <th onClick={() => handleSort('status')} style={{cursor:'pointer'}}>Status {sortConfig.key==='status' && (sortConfig.direction==='asc'?'↑':'↓')}</th>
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
                  <span className={`badge badge-${t.status === "Resolved" ? "success" : t.status === "Closed" ? "secondary" : "warning"}`}>
                    {t.status}
                  </span>
                </td>
                <td>
                  <button className="btn btn-sm btn-primary" onClick={() => handleWork(t)} disabled={t.status === "Closed"} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Edit size={16} /> Update Work
                  </button>
                </td>
              </tr>
            ))}
            {getFilteredTickets().length === 0 && tickets.length > 0 && (
              <tr>
                <td colSpan="6" className="text-center text-muted">
                  No matching tickets found
                </td>
              </tr>
            )}
            {tickets.length === 0 && (
              <tr>
                <td colSpan="6" className="text-center text-muted">
                  No support tasks assigned
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalType && (
        <div className="modal-overlay">
          <div className="modal-content animate-scale-in">
            <h3>Update Work</h3>
            
            <div className="mb-2">
                <p><strong>Subject:</strong> {selectedTicket.subject}</p>
            </div>

            <div className="flex-col-gap-1">
              <div className="form-group">
                <label>Status</label>
                <select
                  className="form-control"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="Assigned to Member">Assigned to Member</option>
                  <option value="In Progress">In Progress</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
              
              <div className="form-group">
                <label>Work Notes (Internal)</label>
                <textarea
                  className="form-control"
                  value={formData.comments}
                  onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
                  placeholder="Technical updates for Admin and Manager (not visible to customer)..."
                />
              </div>

              <div className="form-group">
                <label>Brief Explanation for Customer</label>
                <textarea
                  className="form-control"
                  value={formData.explanation}
                  onChange={(e) => setFormData({ ...formData, explanation: e.target.value })}
                  placeholder="Explain what caused the issue and what was changed, in simple terms..."
                />
                <small className="text-muted">
                  This explanation will be visible on both the Admin and Customer dashboards.
                </small>
              </div>

              <div className="form-group">
                <label>Upload Corrected File (optional)</label>
                <input
                  type="file"
                  className="form-control"
                  onChange={(e) => setUploadFiles(Array.from(e.target.files || []))}
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.xlsx,.txt"
                />
              </div>

              <div className="flex-gap-10 mt-2">
                <button className="btn btn-primary" onClick={submitWork} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><Save size={16} /> Save Updates</button>
                <button className="btn btn-outline" onClick={() => setModalType(null)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><X size={16} /> Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MemberTickets;
