import React, { useState, useEffect } from "react";
import { API_URL } from "./config";

const API = API_URL;

const UserLogs = () => {
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  useEffect(() => {
    fetch(`${API}/users/`).then(r=>r.json()).then(data => {
        // Sort by last_login desc
        const sorted = Array.isArray(data) ? data.sort((a,b) => new Date(b.last_login || 0) - new Date(a.last_login || 0)) : [];
        setUsers(sorted);
    });
  }, []);

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const filteredUsers = users.filter(u => 
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (sortConfig.key) {
      filteredUsers.sort((a, b) => {
          let aVal = a[sortConfig.key];
          let bVal = b[sortConfig.key];
          
          if (sortConfig.key === 'last_login') {
             aVal = aVal ? new Date(aVal).getTime() : 0;
             bVal = bVal ? new Date(bVal).getTime() : 0;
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
    <div className="card">
      <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"1rem"}}>
        <h3 className="section-title" style={{marginBottom:0}}>User Login Activity</h3>
        <input 
            type="text" 
            placeholder="Search users..." 
            className="form-input" 
            style={{maxWidth:"250px"}}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      <table style={{width:"100%", borderCollapse:"collapse"}}>
        <thead>
            <tr style={{borderBottom:"1px solid #eee", textAlign:"left"}}>
                <th onClick={() => handleSort('name')} style={{padding:"10px", cursor:"pointer"}}>User {sortConfig.key === 'name' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                <th onClick={() => handleSort('role')} style={{padding:"10px", cursor:"pointer"}}>Role {sortConfig.key === 'role' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                <th onClick={() => handleSort('last_login')} style={{padding:"10px", cursor:"pointer"}}>Last Login {sortConfig.key === 'last_login' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                <th onClick={() => handleSort('login_count')} style={{padding:"10px", cursor:"pointer"}}>Login Count {sortConfig.key === 'login_count' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                <th onClick={() => handleSort('is_logged_in')} style={{padding:"10px", cursor:"pointer"}}>Status {sortConfig.key === 'is_logged_in' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
            </tr>
        </thead>
        <tbody>
            {filteredUsers.map(u => (
                <tr key={u.id} style={{borderBottom:"1px solid #f9f9f9"}}>
                    <td style={{padding:"10px"}}>
                        <div className="font-medium">{u.name}</div>
                        <div className="text-muted text-xs">{u.email}</div>
                    </td>
                    <td style={{padding:"10px"}}><span className="badge badge-info">{u.role}</span></td>
                    <td style={{padding:"10px"}}>{u.last_login ? new Date(u.last_login).toLocaleString() : "Never"}</td>
                    <td style={{padding:"10px"}}>{u.login_count || 0}</td>
                    <td style={{padding:"10px"}}>
                        {u.is_logged_in ? <span className="text-done">● Online</span> : <span className="text-muted">● Offline</span>}
                    </td>
                </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
};

export default UserLogs;
