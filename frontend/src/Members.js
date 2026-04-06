import React, { useState, useEffect } from "react";
import { API_URL } from "./config";
import { Edit, Trash2, Plus, X, Save } from "lucide-react";

const API = API_URL;

function Members({ refreshDashboard }) {

  const [members, setMembers] = useState([]);
  const [showForm, setShowForm] = useState(false); // Toggle form

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const [position, setPosition] = useState("");
  const [status, setStatus] = useState("Active");
  const [editId, setEditId] = useState(null);

  // Search, Sort, Filter State
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [statusFilter, setStatusFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  // ---------- FETCH MEMBERS ----------
  const fetchMembers = () => {
    fetch(API + "/users/")
      .then(res => res.json())
      .then(data => {
        let allUsers = [];
        if (Array.isArray(data)) allUsers = data;
        else if (data.members) allUsers = data.members;
        else if (data.data) allUsers = data.data;

        // Filter out admin, manager, customer as per request
        const filtered = allUsers.filter(u => !["admin", "manager", "customer"].includes(u.role));
        setMembers(filtered);
      })
      .catch(error => {
        console.error("Error fetching members:", error);
        setMembers([]);
      });
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  // ---------- SAVE MEMBER ----------
  const saveMember = () => {
    const method = editId ? "PUT" : "POST";
    const url = editId ? API + "/users/" + editId : API + "/users/";

    const payload = {
      name,
      email,
      role, 
      position,
      is_active: status === "Active"
    };

    if (!editId) {
      payload.password = "member123";
    }

    fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(() => {
      clearForm();
      setShowForm(false);
      fetchMembers();
      if (refreshDashboard) refreshDashboard();
    });
  };

  // ---------- DELETE ----------
  const deleteMember = (id) => {
    if(window.confirm("Are you sure?")) {
      fetch(API + "/users/" + id, { method: "DELETE" })
        .then(() => {
          fetchMembers();
          if (refreshDashboard) refreshDashboard();
        });
    }
  };

  // ---------- CLEAR ----------
  const clearForm = () => {
    setName("");
    setEmail("");
    setRole("member");
    setPosition("");
    setStatus("Active");
    setEditId(null);
  };

  const handleEdit = (m) => {
    setEditId(m.id);
    setName(m.name);
    setEmail(m.email);
    setRole(m.role);
    setPosition(m.position);
    setStatus(m.is_active ? "Active" : "Inactive");
    setShowForm(true);
  };

  // ---------- COUNTERS ----------
  const total = members.length;
  const active = members.filter(m => m.is_active).length;
  const inactive = members.filter(m => !m.is_active).length;

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredMembers = members.filter(m => {
      const matchSearch = (m.name && m.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          (m.email && m.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          (m.position && m.position.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchStatus = statusFilter ? (statusFilter === 'Active' ? m.is_active : !m.is_active) : true;
      const matchRole = roleFilter ? m.role === roleFilter : true;
      return matchSearch && matchStatus && matchRole;
  });

  if (sortConfig.key) {
    filteredMembers.sort((a, b) => {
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
        <h2 className="section-title">👥 Members Management</h2>
        <button 
          className="btn btn-primary"
          onClick={() => {
            clearForm();
            setShowForm(!showForm);
          }}
          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
        >
          {showForm ? <><X size={16} /> Cancel</> : <><Plus size={16} /> Add Member</>}
        </button>
      </div>

      {/* STATS */}
      <div style={{display:"grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap:"20px", marginBottom:"2rem"}}>
        <StatCard title="Total Members" value={total} color="#3b82f6" icon="👥" />
        <StatCard title="Active Users" value={active} color="#10b981" icon="✅" />
        <StatCard title="Inactive Users" value={inactive} color="#64748b" icon="💤" />
      </div>

      {/* FORM (Toggleable) */}
      {showForm && (
        <div className="card animate-fade-in-up" style={{ maxWidth: "600px", marginBottom: "2rem" }}>
          <h3 style={{ marginTop: 0, marginBottom: "1.5rem" }}>{editId ? "Update Member" : "Create New Member"}</h3>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
            <div>
              <label className="form-label">Full Name</label>
              <input placeholder="John Doe" value={name}
                onChange={e=>setName(e.target.value)} className="form-input"/>
            </div>

            <div>
              <label className="form-label">Email Address</label>
              <input placeholder="john@example.com" value={email}
                onChange={e=>setEmail(e.target.value)} className="form-input"/>
            </div>

            <div>
              <label className="form-label">Role</label>
              <select value={role}
                onChange={e=>setRole(e.target.value)} className="form-select">
                <option value="member">Member</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <div>
              <label className="form-label">Position / Job Title</label>
              <input placeholder="e.g. Frontend Developer" value={position}
                onChange={e=>setPosition(e.target.value)} className="form-input"/>
            </div>

            <div>
              <label className="form-label">Status</label>
              <select value={status}
                onChange={e=>setStatus(e.target.value)} className="form-select">
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "2rem" }}>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}><X size={16} /> Cancel</button>
            <button className="btn btn-primary" onClick={saveMember} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Save size={16} /> {editId ? "Update Member" : "Create Member"}
            </button>
          </div>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="dashboard-controls" style={{ marginBottom: "1rem", padding: "1rem", background: "white", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}>
          <div className="search-bar" style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
              <input
                  type="text"
                  placeholder="Search members..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="form-input"
                  style={{ flex: 1 }}
              />
          </div>
          <div className="filter-controls" style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <select 
                  className="form-select" 
                  value={roleFilter} 
                  onChange={(e) => setRoleFilter(e.target.value)}
                  style={{ flex: 1, minWidth: "150px" }}
              >
                  <option value="">All Roles</option>
                  <option value="member">Member</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
              </select>
              <select 
                  className="form-select" 
                  value={statusFilter} 
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{ flex: 1, minWidth: "150px" }}
              >
                  <option value="">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
              </select>
              <div style={{ display: "flex", gap: "5px", alignItems: "center" }}>
                  <span className="text-muted text-sm">Sort by:</span>
                  <button className="btn btn-secondary" style={{padding:"4px 8px", fontSize:"0.8rem"}} onClick={() => handleSort('name')}>Name {sortConfig.key==='name' && (sortConfig.direction==='asc'?'↑':'↓')}</button>
                  <button className="btn btn-secondary" style={{padding:"4px 8px", fontSize:"0.8rem"}} onClick={() => handleSort('credit_points')}>Points {sortConfig.key==='credit_points' && (sortConfig.direction==='asc'?'↑':'↓')}</button>
              </div>
          </div>
      </div>

      {/* TABLE */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th onClick={() => handleSort('id')} style={{ cursor: "pointer" }}>ID {sortConfig.key === 'id' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('name')} style={{ cursor: "pointer" }}>Name {sortConfig.key === 'name' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('email')} style={{ cursor: "pointer" }}>Email {sortConfig.key === 'email' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('role')} style={{ cursor: "pointer" }}>Role {sortConfig.key === 'role' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('credit_points')} style={{ cursor: "pointer" }}>Credit Points {sortConfig.key === 'credit_points' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th onClick={() => handleSort('position')} style={{ cursor: "pointer" }}>Position {sortConfig.key === 'position' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredMembers.map(m => (
              <tr key={m.id}>
                <td>#{m.id}</td>
                <td>
                  <div style={{ fontWeight: "600", color: "#1e293b" }}>{m.name}</div>
                </td>
                <td>{m.email}</td>
                <td>
                  <span className={`badge ${
                    m.role === 'admin' ? 'badge-danger' :
                    m.role === 'manager' ? 'badge-info' :
                    'badge-gray'
                  }`}>
                    {m.role}
                  </span>
                </td>
                <td>
                    <span style={{fontWeight:"bold", color:"#0f766e"}}>{m.credit_points || 0}</span>
                </td>
                <td>{m.position || "-"}</td>

                <td>
                  <span className={`badge ${m.is_active ? 'badge-success' : 'badge-danger'}`}>
                    {m.is_active ? "Active" : "Inactive"}
                  </span>
                </td>

                <td>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button className="btn btn-secondary" style={{ padding: "0.4rem" }} onClick={()=>handleEdit(m)} title="Edit">
                      <Edit size={16} />
                    </button>
                    <button className="btn btn-danger" style={{ padding: "0.4rem" }} onClick={()=>deleteMember(m.id)} title="Delete">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}

/* ---------- STAT CARD ---------- */
const StatCard = ({title, value, color, icon}) => (
  <div className="card" style={{ 
    borderLeft: `4px solid ${color}`, 
    display: "flex", 
    alignItems: "center",
    justifyContent: "space-between",
    padding: "1.5rem"
  }}>
    <div>
        <p style={{color: "#64748b", fontSize: "0.875rem", marginBottom: "0.25rem", fontWeight: "500"}}>{title}</p>
        <h2 style={{margin: 0, fontSize: "1.75rem", color: "#1e293b"}}>{value}</h2>
    </div>
    <div style={{ 
        fontSize: "2rem", 
        opacity: 0.2, 
        background: color, 
        width: "50px", 
        height: "50px", 
        borderRadius: "12px", 
        display: "flex", 
        alignItems: "center", 
        justifyContent: "center",
        color: "white"
    }}>
        {icon}
    </div>
  </div>
);

export default Members;
