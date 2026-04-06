import React, { useEffect, useState, useCallback } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { API_URL } from "./config";
import NotificationBell from "./NotificationBell";
import { Bot, BarChart, Calendar, FileText, FileSpreadsheet } from "lucide-react";
import GenericModule from "./GenericModule";
import Projects from "./projects";
import Tasks from "./Tasks";
import ManagerTickets from "./ManagerTickets";
import RealisticRobot from "./components/RealisticRobot";

const API = API_URL;

function ManagerDashboard({ user, logout }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [reviewTaskId, setReviewTaskId] = useState(null);
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [workloadSearch, setWorkloadSearch] = useState("");
  const [workloadSort, setWorkloadSort] = useState({ key: null, direction: 'asc' });
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  
  const fetchData = useCallback(() => {
    // Stats
    fetch(API + "/stats/")
      .then(res => res.json())
      .then(setStats);

    // Tasks (for dashboard widgets & workload)
    fetch(API + "/tasks/")
      .then(res => res.json())
      .then(setTasks);

    // Members (for workload)
    fetch(API + "/users/")
      .then(res => res.json())
      .then(data => setMembers(data));

    // Projects (for workload)
    fetch(API + "/projects/")
      .then(res => res.json())
      .then(setProjects);

    // Announcements
    fetch(API + "/announcements/")
      .then(res => res.json())
      .then(setAnnouncements);
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Live updates
    return () => clearInterval(interval);
  }, [fetchData]);

  const filterDataByDate = () => {
    let filteredProjects = projects;
    let filteredTasks = tasks;

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      filteredProjects = projects.filter(p => {
        const d = new Date(p.created_at || p.start_date || Date.now());
        return d >= start && d <= end;
      });

      filteredTasks = tasks.filter(t => {
        const d = new Date(t.created_at || Date.now());
        return d >= start && d <= end;
      });
    }

    return { filteredProjects, filteredTasks };
  };

  const downloadPDF = () => {
    const data = filterDataByDate();
    if (!data) return;
    const { filteredProjects, filteredTasks } = data;

    const doc = new jsPDF();
    doc.text("Project & Task Report", 14, 15);
    doc.setFontSize(10);
    
    if (startDate && endDate) {
        doc.text(`Period: ${startDate} to ${endDate}`, 14, 22);
    } else {
        doc.text(`Period: All Time`, 14, 22);
    }

    doc.setFontSize(12);
    doc.text(`Projects (${filteredProjects.length})`, 14, 30);
    
    const projectRows = filteredProjects.map(p => [p.name, p.status, p.deadline || "-", `${p.progress || 0}%`, p.company_name || "N/A"]);
    autoTable(doc, {
      startY: 35,
      head: [["Project Name", "Status", "Deadline", "Progress", "Client"]],
      body: projectRows,
    });

    let finalY = (doc.lastAutoTable && doc.lastAutoTable.finalY) || 35;
    
    doc.text(`Tasks (${filteredTasks.length})`, 14, finalY + 15);

    const taskRows = filteredTasks.map(t => [t.title, t.status, t.deadline || "-", t.assigned_to_name || "Unassigned"]);
    autoTable(doc, {
      startY: finalY + 20,
      head: [["Task Title", "Status", "Deadline", "Assigned To"]],
      body: taskRows,
    });

    const filename = startDate && endDate ? `Report_${startDate}_to_${endDate}.pdf` : `Report_All_Time.pdf`;
    doc.save(filename);
  };

  const downloadExcel = () => {
    const data = filterDataByDate();
    if (!data) return;
    const { filteredProjects, filteredTasks } = data;

    const wb = XLSX.utils.book_new();
    
    const wsProjects = XLSX.utils.json_to_sheet(filteredProjects.map(p => ({
        "Project Name": p.name,
        "Status": p.status,
        "Deadline": p.deadline || "-",
        "Progress": `${p.progress || 0}%`,
        "Client": p.company_name || "N/A"
    })));
    XLSX.utils.book_append_sheet(wb, wsProjects, "Projects");

    const wsTasks = XLSX.utils.json_to_sheet(filteredTasks.map(t => ({
        "Task Title": t.title,
        "Status": t.status,
        "Deadline": t.deadline || "-",
        "Assigned To": t.assigned_to_name || "Unassigned"
    })));
    XLSX.utils.book_append_sheet(wb, wsTasks, "Tasks");

    const excelBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const dataBlob = new Blob([excelBuffer], { type: "application/octet-stream" });
    const filename = startDate && endDate ? `Report_${startDate}_to_${endDate}.xlsx` : `Report_All_Time.xlsx`;
    saveAs(dataBlob, filename);
  };

  // --- UI COMPONENTS ---

  const Sidebar = () => (
    <div className="sidebar">
      <div className="sidebar-brand">
        <img src="/logo.png" alt="ProManage" className="sidebar-logo-img" />
        <span>ProManage</span>
      </div>
      <nav className="sidebar-nav">
        <div className="sidebar-section-label">MAIN MENU</div>
        <div 
          className="nav-item"
          onClick={() => window.dispatchEvent(new Event('toggle-ai-chat'))}
        >
          <span><Bot size={20} /></span> AI Assistant
        </div>
        <div 
          className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          <span>📊</span> Dashboard
        </div>
        <div 
          className={`nav-item ${activeTab === 'projects' ? 'active' : ''}`}
          onClick={() => setActiveTab('projects')}
        >
          <span>📁</span> Projects
        </div>
        <div 
          className={`nav-item ${activeTab === 'tasks' ? 'active' : ''}`}
          onClick={() => setActiveTab('tasks')}
        >
          <span>✅</span> Tasks
        </div>
        <div 
          className={`nav-item ${activeTab === 'workload' ? 'active' : ''}`}
          onClick={() => setActiveTab('workload')}
        >
          <span>📉</span> Workload
        </div>
        
        <div className="sidebar-section-label">MODULES</div>
        <div 
          className={`nav-item ${activeTab === 'tickets' ? 'active' : ''}`}
          onClick={() => setActiveTab('tickets')}
        >
          <span>🎫</span> Tickets
        </div>
        <div 
          className={`nav-item ${activeTab === 'meetings' ? 'active' : ''}`}
          onClick={() => setActiveTab('meetings')}
        >
          <span>📅</span> Meetings
        </div>
        <div 
          className={`nav-item ${activeTab === 'reports' ? 'active' : ''}`}
          onClick={() => setActiveTab('reports')}
        >
          <span>📈</span> Reports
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

  const renderContent = () => {
    if (activeTab === "dashboard") {
       return (
         <div className="animate-fade-in">
           <header className="header-flex">
             <div>
               <h1 className="section-title">Manager Overview</h1>
               <p className="text-muted m-0">Team performance and task tracking</p>
             </div>
           </header>
           
           <div className="stat-grid mb-2">
             <div className="card stat-card">
               <div className="stat-icon" style={{background:"#3b82f6"}}>📁</div>
               <div className="stat-info">
                 <div className="stat-label">Projects</div>
                 <div className="stat-value">{stats?.projects || 0}</div>
               </div>
             </div>
             <div className="card stat-card">
               <div className="stat-icon" style={{background:"#14b8a6"}}>✅</div>
               <div className="stat-info">
                 <div className="stat-label">Tasks</div>
                 <div className="stat-value">{stats?.tasks || 0}</div>
               </div>
             </div>
             <div className="card stat-card">
               <div className="stat-icon" style={{background:"#a855f7"}}>👥</div>
               <div className="stat-info">
                 <div className="stat-label">Members</div>
                 <div className="stat-value">{stats?.members || 0}</div>
               </div>
             </div>
           </div>

           <div className="flex-col-gap-1-5">

              {/* Pending Reviews Widget */}
              <div className="card">
                 <h3 className="section-title">Tasks Pending Review</h3>
                 {tasks.filter(t => t.status === "Under Review").length > 0 ? (
                    <div className="flex-col-gap-1">
                        {tasks.filter(t => t.status === "Under Review").map(t => (
                            <div key={t.id} className="summary-item" style={{display:"flex", justifyContent:"space-between", alignItems:"center"}}>
                                <div>
                                    <div className="font-medium">{t.title}</div>
                                    <div className="text-sm text-muted">Assigned to: {members.find(m => m.id === t.assigned_to)?.name || "Unknown"}</div>
                                </div>
                                <button className="btn btn-primary" style={{padding:"0.4rem 0.8rem", fontSize:"0.8rem"}} onClick={() => {
                                    setReviewTaskId(t.id);
                                    setActiveTab("tasks");
                                }}>
                                    Review
                                </button>
                            </div>
                        ))}
                    </div>
                 ) : <p className="text-muted">No tasks pending review</p>}
              </div>

              <div className="card">
                 <h3 className="section-title">Recent Announcements</h3>
                 {announcements.length > 0 ? (
                    <div className="flex-col-gap-1">
                        {announcements.slice(0,3).map(a => (
                            <div key={a.id} className="summary-item">
                                <div className="font-medium">{a.title}</div>
                                <div className="text-sm text-muted">{a.content.substring(0, 100)}...</div>
                            </div>
                        ))}
                    </div>
                 ) : <p className="text-muted">No announcements</p>}
              </div>
           </div>
         </div>
       );
    }
    
    if (activeTab === "projects") return <Projects />;
    if (activeTab === "tasks") return <Tasks user={user} reviewTaskId={reviewTaskId} setReviewTaskId={setReviewTaskId} />;
    
    if (activeTab === "tickets") return <ManagerTickets user={user} />;
    
    if (activeTab === "workload") {
        const handleWorkloadSort = (key) => {
            let direction = 'asc';
            if (workloadSort.key === key && workloadSort.direction === 'asc') {
                direction = 'desc';
            }
            setWorkloadSort({ key, direction });
        };

        // Prepare data with derived fields
        let memberData = members.map(m => ({
            ...m,
            activeTasks: tasks.filter(t => t.assigned_to === m.id && t.status !== "Completed").length
        }));
        
        let projectData = projects.map(p => ({
            ...p,
            activeTasks: tasks.filter(t => t.project_id === p.id && t.status !== "Completed").length
        }));

        // Filter
        if (workloadSearch) {
            memberData = memberData.filter(m => m.name.toLowerCase().includes(workloadSearch.toLowerCase()));
            projectData = projectData.filter(p => p.name.toLowerCase().includes(workloadSearch.toLowerCase()));
        }

        // Sort
        if (workloadSort.key) {
            const sortFn = (a, b) => {
                let aVal = a[workloadSort.key];
                let bVal = b[workloadSort.key];
                
                // For activeTasks, it's a number. For name, string.
                if (typeof aVal === 'string') {
                    aVal = aVal.toLowerCase();
                    bVal = bVal.toLowerCase();
                }

                if (aVal < bVal) return workloadSort.direction === 'asc' ? -1 : 1;
                if (aVal > bVal) return workloadSort.direction === 'asc' ? 1 : -1;
                return 0;
            };
            memberData.sort(sortFn);
            projectData.sort(sortFn);
        }

        return (
            <div className="animate-fade-in">
                <h2 className="section-title mb-2">Team Workload</h2>
                
                {/* Search Bar */}
                <div className="mb-3">
                    <input
                        type="text"
                        className="form-control"
                        placeholder="Search Members or Projects..."
                        value={workloadSearch}
                        onChange={(e) => setWorkloadSearch(e.target.value)}
                        style={{ maxWidth: "300px" }}
                    />
                </div>

                <div className="card mb-2">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th onClick={() => handleWorkloadSort('name')} style={{cursor: 'pointer'}}>Member {workloadSort.key === 'name' && (workloadSort.direction === 'asc' ? '↑' : '↓')}</th>
                                <th onClick={() => handleWorkloadSort('activeTasks')} style={{cursor: 'pointer'}}>Active Tasks {workloadSort.key === 'activeTasks' && (workloadSort.direction === 'asc' ? '↑' : '↓')}</th>
                                <th>Load</th>
                            </tr>
                        </thead>
                        <tbody>
                            {memberData.map(m => {
                                let loadColor = "success";
                                if(m.activeTasks > 5) loadColor = "warning";
                                if(m.activeTasks > 10) loadColor = "danger";
                                
                                return (
                                    <tr key={m.id}>
                                        <td>{m.name}</td>
                                        <td>{m.activeTasks}</td>
                                        <td>
                                            <span className={`badge badge-${loadColor}`}>
                                                {m.activeTasks > 10 ? "Overloaded" : m.activeTasks > 5 ? "High" : "Normal"}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                             {memberData.length === 0 && <tr><td colSpan="3" className="text-center">No members found.</td></tr>}
                        </tbody>
                    </table>
                </div>

                <h2 className="section-title mb-2" style={{marginTop: "2rem"}}>Project Workload</h2>
                <div className="card">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th onClick={() => handleWorkloadSort('name')} style={{cursor: 'pointer'}}>Project {workloadSort.key === 'name' && (workloadSort.direction === 'asc' ? '↑' : '↓')}</th>
                                <th onClick={() => handleWorkloadSort('activeTasks')} style={{cursor: 'pointer'}}>Active Tasks {workloadSort.key === 'activeTasks' && (workloadSort.direction === 'asc' ? '↑' : '↓')}</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {projectData.map(p => {
                                let statusColor = "success";
                                if(p.activeTasks > 10) statusColor = "warning";
                                if(p.activeTasks > 20) statusColor = "danger";

                                return (
                                    <tr key={p.id}>
                                        <td>{p.name}</td>
                                        <td>{p.activeTasks}</td>
                                        <td>
                                            <span className={`badge badge-${statusColor}`}>
                                                {p.activeTasks > 20 ? "Heavy" : p.activeTasks > 10 ? "Moderate" : "Light"}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                             {projectData.length === 0 && <tr><td colSpan="3" className="text-center">No projects found.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    }

    if (activeTab === "meetings") return <GenericModule user={user} title="Meetings" endpoint="meetings" columns={[{key:"id",label:"ID"}, {key:"subject",label:"Subject"}, {key:"date_time",label:"Date/Time"}]} createFields={[{key:"subject",label:"Subject"}, {key:"description",label:"Description", type:"textarea"}, {key:"date_time",label:"Date/Time", type:"datetime-local"}, {key:"attendees",label:"Attendees (JSON)", type:"textarea"}]} />;
    
    if (activeTab === "reports") {
        return (
          <div className="animate-fade-in">
            <header className="header-flex mb-4">
                <div>
                  <h1 className="section-title">Report Center</h1>
                  <p className="text-muted m-0">Generate comprehensive project reports for your team.</p>
                </div>
            </header>
    
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem" }}>
                <div className="card" style={{ borderLeft: "4px solid #3b82f6" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
                        <div style={{ background: "#eff6ff", padding: "0.5rem", borderRadius: "8px", color: "#3b82f6" }}>
                            <BarChart size={24} />
                        </div>
                        <div>
                            <h3 className="section-title m-0">Project & Task Reports</h3>
                            <p className="text-muted text-sm m-0">Generate PDF/Excel reports by date range</p>
                        </div>
                    </div>

                    <div style={{ background: "#f8fafc", padding: "1.25rem", borderRadius: "8px", marginBottom: "1.25rem" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
                            <div className="form-group mb-0">
                                <label style={{ fontSize: "0.85rem", fontWeight: "600", color: "#64748b", marginBottom: "0.25rem", display: "block" }}>Start Date</label>
                                <input 
                                    type="date" 
                                    className="form-input" 
                                    style={{ width: "100%", borderColor: "#cbd5e1" }}
                                    value={startDate} 
                                    min={`${new Date().getFullYear()}-01-01`} 
                                    onChange={e => setStartDate(e.target.value)} 
                                />
                            </div>
                            <div className="form-group mb-0">
                                <label style={{ fontSize: "0.85rem", fontWeight: "600", color: "#64748b", marginBottom: "0.25rem", display: "block" }}>End Date</label>
                                <input 
                                    type="date" 
                                    className="form-input" 
                                    style={{ width: "100%", borderColor: "#cbd5e1" }}
                                    value={endDate} 
                                    min={`${new Date().getFullYear()}-01-01`} 
                                    onChange={e => setEndDate(e.target.value)} 
                                />
                            </div>
                        </div>
                        <div className="text-xs text-muted" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <Calendar size={14} />
                            <span>Select a range to filter, or leave blank for all-time data.</span>
                        </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                        <button className="btn btn-primary" onClick={downloadPDF} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", padding: "0.75rem" }}>
                            <FileText size={18} /> 
                            <span>Download PDF</span>
                        </button>
                        <button className="btn btn-success" onClick={downloadExcel} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", padding: "0.75rem" }}>
                            <FileSpreadsheet size={18} /> 
                            <span>Download Excel</span>
                        </button>
                    </div>
                </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="main-content animate-fade-in">
        <div className="header-actions">
           <NotificationBell user={user} />
        </div>
        {renderContent()}
      </div>
      <RealisticRobot user={user} />
    </div>
  );
}

export default ManagerDashboard;
