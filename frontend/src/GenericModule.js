import React, { useState, useEffect } from "react";
import { API_URL } from "./config";
import { Plus, X, Save } from "lucide-react";

function GenericModule({ title, endpoint, columns, createFields, user, actions, customFilter }) {
  const [items, setItems] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [formData, setFormData] = useState({});
  
  // Search/Sort State
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/${endpoint}/`)
      .then((res) => res.json())
      .then((data) => setItems(data))
      .catch((err) => console.error(err));
  }, [endpoint]);

  const handleCreate = (e) => {
    e.preventDefault();
    const payload = { ...formData };
    createFields.forEach(field => {
        if (field.type === 'number') {
            payload[field.key] = Number(payload[field.key]);
        }
    });

    let url = `${API_URL}/${endpoint}/`;
    if (user && user.id) {
        url += `?user_id=${user.id}`;
    }

    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((res) => res.json())
      .then((newItem) => {
        setItems([...items, newItem]);
        setShowCreate(false);
        setFormData({});
      })
      .catch((err) => alert("Error creating item"));
  };

  const handleChange = (key, value) => {
    setFormData({ ...formData, [key]: value });
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Filter and Sort Logic
  let processedItems = items;
  if (customFilter) {
      processedItems = customFilter(items);
  }

  let filteredItems = processedItems.filter(item => {
    // Search
    const searchMatch = columns.some(col => {
      const val = item[col.key];
      return val && String(val).toLowerCase().includes(searchTerm.toLowerCase());
    });
    if (!searchMatch) return false;

    // Status Filter
    if (statusFilter) {
        // Try to find a status field
        const statusVal = item.status || item.status_after; // Adapt based on data
        if (statusVal && statusVal !== statusFilter) return false;
    }

    // Priority Filter
    if (priorityFilter) {
        const priorityVal = item.priority || item.priority_after;
        if (priorityVal && priorityVal !== priorityFilter) return false;
    }

    return true;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    if (!sortConfig.key) return 0;
    
    let aVal = sortConfig.key.includes('.') ? sortConfig.key.split('.').reduce((o, i) => o?.[i], a) : a[sortConfig.key];
    let bVal = sortConfig.key.includes('.') ? sortConfig.key.split('.').reduce((o, i) => o?.[i], b) : b[sortConfig.key];

    if (typeof aVal === 'string') {
      aVal = aVal.toLowerCase();
      bVal = bVal.toLowerCase();
    }

    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  return (
    <div className="animate-fade-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <h2 className="section-title">{title}</h2>
        {createFields && (
            <button
            className="btn btn-primary"
            onClick={() => setShowCreate(!showCreate)}
            style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            >
            {showCreate ? <><X size={16} /> Cancel</> : <><Plus size={16} /> New {title}</>}
            </button>
        )}
      </div>

      {/* Search & Filter Controls */}
      <div className="dashboard-controls" style={{ marginBottom: "1rem", padding: "1rem", background: "white", borderRadius: "8px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}>
          <div className="search-bar" style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
              <input
                  type="text"
                  placeholder={`Search ${title.toLowerCase()}...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="form-input"
                  style={{ flex: 1 }}
              />
          </div>
          <div className="filter-controls" style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
             {/* Only show Status/Priority filters if columns suggest they exist */}
             {columns.some(c => c.key.includes('status')) && (
                <select 
                    className="form-select" 
                    value={statusFilter} 
                    onChange={(e) => setStatusFilter(e.target.value)}
                    style={{ flex: 1, minWidth: "150px" }}
                >
                    <option value="">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                </select>
             )}
             {columns.some(c => c.key.includes('priority')) && (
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
             )}
          </div>
      </div>

      {showCreate && createFields && (
        <div className="card animate-fade-in-up" style={{ marginBottom: "2rem" }}>
          <h3 style={{ marginTop: 0, marginBottom: "1.5rem", fontSize: "1.25rem" }}>Create New {title}</h3>
          <form onSubmit={handleCreate} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.5rem" }}>
            {createFields.map((field) => (
              <div key={field.key} style={{ display: "flex", flexDirection: "column" }}>
                <label className="form-label">{field.label}</label>
                {field.type === "textarea" ? (
                  <textarea
                    className="form-input"
                    placeholder={field.placeholder || ""}
                    value={formData[field.key] || ""}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    style={{ minHeight: "100px" }}
                    required={field.required}
                  />
                ) : field.type === "select" ? (
                  <select
                    className="form-input"
                    value={formData[field.key] || ""}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    required={field.required}
                  >
                    <option value="">Select {field.label}</option>
                    {field.options && field.options.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="form-input"
                    type={field.type || "text"}
                    placeholder={field.placeholder || ""}
                    value={formData[field.key] || ""}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    required={field.required}
                  />
                )}
              </div>
            ))}
            <div style={{ gridColumn: "1 / -1", marginTop: "1rem", display: "flex", justifyContent: "flex-end", gap: "1rem" }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowCreate(false)}
                style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
              >
                <X size={16} /> Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
              >
                <Save size={16} /> Save {title}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="table-container">
        <table>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} onClick={() => handleSort(col.key)} style={{ cursor: "pointer", userSelect: "none" }}>
                  {col.label} {sortConfig.key === col.key ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}
                </th>
              ))}
              {actions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {sortedItems.map((item) => (
              <tr key={item.id}>
                {columns.map((col) => (
                <td key={col.key}>
                  {col.render ? col.render(item) : (
                    col.key.includes('.') ? col.key.split('.').reduce((o, i) => o?.[i], item) : item[col.key]
                  )}
                </td>
              ))}
                {actions && (
                  <td>
                    <div style={{display:"flex", gap:"0.5rem"}}>
                      {actions.map((action, idx) => (
                        <button
                          key={idx}
                          className={`btn btn-sm ${action.className || 'btn-secondary'}`}
                          onClick={() => action.onClick(item)}
                          title={action.label}
                          style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
                        >
                          {action.icon && <action.icon size={16} />}
                          {(!action.iconOnly) && action.label}
                        </button>
                      ))}
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {sortedItems.length === 0 && items.length > 0 && (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} style={{ padding: "3rem", textAlign: "center", color: "#94a3b8" }}>
                  <div>No matching {title.toLowerCase()} found</div>
                </td>
              </tr>
            )}
            {items.length === 0 && (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} style={{ padding: "3rem", textAlign: "center", color: "#94a3b8" }}>
                  <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📂</div>
                  <div>No {title.toLowerCase()} found</div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default GenericModule;
