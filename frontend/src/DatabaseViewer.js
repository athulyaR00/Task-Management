import React, { useState, useEffect } from "react";
import { API_URL } from "./config";

const API = API_URL;

const TABLES = [
  { name: "Users", endpoint: "users" },
  { name: "Projects", endpoint: "projects" },
  { name: "Tickets", endpoint: "tickets" },
  { name: "Tasks", endpoint: "tasks" },
  { name: "Invoices", endpoint: "invoices" },
  { name: "Estimates", endpoint: "estimates" },
  { name: "Contracts", endpoint: "contracts" },
  { name: "Expenses", endpoint: "expenses" },
  { name: "Leads", endpoint: "leads" },
  { name: "Proposals", endpoint: "proposals" },
  { name: "Project Logs", endpoint: "project_logs" },
  { name: "Announcements", endpoint: "announcements" },
  { name: "Meetings", endpoint: "meetings" },
  { name: "Activities", endpoint: "activities/recent" }
];

function DatabaseViewer() {
  const [selectedTable, setSelectedTable] = useState(TABLES[0]);
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchData();
  }, [selectedTable]);

  const fetchData = () => {
    setLoading(true);
    setError(null);
    
    // Handle special cases or query params if needed
    let url = `${API}/${selectedTable.endpoint}/`;
    if (selectedTable.endpoint === "tickets") url += "?role=admin"; // Ensure we get all tickets
    
    fetch(url)
      .then(res => {
        if (!res.ok) throw new Error("Failed to fetch data");
        return res.json();
      })
      .then(data => {
        // Handle array or object response
        if (Array.isArray(data)) setData(data);
        else if (data.data && Array.isArray(data.data)) setData(data.data);
        else if (data.members && Array.isArray(data.members)) setData(data.members); // for users sometimes?
        else setData([]); 
      })
      .catch(err => {
        console.error(err);
        setError(err.message);
        setData([]);
      })
      .finally(() => setLoading(false));
  };

  const renderTable = () => {
    if (loading) return <div className="p-4 text-center">Loading...</div>;
    if (error) return <div className="p-4 text-center text-red-500">Error: {error}</div>;
    if (!data || data.length === 0) return <div className="p-4 text-center text-gray-500">No records found.</div>;

    // Dynamically generate columns based on first item keys
    const columns = Object.keys(data[0]);

    return (
      <div className="overflow-x-auto" style={{ maxWidth: "100%", overflowX: "auto" }}>
        <table className="data-table" style={{ fontSize: "0.85rem" }}>
          <thead>
            <tr>
              {columns.map(col => (
                <th key={col} style={{ whiteSpace: "nowrap" }}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, idx) => (
              <tr key={idx}>
                {columns.map(col => (
                  <td key={col} style={{ maxWidth: "300px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {renderCell(row[col])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderCell = (value) => {
    if (value === null || value === undefined) return <span className="text-gray-400">null</span>;
    if (typeof value === "boolean") return value ? "True" : "False";
    if (typeof value === "object") return JSON.stringify(value); // Basic object rendering
    return String(value);
  };

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 className="section-title">Database Viewer</h2>
        <div style={{ display: "flex", gap: "10px" }}>
            <select 
              className="form-select" 
              value={selectedTable.name}
              onChange={(e) => setSelectedTable(TABLES.find(t => t.name === e.target.value))}
              style={{ width: "200px" }}
            >
              {TABLES.map(t => (
                <option key={t.name} value={t.name}>{t.name}</option>
              ))}
            </select>
            <button className="btn btn-outline" onClick={fetchData}>Refresh</button>
        </div>
      </div>
      
      <p className="text-muted mb-4">
        Viewing <strong>{selectedTable.name}</strong> data directly from the database.
      </p>

      {renderTable()}
    </div>
  );
}

export default DatabaseViewer;
