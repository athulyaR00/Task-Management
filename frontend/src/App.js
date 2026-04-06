import React, { useState } from "react";
import Login from "./Login";
import Register from "./Register";
import Home from "./Home";
import About from "./About";
import AdminDashboard from "./AdminDashboard";
import ManagerDashboard from "./ManagerDashboard";
import MemberDashboard from "./MemberDashboard";
import CustomerDashboard from "./CustomerDashboard";

import { API_URL } from "./config";

const API = API_URL;

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    this.setState({ error, info });
    // Optional: log to monitoring here
  }
  handleReload = () => {
    this.setState({ hasError: false, error: null, info: null });
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "2rem", textAlign: "center" }}>
          <h2>Something went wrong</h2>
          <p style={{ color: "#6b7280" }}>{String(this.state.error || "")}</p>
          <button className="btn btn-primary" onClick={this.handleReload}>Reload</button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const [page, setPage] = useState("home");
  const [user, setUser] = useState(null);

  const logout = () => {
    if (user) {
      fetch(`${API}/logout/${user.id}`, { method: "POST" }).then(() => {
        setUser(null);
        setPage("home");
      });
    } else {
      setPage("home");
    }
  };

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    if (userData.role === "admin") setPage("admin");
    else if (userData.role === "manager") setPage("manager");
    else if (userData.role === "customer") setPage("customer");
    else setPage("member");
  };

  return (
    <ErrorBoundary>
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>

        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          {page === "home" && <Home user={user} setPage={setPage} />}
          {page === "about" && <About />}
          {page === "login" && <Login setUser={handleLoginSuccess} setPage={setPage} />}
          {page === "register" && <Register setPage={setPage} setUser={handleLoginSuccess} />}
          
          {page === "admin" && user?.role === "admin" && <AdminDashboard user={user} logout={logout} />}
          {page === "manager" && user?.role === "manager" && <ManagerDashboard user={user} logout={logout} />}
          {page === "member" && (user?.role === "member" || user?.role === "manager") && <MemberDashboard user={user} logout={logout} />}
          {page === "customer" && user?.role === "customer" && <CustomerDashboard user={user} logout={logout} />}
          
          {(page === "admin" || page === "manager" || page === "member" || page === "customer") && !user && (
             <div style={{ textAlign: "center", marginTop: "100px" }}>
               <h2>Access Denied</h2>
               <p>Please login to view this page.</p>
               <button className="btn btn-primary" onClick={() => setPage("login")}>Go to Login</button>
             </div>
          )}
        </div>

        {/* AI Assistant */}
       

        <footer style={{ background: "white", padding: "2rem", borderTop: "1px solid #e5e7eb", textAlign: "center", color: "var(--text-muted)" }}>
          <p>&copy; {new Date().getFullYear()} ProManage. All rights reserved.</p>
        </footer>
      </div>
    </ErrorBoundary>
  );
}

export default App;
