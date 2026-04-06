import React, { useState } from "react";
import { API_URL } from "./config";

const API = API_URL;

function Register({ setPage, setUser }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // eslint-disable-next-line
  const [role, setRole] = useState("customer");
  const [companyName, setCompanyName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const userData = {
      name,
      email,
      password,
      role,
      company_name: role === "customer" ? companyName : null,
      is_active: true
    };

    fetch(`${API}/register/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Registration failed");
        return data;
      })
      .then(() => {
        setLoading(false);
        alert("Registration successful! Please login.");
        setPage("login");
      })
      .catch((err) => {
        setLoading(false);
        setError(err.message);
      });
  };

  return (
    <div className="page">
      {/* Background Elements (Same as Login) */}
      <div className="shape circle1"></div>
      <div className="shape circle2"></div>
      <div className="shape ring"></div>
      <div className="shape dot"></div>
      <div className="shape circle3"></div>
      
      <div className="doodle-container">
         {/* Simple doodles background */}
         <svg className="doodle-svg" style={{ top: "10%", left: "10%", width: "60px", opacity: 0.1 }} viewBox="0 0 24 24"><path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
      </div>

      <div className="login-card">
        <div className="header">
          <img src="/logo.png" alt="ProManage Logo" className="logo" />
          <h1>ProManage</h1>
          <p>Create your account</p>
        </div>

        {error && <div className="error">{error}</div>}

        <form onSubmit={handleRegister}>
          {/* Role is hardcoded to customer */}
          
          <label>Full Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your full name" required />

          <label>Email Address</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" required />

          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a password" required />

          <label>Company Name</label>
          <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Enter your company name" required />

          <button disabled={loading}>{loading ? "Creating Account..." : "Register"}</button>
        </form>

        <div className="footer">
          Already have an account? <span onClick={() => setPage("login")}>Sign In</span>
        </div>
        
        <div style={{ textAlign: "center", marginTop: "10px" }}>
          <button 
            style={{ background: "transparent", color: "#555", border: "1px solid #ccc", padding: "8px 15px", width: "auto", fontSize: "13px" }}
            onClick={() => setPage("home")}
          >
            ← Back to Home
          </button>
        </div>

      </div>
      
      <style>{`
        .page{ min-height:100vh; background:linear-gradient(120deg,#ecfeff,#f0fdfa); display:flex; justify-content:center; align-items:center; position:relative; overflow:hidden; font-family:Segoe UI; }
        .login-card { width: 420px; background: #ffffff; border-radius: 20px; box-shadow: 0 30px 80px rgba(188, 183, 183, 0.2); overflow: hidden; z-index: 5; }
        .header { background: linear-gradient(90deg, #48D1BD 0%, #C5DA90 100%); text-align: center; padding: 2rem; color: #064e3b; }
        .logo { width: 60px; background: #ffffff; padding: 6px; border-radius: 12px; margin-bottom: 10px; }
        form { padding: 2rem; }
        label { display: block; font-weight: 600; color: #065f46; font-size: 14px; margin-bottom: 4px; }
        input, select { width: 100%; padding: 10px; margin: 6px 0 16px; border-radius: 10px; border: 1px solid #a7dcd1; outline: none; font-size: 14px; }
        input:focus, select:focus { border-color: #48D1BD; }
        button { width: 100%; padding: 12px; background: linear-gradient(90deg, #48D1BD 0%, #C5DA90 100%); border: none; border-radius: 12px; color: #064e3b; font-weight: 600; font-size: 15px; cursor: pointer; transition: all 0.2s ease; }
        button:hover { transform: translateY(-2px); box-shadow: 0 12px 30px rgba(72, 209, 189, 0.45); }
        .footer { text-align: center; padding-bottom: 20px; font-size: 14px; color: #555; }
        .footer span { color: #48D1BD; font-weight: 600; cursor: pointer; }
        .error { background: #fee2e2; color: #991b1b; padding: 10px; margin: 10px 20px; border-radius: 10px; text-align: center; font-size: 14px; }
        .shape { position:absolute; animation:float 6s infinite; border-radius:50%; }
        .circle1{ width:40px; height:40px; background:#99f6e4; top:25%; left:30%; }
        .circle2{ width:25px; height:25px; background:#a5b4fc; bottom:25%; right:35%; animation-delay:2s; }
        .ring{ width:70px; height:70px; border:4px solid #5eead4; top:10%; right:20%; animation-delay:3s; }
        .dot{ width:12px; height:12px; background:#38bdf8; bottom:1%; left:35%; animation-delay:4s; }
        .circle3{ width:50px; height:50px; background:#a7f3d0; top:35%; left:22%; }
        @keyframes float{ 0%{transform:translateY(0);} 50%{transform:translateY(-18px);} 100%{transform:translateY(0);} }
      `}</style>
    </div>
  );
}

export default Register;
