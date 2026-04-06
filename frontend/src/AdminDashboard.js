import React, { useState, useEffect } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import Tasks from "./Tasks";
import Projects from "./projects";
import Members from "./Members";
import GenericModule from "./GenericModule";
import NotificationBell from "./NotificationBell";
import AdminTickets from "./AdminTickets";
import UserLogs from "./UserLogs";
import RealisticRobot from "./components/RealisticRobot";

import { API_URL } from "./config";
import { FileCheck, UserPlus, ArrowRightLeft, Download, Plus, FolderPlus, LogOut, LayoutDashboard, Folder, CheckSquare, Users, Ticket, FileText, FileSpreadsheet, FileSignature, DollarSign, Target, FilePen, Calendar, BarChart, TrendingUp, Megaphone, Lock, ClipboardList, Bot } from "lucide-react";

const API = API_URL;

function AdminDashboard({ user, logout }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState({ projects: 0, tasks: 0, members: 0 });
  const [recentProjects, setRecentProjects] = useState([]);
  const [activities, setActivities] = useState([]);
  const [allProjects, setAllProjects] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [allMembers, setAllMembers] = useState([]); // Added for dashboard details
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [customers, setCustomers] = useState([]);
  const [creditMultiplier, setCreditMultiplier] = useState(10);

  const [invoiceStats, setInvoiceStats] = useState(null);
  const [leadsPipeline, setLeadsPipeline] = useState(null);

  useEffect(() => {
    fetchStats();
    
    fetchRecentProjects();
    fetchActivities();
    fetchProjects();
    fetchTasks();
    fetchCustomers();
    fetchMembers(); // Added fetchMembers call

    const interval = setInterval(() => {
      fetchStats();
      fetchRecentProjects();
      fetchActivities();
      // fetchProjects(); // Optionally poll these too if needed, but maybe overkill
    }, 10000); // Poll every 10s for live updates

    return () => clearInterval(interval);
  }, []);

  const fetchProjects = () => {
      fetch(`${API}/projects/`)
      .then(r=>r.json())
      .then(setAllProjects)
      .catch(e=>console.error(e));
  };

  const fetchTasks = () => {
      fetch(`${API}/tasks/`)
      .then(r=>r.json())
      .then(setAllTasks)
      .catch(e=>console.error(e));
  };
  
  const fetchCustomers = () => {
      fetch(`${API}/users/`)
      .then(r=>r.json())
      .then(data => {
          const list = Array.isArray(data) ? data.filter(u => u.role === 'customer' || u.role === 'client') : [];
          setCustomers(list);
      })
      .catch(e=>console.error(e));
  };

  const fetchMembers = () => {
      fetch(`${API}/users/`)
      .then(r=>r.json())
      .then(data => {
          const list = Array.isArray(data) ? data.filter(u => u.role === 'member') : [];
          setAllMembers(list);
      })
      .catch(e=>console.error(e));
  };



  const fetchStats = () => {
    fetch(`${API}/stats/`).then(r=>r.json()).then(setStats);
  };

  const fetchRecentProjects = () => {
    fetch(`${API}/projects/recent/`)
      .then(r=>r.json())
      .then(setRecentProjects);
  };

  const fetchActivities = () => {
    fetch(`${API}/activities/recent/`)
      .then(r=>r.json())
      .then(setActivities);
  };

  const calculateInvoiceStats = (invoices) => {
    const result = {
        totalAmount: 0,
        totalPaid: 0,
        totalOverdue: 0,
        totalOutstanding: 0,
        byStatus: {},
        monthly: []
    };

    const monthlyMap = {};

    invoices.forEach(inv => {
        const amount = Number(inv.amount) || 0;
        const status = inv.status || "Unknown";
        result.totalAmount += amount;
        result.byStatus[status] = (result.byStatus[status] || 0) + amount;

        if (status === "Paid") {
            result.totalPaid += amount;
        }
        if (status === "Overdue") {
            result.totalOverdue += amount;
        }
        if (status === "Sent" || status === "Overdue") {
            result.totalOutstanding += amount;
        }

        if (inv.invoice_date) {
            const d = new Date(inv.invoice_date);
            if (!isNaN(d)) {
                const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
                monthlyMap[key] = (monthlyMap[key] || 0) + amount;
            }
        }
    });

    result.monthly = Object.entries(monthlyMap)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, value]) => ({ month, value }));

    return result;
  };

  const fetchInvoices = () => {
    fetch(`${API}/invoices/`)
      .then(r => r.json())
      .then(data => setInvoiceStats(calculateInvoiceStats(Array.isArray(data) ? data : [])))
      .catch(e => console.error(e));
  };

  const calculateLeadsPipeline = (leads) => {
    const stages = ["New", "Contacted", "Qualified", "Won", "Lost"];
    const counts = {};
    stages.forEach(s => { counts[s] = 0; });

    const total = Array.isArray(leads) ? leads.length : 0;
    (Array.isArray(leads) ? leads : []).forEach(lead => {
        const status = lead.status || "New";
        counts[status] = (counts[status] || 0) + 1;
    });

    const won = counts["Won"] || 0;
    const conversionRate = total > 0 ? Math.round((won / total) * 100) : 0;

    return { stages, counts, total, conversionRate };
  };

  const fetchLeads = () => {
    fetch(`${API}/leads/`)
      .then(r => r.json())
      .then(data => setLeadsPipeline(calculateLeadsPipeline(Array.isArray(data) ? data : [])))
      .catch(e => console.error(e));
  };

  useEffect(() => {
    if (activeTab === "invoices") {
        fetchInvoices();
    }
    if (activeTab === "leads") {
        fetchLeads();
    }
  }, [activeTab]);

  const downloadMembersPDF = () => {
      fetch(`${API}/users/`)
      .then(r => r.json())
      .then(users => {
          const doc = new jsPDF();
          doc.text("Members Registry Report", 14, 15);
          doc.setFontSize(10);
          doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 22);

          const members = users.filter(u => u.role === 'member');
          doc.setFontSize(12);
          doc.text(`Members (${members.length})`, 14, 30);
          
          const memberRows = members.map(u => [u.name, u.email, u.position || "-"]);
          autoTable(doc, {
            startY: 35,
            head: [["Name", "Email", "Position"]],
            body: memberRows,
          });

          doc.save("Members_Registry.pdf");
      })
      .catch(e => alert("Error downloading members registry"));
  };

  const downloadCustomersPDF = () => {
      fetch(`${API}/users/`)
      .then(r => r.json())
      .then(users => {
          const doc = new jsPDF();
          doc.text("Customers Registry Report", 14, 15);
          doc.setFontSize(10);
          doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 22);

          const customers = users.filter(u => u.role === 'customer' || u.role === 'client');
          
          doc.setFontSize(12);
          doc.text(`Customers (${customers.length})`, 14, 30);

          const customerRows = customers.map(u => {
              const userProjects = allProjects.filter(p => (p.company_name || "").toLowerCase() === (u.company_name || "").toLowerCase());
              const projectNames = userProjects.map(p => p.name).join(", ") || "-";
              return [u.name, u.email, u.company_name || "-", projectNames];
          });

          autoTable(doc, {
            startY: 35,
            head: [["Name", "Email", "Company", "Projects"]],
            body: customerRows,
          });

          doc.save("Customers_Registry.pdf");
      })
      .catch(e => alert("Error downloading customers registry"));
  };

  const filterDataByDate = () => {
    let filteredProjects = allProjects;
    let filteredTasks = allTasks;

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      // Filter projects created within range
      filteredProjects = allProjects.filter(p => {
        const d = new Date(p.created_at || p.start_date || Date.now()); 
        return d >= start && d <= end;
      });

      // Filter tasks created within range
      filteredTasks = allTasks.filter(t => {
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
    
    const projectRows = filteredProjects.map(p => [p.name, p.status, p.deadline || "-", `${p.progress}%`, p.company_name || "N/A"]);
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
        "Progress": `${p.progress}%`,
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

  const renderContent = () => {
    if (activeTab === "dashboard") {
      return (
        <div className="animate-fade-in">
          <header className="header-flex">
            <div>
              <h1 className="section-title">Admin Overview</h1>
              <p className="text-muted m-0">System performance and project analytics</p>
            </div>
            <div className="flex-gap-10">
                <button className="btn btn-primary" onClick={() => setActiveTab("reports")}>Download Report</button>
            </div>
          </header>

          {/* Stats Grid */}
          <div className="stat-grid mb-2">
            <Stat title="Total Projects" value={stats.projects} color="#3b82f6" icon="📁" onClick={() => setActiveTab("projects")} />
            <Stat title="Active Tasks" value={stats.tasks} color="#14b8a6" icon="✅" onClick={() => setActiveTab("tasks")} />
            <Stat title="Team Members" value={stats.members} color="#a855f7" icon="👥" onClick={() => setActiveTab("members")} />
          </div>

          <div className="dashboard-main-grid">
            
            {/* Left Column */}
            <div className="flex-col-gap-1-5">
              
              {/* Recent Projects */}
              <div className="card">
                <div className="header-flex" style={{ marginBottom: "1.5rem" }}>
                  <h3 className="section-title m-0">Recent Projects</h3>
                  <span style={{ color: "#3b82f6", cursor: "pointer", fontSize: "0.9rem" }} onClick={() => setActiveTab("projects")}>View All</span>
                </div>
                {recentProjects.length > 0 ? (
                  <div className="grid-gap-10">
                    {recentProjects.map(p => {
                      const projectTasks = allTasks.filter(t => t.project_id === p.id);
                      const openTasks = projectTasks.filter(t => t.status !== "Completed");
                      return (
                        <div key={p.id} className="summary-item">
                          <div style={{ flex: 1 }}>
                            <div className="font-medium" style={{ color: "#334155" }}>{p.name}</div>
                            <div className="text-muted text-xs">{p.company_name || "Internal"}</div>
                            <div className="text-muted text-xs">Due: {p.deadline || "No Date"}</div>
                            <div className="text-muted text-xs">
                              {openTasks.length} open {openTasks.length === 1 ? "task" : "tasks"}
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                             <div className="badge badge-info" style={{ fontSize: "0.7rem", marginBottom: "4px", display: "inline-block" }}>{p.status}</div>
                             <div style={{ width: "80px", marginLeft: "auto" }}>
                               <div className="progress-container" style={{ height: "4px" }}>
                                 <div className="progress-fill" style={{ width: `${p.progress}%`, background: "#3b82f6" }}></div>
                               </div>
                             </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-muted text-center" style={{ padding: "2rem" }}>No active projects</p>
                )}
              </div>

              {/* Resource Allocation / Team Performance Mockup */}
              <div className="card">
                 <h3 className="section-title" style={{ marginBottom: "1.5rem" }}>Resource Allocation</h3>
                 <div style={{ display: "flex", justifyContent: "space-around", textAlign: "center" }}>
                    <div>
                        <div className="resource-circle" style={{ borderColor: "#3b82f6" }}>
                            <span className="font-bold" style={{ fontSize: "1.2rem" }}>45%</span>
                        </div>
                        <div className="resource-label">Development</div>
                    </div>
                    <div>
                        <div className="resource-circle" style={{ borderColor: "#14b8a6" }}>
                            <span className="font-bold" style={{ fontSize: "1.2rem" }}>30%</span>
                        </div>
                        <div className="resource-label">Design</div>
                    </div>
                    <div>
                        <div className="resource-circle" style={{ borderColor: "#a855f7" }}>
                            <span className="font-bold" style={{ fontSize: "1.2rem" }}>25%</span>
                        </div>
                        <div className="resource-label">Marketing</div>
                    </div>
                 </div>
              </div>

              <div className="card">
                 <div className="header-flex" style={{ marginBottom: "1.5rem" }}>
                    <h3 className="section-title m-0">Team Members</h3>
                    <span style={{ color: "#3b82f6", cursor: "pointer", fontSize: "0.9rem" }} onClick={() => setActiveTab("members")}>View All</span>
                 </div>
                 <div className="grid-gap-10">
                    {allMembers.slice(0, 5).map(m => {
                        const memberTasks = allTasks.filter(t => t.assigned_to === m.id);
                        const openTasks = memberTasks.filter(t => t.status !== "Completed");
                        return (
                          <div key={m.id} className="flex-gap-10" style={{ alignItems: "center", padding: "8px 0", borderBottom: "1px solid #f1f5f9" }}>
                              <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#e2e8f0", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", fontWeight: "bold", color: "#64748b" }}>
                                  {m.name.charAt(0).toUpperCase()}
                              </div>
                              <div style={{ flex: 1 }}>
                                  <div className="font-medium" style={{ fontSize: "0.9rem" }}>{m.name}</div>
                                  <div className="text-muted text-xs">{m.position || "Member"}</div>
                                  {m.email && <div className="text-muted text-xs">{m.email}</div>}
                                  <div className="text-muted text-xs">
                                    {openTasks.length} open {openTasks.length === 1 ? "task" : "tasks"}
                                  </div>
                              </div>
                              <div className={`badge ${m.is_active ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: "0.7rem", padding: "2px 6px" }}>
                                  {m.is_active ? "Active" : "Inactive"}
                              </div>
                          </div>
                        );
                    })}
                    {allMembers.length === 0 && <p className="text-muted text-center">No members found</p>}
                 </div>
              </div>

            </div>

            {/* Right Column */}
            <div className="flex-col-gap-1-5">

              <div className="card">
                <div className="header-flex" style={{ marginBottom: "1.5rem" }}>
                  <h3 className="section-title m-0">Urgent Tasks</h3>
                  <span style={{ color: "#3b82f6", cursor: "pointer", fontSize: "0.9rem" }} onClick={() => setActiveTab("tasks")}>View All</span>
                </div>
                {allTasks.filter(t => t.status !== "Completed").length > 0 ? (
                  <div className="grid-gap-10">
                    {allTasks
                      .filter(t => t.status !== "Completed")
                      .sort((a, b) => {
                        const ad = a.deadline ? new Date(a.deadline) : null;
                        const bd = b.deadline ? new Date(b.deadline) : null;
                        if (!ad && !bd) return 0;
                        if (!ad) return 1;
                        if (!bd) return -1;
                        return ad - bd;
                      })
                      .slice(0, 5)
                      .map(t => {
                        const project = allProjects.find(p => p.id === t.project_id);
                        const projectName = project ? project.name : "No Project";
                        const assignedName = t.assigned_to_name || (allMembers.find(m => m.id === t.assigned_to)?.name) || "Unassigned";
                        const hasDeadline = !!t.deadline;
                        const isOverdue = hasDeadline && new Date(t.deadline) < new Date();
                        return (
                          <div key={t.id} className="summary-item">
                            <div style={{ flex: 1 }}>
                              <div className="font-medium" style={{ color: "#334155" }}>{t.title}</div>
                              <div className="text-muted text-xs">Project: {projectName}</div>
                              <div className="text-muted text-xs">Assigned: {assignedName}</div>
                              <div className="text-muted text-xs">
                                Due: {t.deadline || "No Date"}{" "}
                                {isOverdue && (
                                  <span style={{ color: "#dc2626", marginLeft: "4px" }}>(Overdue)</span>
                                )}
                              </div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                              <div className="badge badge-info" style={{ fontSize: "0.7rem", padding: "2px 6px", marginBottom: "4px" }}>
                                 {t.priority}
                              </div>
                              <div>
                                <span
                                  className={`badge ${
                                    t.status === "Completed"
                                      ? "badge-success"
                                      : t.status === "In Progress"
                                      ? "badge-info"
                                      : t.status === "Pending"
                                      ? "badge-warning"
                                      : "badge-gray"
                                  }`}
                                  style={{ fontSize: "0.7rem", padding: "2px 6px" }}
                                >
                                  {t.status}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <p className="text-muted text-center" style={{ padding: "1rem" }}>No urgent tasks</p>
                )}
              </div>
              
              {/* Activity Feed */}
              <div className="card" style={{ height: "fit-content" }}>
                <h3 className="section-title" style={{ marginBottom: "1.5rem" }}>Activity Feed</h3>
                <div className="flex-col-gap-1-5" style={{ gap: "1rem", maxHeight: "260px", overflowY: "auto", paddingRight: "4px" }}>
                  {activities.map(a => (
                    <div key={a.id} className="flex-gap-10" style={{ alignItems: "start" }}>
                      <div style={{ minWidth: "30px", height: "30px", background: "#e0f2fe", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "#0284c7" }}>
                        ⚡
                      </div>
                      <div>
                        <div className="text-sm" style={{ color: "#334155" }}>{a.message}</div>
                        <div className="text-xs text-muted" style={{ marginTop: "2px" }}>Just now</div>
                      </div>
                    </div>
                  ))}
                  {activities.length === 0 && <p className="text-muted">No recent activity</p>}
                </div>
              </div>

            </div>
          </div>
        </div>
      );
    }

    const convertProposal = (item) => {
        if(!window.confirm("Convert to Contract & Project?")) return;
        fetch(`${API}/proposals/${item.id}/convert`, {method:"POST"})
        .then(r=>r.json())
        .then(d=>alert(d.message)).catch(e=>alert("Error converting"));
    };
    const convertEstimate = (item) => {
        if(!window.confirm("Convert to Invoice & Project?")) return;
        fetch(`${API}/estimates/${item.id}/convert`, {method:"POST"})
        .then(r=>r.json())
        .then(d=>alert(d.message)).catch(e=>alert("Error converting"));
    };
    const convertLead = (item) => {
        if(!window.confirm("Convert to Client User?")) return;
        fetch(`${API}/leads/${item.id}/convert_to_client`, {method:"POST"})
        .then(r=>r.json())
        .then(d=>alert(d.message)).catch(e=>alert("Error converting"));
    };

    if (activeTab === "tasks") return <Tasks isAdmin user={user} />;
    if (activeTab === "projects") return <Projects isAdmin />;
    if (activeTab === "members") return <Members isAdmin />;
    
    if (activeTab === "tickets") return <AdminTickets user={user} />;
    
    if (activeTab === "invoices") {
        const statusOrder = ["Draft", "Sent", "Paid", "Overdue"];
        const byStatus = invoiceStats?.byStatus || {};
        const maxStatusAmount = statusOrder.reduce(
            (max, key) => Math.max(max, byStatus[key] || 0),
            0
        );
        const monthly = invoiceStats?.monthly || [];
        const maxMonthly = monthly.reduce(
            (max, m) => Math.max(max, m.value),
            0
        );

        return (
            <div className="animate-fade-in">
                <div
                    className="dashboard-controls"
                    style={{
                        marginBottom: "1.5rem",
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                        gap: "1rem"
                    }}
                >
                    <div className="card" style={{ padding: "1.5rem" }}>
                        <h3 className="section-title" style={{ marginBottom: "0.75rem" }}>
                            Invoice Totals
                        </h3>
                        {invoiceStats ? (
                            <div className="flex-col-gap-10" style={{ gap: "0.5rem" }}>
                                <div className="text-sm">
                                    <strong>Total Amount:</strong> {invoiceStats.totalAmount || 0}
                                </div>
                                <div className="text-sm">
                                    <strong>Paid:</strong> {invoiceStats.totalPaid || 0}
                                </div>
                                <div className="text-sm">
                                    <strong>Overdue:</strong> {invoiceStats.totalOverdue || 0}
                                </div>
                                <div className="text-sm">
                                    <strong>Outstanding (Sent + Overdue):</strong>{" "}
                                    {invoiceStats.totalOutstanding || 0}
                                </div>
                            </div>
                        ) : (
                            <p className="text-muted text-sm">Loading invoice totals...</p>
                        )}
                    </div>

                    <div className="card" style={{ padding: "1.5rem" }}>
                        <h3 className="section-title" style={{ marginBottom: "0.75rem" }}>
                            Amount by Status
                        </h3>
                        {invoiceStats ? (
                            <div className="flex-col-gap-10" style={{ gap: "0.75rem" }}>
                                {statusOrder.map((status) => {
                                    const value = byStatus[status] || 0;
                                    const width =
                                        maxStatusAmount > 0
                                            ? Math.max((value / maxStatusAmount) * 100, value > 0 ? 8 : 0)
                                            : 0;
                                    return (
                                        <div key={status}>
                                            <div className="flex-gap-10" style={{ justifyContent: "space-between", marginBottom: "0.25rem" }}>
                                                <span className="text-sm">{status}</span>
                                                <span className="text-sm">{value}</span>
                                            </div>
                                            <div
                                                style={{
                                                    width: "100%",
                                                    height: "8px",
                                                    background: "#e2e8f0",
                                                    borderRadius: "999px",
                                                    overflow: "hidden"
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        width: `${width}%`,
                                                        height: "100%",
                                                        background:
                                                            status === "Paid"
                                                                ? "#22c55e"
                                                                : status === "Overdue"
                                                                ? "#ef4444"
                                                                : "#3b82f6",
                                                        transition: "width 0.3s ease"
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-muted text-sm">No invoice data yet</p>
                        )}
                    </div>

                    <div className="card" style={{ padding: "1.5rem" }}>
                        <h3 className="section-title" style={{ marginBottom: "0.75rem" }}>
                            Amount by Month
                        </h3>
                        {invoiceStats && monthly.length > 0 ? (
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "flex-end",
                                    gap: "0.75rem",
                                    height: "160px"
                                }}
                            >
                                {monthly.map((m) => {
                                    const height =
                                        maxMonthly > 0 ? (m.value / maxMonthly) * 100 : 0;
                                    return (
                                        <div
                                            key={m.month}
                                            style={{
                                                display: "flex",
                                                flexDirection: "column",
                                                alignItems: "center",
                                                flex: 1,
                                                minWidth: "40px"
                                            }}
                                        >
                                            <div
                                                style={{
                                                    width: "100%",
                                                    borderRadius: "6px 6px 0 0",
                                                    background: "linear-gradient(180deg, #3b82f6, #1d4ed8)",
                                                    height: `${height}%`,
                                                    transition: "height 0.3s ease"
                                                }}
                                            />
                                            <div
                                                className="text-xs text-muted"
                                                style={{ marginTop: "0.25rem", textAlign: "center" }}
                                            >
                                                {m.month}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="text-muted text-sm">No monthly invoice data yet</p>
                        )}
                    </div>
                </div>

                <GenericModule
                    user={user}
                    title="Invoices"
                    endpoint="invoices"
                    columns={[
                        { key: "id", label: "ID" },
                        { key: "invoice_number", label: "Invoice #" },
                        { key: "client_id", label: "Client ID" },
                        { key: "amount", label: "Amount" },
                        { key: "status", label: "Status" },
                        { key: "invoice_date", label: "Invoice Date" },
                        { key: "due_date", label: "Due Date" },
                        { key: "linked_project_id", label: "Project ID" }
                    ]}
                    createFields={[
                        { key: "invoice_number", label: "Invoice #", required: true },
                        { key: "client_id", label: "Client ID", type: "number" },
                        { key: "amount", label: "Amount", type: "number", required: true },
                        {
                            key: "status",
                            label: "Status",
                            type: "select",
                            options: ["Draft", "Sent", "Paid", "Overdue"],
                            required: true
                        },
                        { key: "invoice_date", label: "Invoice Date", type: "date" },
                        { key: "due_date", label: "Due Date", type: "date" },
                        { key: "linked_project_id", label: "Project ID", type: "number" },
                        { key: "line_items", label: "Line Items (JSON)", type: "textarea" }
                    ]}
                />
            </div>
        );
    }

    if (activeTab === "estimates") return (
        <GenericModule
            user={user}
            title="Estimates"
            endpoint="estimates"
            columns={[
                { key: "id", label: "ID" },
                { key: "estimate_number", label: "Estimate #" },
                { key: "client_id", label: "Client ID" },
                { key: "amount", label: "Amount" },
                { key: "status", label: "Status" },
                { key: "valid_until", label: "Valid Until" },
                { key: "estimated_hours", label: "Estimated Hours" },
                { key: "tax", label: "Tax" },
                { key: "converted_invoice_id", label: "Invoice ID" },
                { key: "created_at", label: "Created At" }
            ]}
            createFields={[
                { key: "estimate_number", label: "Estimate #", required: true },
                { key: "client_id", label: "Client ID", type: "number" },
                { key: "amount", label: "Amount", type: "number", required: true },
                { key: "status", label: "Status", type: "select", options: ["Draft", "Sent", "Approved", "Rejected"], required: true },
                { key: "valid_until", label: "Valid Until", type: "date" },
                { key: "estimated_hours", label: "Estimated Hours", type: "number" },
                { key: "tax", label: "Tax", type: "number" },
                { key: "line_items", label: "Line Items (JSON)", type: "textarea" }
            ]}
            actions={[
                { label: "Convert", icon: FileCheck, onClick: convertEstimate, className: "btn-primary" }
            ]}
        />
    );

    if (activeTab === "contracts") return (
        <GenericModule
            user={user}
            title="Contracts"
            endpoint="contracts"
            columns={[
                { key: "id", label: "ID" },
                { key: "title", label: "Title" },
                { key: "client_id", label: "Client ID" },
                { key: "value", label: "Value" },
                { key: "start_date", label: "Start" },
                { key: "end_date", label: "End" },
                { key: "contract_type", label: "Type" },
                { key: "status", label: "Status" },
                { key: "created_at", label: "Created At" }
            ]}
            createFields={[
                { key: "title", label: "Title", required: true },
                { key: "client_id", label: "Client ID", type: "number" },
                { key: "value", label: "Value", type: "number", required: true },
                { key: "start_date", label: "Start Date", type: "date", required: true },
                { key: "end_date", label: "End Date", type: "date", required: true },
                { key: "contract_type", label: "Type", type: "select", options: ["Fixed", "Hourly"] },
                { key: "status", label: "Status", type: "select", options: ["Active", "Expired", "Terminated"] },
                { key: "payment_terms", label: "Payment Terms", type: "textarea" },
                { key: "signed_document_path", label: "Signed Doc Path" }
            ]}
        />
    );

    if (activeTab === "expenses") return (
        <GenericModule
            user={user}
            title="Expenses"
            endpoint="expenses"
            columns={[
                { key: "id", label: "ID" },
                { key: "note", label: "Note" },
                { key: "amount", label: "Amount" },
                { key: "date", label: "Date" },
                { key: "category", label: "Category" },
                { key: "payment_method", label: "Payment Method" },
                { key: "linked_project_id", label: "Project ID" },
                { key: "reimbursable", label: "Reimbursable" },
                { key: "approved_by_id", label: "Approved By" },
                { key: "created_at", label: "Created At" }
            ]}
            createFields={[
                { key: "note", label: "Note", required: true },
                { key: "amount", label: "Amount", type: "number", required: true },
                { key: "date", label: "Date", type: "date", required: true },
                {
                    key: "category",
                    label: "Category",
                    type: "select",
                    options: ["Travel", "Software", "Salary", "Office", "Other"],
                    required: true
                },
                {
                    key: "payment_method",
                    label: "Payment Method",
                    type: "select",
                    options: ["Cash", "Card", "Bank Transfer", "Online"]
                },
                { key: "linked_project_id", label: "Project ID", type: "number" },
                { key: "receipt_path", label: "Receipt Path" },
                { key: "approved_by_id", label: "Approved By (User ID)", type: "number" }
            ]}
        />
    );

    if (activeTab === "leads") {
        const pipeline = leadsPipeline;

        return (
            <div className="animate-fade-in">
                <div className="card" style={{ marginBottom: "1.5rem", padding: "1.5rem" }}>
                    <h2 className="section-title" style={{ marginBottom: "0.5rem" }}>
                        Leads Pipeline
                    </h2>
                    {pipeline ? (
                        <>
                            <p className="section-subtitle" style={{ marginBottom: "1rem" }}>
                                Total Leads: {pipeline.total} • Conversion (Won):{" "}
                                {pipeline.conversionRate}%
                            </p>
                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                                    gap: "1rem"
                                }}
                            >
                                {pipeline.stages.map((stage) => {
                                    const count = pipeline.counts[stage] || 0;
                                    const percent =
                                        pipeline.total > 0
                                            ? Math.round((count / pipeline.total) * 100)
                                            : 0;
                                    return (
                                        <div
                                            key={stage}
                                            className="card"
                                            style={{
                                                padding: "1rem",
                                                background: "#0f172a",
                                                color: "white",
                                                borderRadius: "12px"
                                            }}
                                        >
                                            <div
                                                className="text-sm"
                                                style={{ fontWeight: 600, marginBottom: "0.25rem" }}
                                            >
                                                {stage}
                                            </div>
                                            <div
                                                className="text-2xl"
                                                style={{ fontWeight: 700, marginBottom: "0.25rem" }}
                                            >
                                                {count}
                                            </div>
                                            <div
                                                className="text-xs"
                                                style={{ opacity: 0.75, marginBottom: "0.35rem" }}
                                            >
                                                {percent}% of leads
                                            </div>
                                            <div
                                                style={{
                                                    width: "100%",
                                                    height: "6px",
                                                    background: "rgba(148, 163, 184, 0.5)",
                                                    borderRadius: "999px",
                                                    overflow: "hidden"
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        width: `${percent}%`,
                                                        height: "100%",
                                                        background:
                                                            stage === "Won"
                                                                ? "#22c55e"
                                                                : stage === "Lost"
                                                                ? "#ef4444"
                                                                : "#3b82f6",
                                                        transition: "width 0.3s ease"
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    ) : (
                        <p className="text-muted text-sm">Loading pipeline...</p>
                    )}
                </div>

                <GenericModule
                    user={user}
                    title="Leads"
                    endpoint="leads"
                    columns={[
                        { key: "id", label: "ID" },
                        { key: "name", label: "Name" },
                        { key: "email", label: "Email" },
                        { key: "phone", label: "Phone" },
                        { key: "status", label: "Status" },
                        { key: "source", label: "Source" },
                        { key: "interest_level", label: "Interest" },
                        { key: "assigned_to", label: "Assigned To" },
                        { key: "follow_up_date", label: "Follow Up" },
                        { key: "created_at", label: "Created At" }
                    ]}
                    createFields={[
                        { key: "name", label: "Name", required: true },
                        { key: "email", label: "Email", type: "email", required: true },
                        { key: "phone", label: "Phone" },
                        {
                            key: "status",
                            label: "Status",
                            type: "select",
                            options: ["New", "Contacted", "Qualified", "Won", "Lost"],
                            required: true
                        },
                        {
                            key: "source",
                            label: "Source",
                            type: "select",
                            options: ["Website", "Referral", "Ads", "Other"]
                        },
                        {
                            key: "interest_level",
                            label: "Interest",
                            type: "select",
                            options: ["Low", "Medium", "High"]
                        },
                        { key: "assigned_to", label: "Assigned To (User ID)", type: "number" },
                        { key: "follow_up_date", label: "Follow Up Date", type: "date" },
                        { key: "notes", label: "Notes", type: "textarea" }
                    ]}
                    actions={[
                        { label: "To Client", icon: UserPlus, onClick: convertLead, className: "btn-primary" }
                    ]}
                />
            </div>
        );
    }

    if (activeTab === "proposals") return (
        <GenericModule
            user={user}
            title="Proposals"
            endpoint="proposals"
            columns={[
                { key: "id", label: "ID" },
                { key: "subject", label: "Subject" },
                { key: "total", label: "Total" },
                { key: "status", label: "Status" },
                { key: "date", label: "Date" },
                { key: "open_till", label: "Open Till" },
                { key: "client_id", label: "Client ID" },
                { key: "to_lead", label: "Lead ID" },
                { key: "created_at", label: "Created At" }
            ]}
            createFields={[
                { key: "subject", label: "Subject", required: true },
                { key: "total", label: "Total", type: "number", required: true },
                { key: "date", label: "Date", type: "date", required: true },
                { key: "open_till", label: "Open Till", type: "date", required: true },
                {
                    key: "status",
                    label: "Status",
                    type: "select",
                    options: ["Draft", "Sent", "Accepted", "Rejected"],
                    required: true
                },
                { key: "client_id", label: "Client ID", type: "number" },
                { key: "to_lead", label: "Lead ID", type: "number" },
                { key: "scope_of_work", label: "Scope of Work", type: "textarea" },
                { key: "deliverables", label: "Deliverables", type: "textarea" },
                { key: "timeline", label: "Timeline" },
                { key: "cost_breakdown", label: "Cost Breakdown (JSON)", type: "textarea" },
                { key: "terms_conditions", label: "Terms & Conditions", type: "textarea" }
            ]}
            actions={[
                { label: "Convert", icon: FileCheck, onClick: convertProposal, className: "btn-primary" }
            ]}
        />
    );

    if (activeTab === "projectlogs") return <GenericModule user={user} title="Project Logs" endpoint="project_logs" 
        columns={[
            {key:"id",label:"ID"}, 
            {key:"action",label:"Action", render: (item) => item.action || item.action_type}, 
            {key:"action_description",label:"Description", render: (item) => item.action_description || item.new_value}, 
            {key:"performed_by_user.name",label:"Performed By", render: (item) => item.performed_by_user ? item.performed_by_user.name : (item.performed_by || "System")}, 
            {key:"user_role",label:"Role", render: (item) => item.user_role || (item.performed_by_user ? item.performed_by_user.role : "-")},
            {key:"status_after",label:"Status", render: (item) => item.status_after || "-"},
            {key:"priority_after",label:"Priority", render: (item) => item.priority_after || "-"},
            {key:"is_system_action",label:"System Action", render: (item) => item.is_system_action ? "Yes" : "No"},
            {key:"timestamp",label:"Time", render: (item) => new Date(item.timestamp).toLocaleString()}
        ]} 
        createFields={null} />;

    if (activeTab === "announcements") return <GenericModule user={user} title="Announcements" endpoint="announcements" columns={[{key:"id",label:"ID"}, {key:"title",label:"Title"}, {key:"content",label:"Content"}, {key:"created_at",label:"Date"}]} createFields={[{key:"title",label:"Title"}, {key:"content",label:"Content", type:"textarea"}]} />;
    if (activeTab === "userlogs") return <UserLogs />;
    if (activeTab === "meetings") return <GenericModule user={user} title="Meetings" endpoint="meetings" columns={[{key:"id",label:"ID"}, {key:"subject",label:"Subject"}, {key:"date_time",label:"Date/Time"}]} createFields={[{key:"subject",label:"Subject"}, {key:"description",label:"Description", type:"textarea"}, {key:"date_time",label:"Date/Time", type:"datetime-local"}, {key:"attendees",label:"Attendees (JSON)", type:"textarea"}]} />;
    
    if (activeTab === "reports") {
        return (
          <div className="animate-fade-in">
            <header className="header-flex mb-4">
                <div>
                  <h1 className="section-title">Report Center</h1>
                  <p className="text-muted m-0">Generate comprehensive project reports and user registries.</p>
                </div>
            </header>
    
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem" }}>
                
                {/* Weekly Report Section */}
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

    if (activeTab === "registry") {
        return (
            <div className="animate-fade-in">
                <header className="header-flex mb-4">
                    <div>
                        <h1 className="section-title">Registry</h1>
                        <p className="text-muted m-0">View and manage full lists of members and customers.</p>
                    </div>
                </header>

                <div className="grid-gap-10">
                    {/* Members Card */}
                    <div className="card">
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                                <div style={{ background: "#eff6ff", padding: "0.5rem", borderRadius: "8px", color: "#3b82f6" }}>
                                    <Users size={24} />
                                </div>
                                <div>
                                    <h3 className="section-title m-0">Members</h3>
                                    <p className="text-muted text-sm m-0">Registered team members</p>
                                </div>
                            </div>
                            <button className="btn btn-outline-primary" onClick={downloadMembersPDF} style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.4rem 0.8rem", fontSize: "0.85rem" }}>
                                <Download size={16} />
                                <span>Download PDF</span>
                            </button>
                        </div>
                        <GenericModule 
                            user={user} 
                            title="" 
                            endpoint="users" 
                            columns={[{key:"id",label:"ID"}, {key:"name",label:"Name"}, {key:"email",label:"Email"}, {key:"position",label:"Position"}]}
                            createFields={null}
                            hideActions={true}
                            customFilter={(list) => list.filter(u => u.role === 'member')}
                        />
                    </div>

                    {/* Customers Card */}
                    <div className="card">
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                                <div style={{ background: "#ecfdf5", padding: "0.5rem", borderRadius: "8px", color: "#10b981" }}>
                                    <Users size={24} />
                                </div>
                                <div>
                                    <h3 className="section-title m-0">Customers</h3>
                                    <p className="text-muted text-sm m-0">Registered clients and customers</p>
                                </div>
                            </div>
                            <button className="btn btn-outline-success" onClick={downloadCustomersPDF} style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.4rem 0.8rem", fontSize: "0.85rem" }}>
                                <Download size={16} />
                                <span>Download PDF</span>
                            </button>
                        </div>
                        <GenericModule 
                            user={user} 
                            title="" 
                            endpoint="users" 
                            columns={[
                                {key:"id",label:"ID"}, 
                                {key:"name",label:"Name"}, 
                                {key:"email",label:"Email"}, 
                                {key:"company_name",label:"Company"}, 
                                {key:"projects",label:"Projects", render: (u) => {
                                    const userProjects = allProjects.filter(p => (p.client_id === u.id) || ((p.company_name || "").toLowerCase() === (u.company_name || "").toLowerCase()));
                                    return userProjects.length > 0 ? userProjects.map(p => p.name).join(", ") : "-";
                                }}
                            ]}
                            createFields={null}
                            hideActions={true}
                            customFilter={(list) => list.filter(u => u.role === 'customer' || u.role === 'client')}
                        />
                    </div>
                </div>
            </div>
        );
    }

  };

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-brand">
          <img src="/logo.png" alt="ProManage" className="sidebar-logo-img" />
          <span>ProManage</span>
        </div>

        <nav className="sidebar-nav">
           <div className="sidebar-section-label">MAIN MENU</div>
           <SideBtn label="AI Assistant" icon={<Bot size={20} />} active={false} onClick={() => window.dispatchEvent(new Event('toggle-ai-chat'))} />
           <SideBtn label="Dashboard" icon={<LayoutDashboard size={20} />} active={activeTab==="dashboard"} onClick={()=>setActiveTab("dashboard")} />
           <SideBtn label="Projects" icon={<Folder size={20} />} active={activeTab==="projects"} onClick={()=>setActiveTab("projects")} />
           <SideBtn label="Tasks" icon={<CheckSquare size={20} />} active={activeTab==="tasks"} onClick={()=>setActiveTab("tasks")} />
           <SideBtn label="Members" icon={<Users size={20} />} active={activeTab==="members"} onClick={()=>setActiveTab("members")} />
           
           <div className="sidebar-section-label">MODULES</div>
           <SideBtn label="Tickets" icon={<Ticket size={20} />} active={activeTab==="tickets"} onClick={()=>setActiveTab("tickets")} />
           <SideBtn label="Invoices" icon={<FileText size={20} />} active={activeTab==="invoices"} onClick={()=>setActiveTab("invoices")} />
           <SideBtn label="Estimates" icon={<FileSpreadsheet size={20} />} active={activeTab==="estimates"} onClick={()=>setActiveTab("estimates")} />
           <SideBtn label="Contracts" icon={<FileSignature size={20} />} active={activeTab==="contracts"} onClick={()=>setActiveTab("contracts")} />
           <SideBtn label="Expenses" icon={<DollarSign size={20} />} active={activeTab==="expenses"} onClick={()=>setActiveTab("expenses")} />
           <SideBtn label="Leads" icon={<Target size={20} />} active={activeTab==="leads"} onClick={()=>setActiveTab("leads")} />
           <SideBtn label="Proposals" icon={<FilePen size={20} />} active={activeTab==="proposals"} onClick={()=>setActiveTab("proposals")} />
           <SideBtn label="Meetings" icon={<Calendar size={20} />} active={activeTab==="meetings"} onClick={()=>setActiveTab("meetings")} />
           <SideBtn label="Registry" icon={<Users size={20} />} active={activeTab==="registry"} onClick={()=>setActiveTab("registry")} />
           <SideBtn label="Reports" icon={<BarChart size={20} />} active={activeTab==="reports"} onClick={()=>setActiveTab("reports")} />

           <div className="sidebar-section-label">ADMINISTRATION</div>
           <SideBtn label="Announcements" icon={<Megaphone size={20} />} active={activeTab==="announcements"} onClick={()=>setActiveTab("announcements")} />
           <SideBtn label="User Logs" icon={<Lock size={20} />} active={activeTab==="userlogs"} onClick={()=>setActiveTab("userlogs")} />
           <SideBtn label="Project Logs" icon={<ClipboardList size={20} />} active={activeTab==="projectlogs"} onClick={()=>setActiveTab("projectlogs")} />
        </nav>

        <div className="sidebar-footer">
            <div className="nav-item" onClick={()=>setActiveTab("tasks")}>
                <span style={{ marginRight: "8px", display: "flex", alignItems: "center" }}><Plus size={16} /></span> New Task
            </div>
            <div className="nav-item" onClick={()=>setActiveTab("projects")}>
                <span style={{ marginRight: "8px", display: "flex", alignItems: "center" }}><FolderPlus size={16} /></span> New Project
            </div>
            
            <button onClick={logout} className="btn btn-danger sidebar-footer-btn" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
               <LogOut size={16} /> Logout
            </button>
        </div>
      </div>

      {/* Main */}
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

/* ---------- UI ---------- */

const SideBtn = ({ label, active, onClick, icon }) => (
  <div onClick={onClick} className={`nav-item ${active ? 'active' : ''}`}>
    {icon && <span style={{ marginRight: "8px" }}>{icon}</span>}
    {label}
  </div>
);

const Stat = ({ title, value, color, icon, onClick }) => (
  <div onClick={onClick} className="card stat-card" style={{ cursor: onClick ? "pointer" : "default" }}>
    <div className="stat-icon" style={{ background: color }}>
      {icon}
    </div>
    <div className="stat-info">
      <div className="stat-label">{title}</div>
      <div className="stat-value">{value}</div>
    </div>
  </div>
);

/* ---------- Styles ---------- */

export default AdminDashboard;
