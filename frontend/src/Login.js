import React, { useState, useEffect } from "react";
import { API_URL } from "./config";

const API = API_URL;

function Login({ setUser, setPage }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("admin");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isCustomerLogin, setIsCustomerLogin] = useState(false);

  useEffect(() => {
    if (isCustomerLogin) {
      setRole("customer");
    } else {
      setRole("admin");
    }
  }, [isCustomerLogin]);

  const handleLogin = (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const finalRole = isCustomerLogin ? "customer" : role;

    fetch(`${API}/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, role: finalRole }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          console.error("Login response error:", data);
          let errorMsg = "Login failed";
          if (data && data.detail) {
            if (typeof data.detail === "string") {
              errorMsg = data.detail;
            } else if (Array.isArray(data.detail)) {
              errorMsg = data.detail.map((err) => `${err.loc.join(".")}: ${err.msg}`).join(", ");
            } else if (typeof data.detail === "object") {
              errorMsg = JSON.stringify(data.detail);
            }
          }
          throw new Error(errorMsg);
        }
        return data;
      })
      .then((data) => {
        setLoading(false);
        setUser(data);
      })
      .catch((err) => {
        setLoading(false);
        console.error("Login fetch error:", err);
        setError(err.message || "An unexpected error occurred");
      });
  };

  return (
    <div className="page">
      {/* Floating task images removed as per request */}

      {/* Creative shapes */}
      <div className="shape circle1"></div>
      <div className="shape circle2"></div>
      <div className="shape ring"></div>
      <div className="shape dot"></div>
      <div className="shape circle3"></div>
      <div className="shape ring2"></div>
      <div className="shape dot2"></div>
      <div className="shape circle-small"></div>
      <div className="shape ring-big"></div>
      <div className="shape dot-small"></div>
      <div className="shape circle-small1"></div>
      <div className="shape ring-big1"></div>
      <div className="shape dot-small1"></div>
      <div className="shape circle-small2"></div>
      <div className="shape ring-big2"></div>
      <div className="shape dot-small2"></div>
      <div className="shape circle-small3"></div>
      <div className="shape ring-big3"></div>
      <div className="shape dot-small3"></div>

      {/* Light Background Doodles */}
      <div className="doodle-container">
          {/* Clipboard */}
          <svg className="doodle-svg" style={{ top: "10%", left: "20%", animationDelay: "0s", width: "80px", height: "80px", transform: "rotate(-10deg)" }} viewBox="0 0 24 24">
            <path fill="rgba(15, 118, 110, 0.08)" d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
          </svg>

          {/* Pencil */}
          <svg className="doodle-svg" style={{ bottom: "15%", right: "25%", animationDelay: "2s", width: "60px", height: "60px", transform: "rotate(15deg)" }} viewBox="0 0 24 24">
              <path fill="rgba(15, 118, 110, 0.08)" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
          </svg>

          {/* Task List */}
          <svg className="doodle-svg" style={{ top: "40%", left: "5%", animationDelay: "1s", width: "70px", height: "70px", transform: "rotate(5deg)" }} viewBox="0 0 24 24">
            <path fill="rgba(15, 118, 110, 0.08)" d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
          </svg>
          
          {/* Coffee Cup */}
          <svg className="doodle-svg" style={{ bottom: "30%", left: "15%", animationDelay: "3s", width: "50px", height: "50px", transform: "rotate(-5deg)" }} viewBox="0 0 24 24">
             <path fill="rgba(15, 118, 110, 0.08)" d="M4 19h16v2H4zM20 3H4v10c0 2.21 1.79 4 4 4h6c2.21 0 4-1.79 4-4v-3h2c1.11 0 2-.89 2-2V5c0-1.11-.89-2-2-2zm-4 10H6V5h10v8zm4-5h-2V5h2v3z"/>
          </svg>

          {/* Pie Chart */}
           <svg className="doodle-svg" style={{ top: "15%", right: "10%", animationDelay: "1.5s", width: "65px", height: "65px", transform: "rotate(10deg)" }} viewBox="0 0 24 24">
             <path fill="rgba(15, 118, 110, 0.08)" d="M11 2v20c-5.07-.5-9-4.79-9-10s3.93-9.5 9-10zm2.03 0v8.99H22c-.47-4.74-4.24-8.52-8.97-8.99zm0 11.01V22c4.74-.47 8.5-4.25 8.97-8.99h-8.97z"/>
           </svg>
      </div>

      {/* LOGIN CARD */}
      <div className="login-card">

        <div className="header">
          <img src="/logo.png" alt="ProManage Logo" className="logo" />
          <h1>ProManage</h1>
          <p>{isCustomerLogin ? "Customer Portal" : "Staff Portal"}</p>
        </div>

        {error && <div className="error">{error}</div>}

        <form onSubmit={handleLogin}>
          {!isCustomerLogin && (
            <>
              <label>Select Role</label>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="member">Member</option>
              </select>
            </>
          )}

          <label>Email Address</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" required />

          <label>Password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />

          <button disabled={loading}>{loading ? "Signing In..." : "Sign In"}</button>
        </form>

        <div className="footer">
          {isCustomerLogin ? (
             <span>
               Don't have an account? <span 
                 onClick={() => setPage && setPage("register")}
                 style={{cursor: "pointer", textDecoration: "underline"}}
                 role="button"
                 tabIndex="0"
                 onKeyPress={(e) => { if(e.key === 'Enter') setPage && setPage("register") }}
               >Sign Up</span>
             </span>
          ) : (
             <span 
                onClick={() => setIsCustomerLogin(true)}
                style={{cursor: "pointer", textDecoration: "underline", color: "#48D1BD"}}
             >
                Login as Customer
             </span>
          )}
        </div>
        
        {isCustomerLogin && (
            <div className="text-center" style={{marginBottom: "15px"}}>
                <span 
                    onClick={() => setIsCustomerLogin(false)}
                    style={{cursor: "pointer", textDecoration: "underline", color: "#888", fontSize: "13px"}}
                >
                    Login as Staff
                </span>
            </div>
        )}

        <div style={{ textAlign: "center", marginTop: "10px" }}>
          <button 
            style={{ 
              background: "transparent", 
              color: "#555", 
              border: "1px solid #ccc", 
              padding: "8px 15px", 
              width: "auto", 
              fontSize: "13px" 
            }}
            onClick={() => window.location.href = "/"}
          >
            ← Back to Home
          </button>
        </div>

      </div>

<style>{`

.page{
  min-height:100vh;
  background:linear-gradient(120deg,#ecfeff,#f0fdfa);
  display:flex;
  justify-content:center;
  align-items:center;
  position:relative;
  overflow:hidden;
  font-family:Segoe UI;
}

/* Floating cards */
.card-float{
  position:absolute;
  width:220px;
  height:140px;
  background:white;
  border-radius:18px;
  box-shadow:0 25px 60px rgba(0,0,0,0.12);
  animation:float 8s ease-in-out infinite;
  overflow:hidden;
}

.card-float img{
  width:100%;
  height:100%;
  object-fit:cover;
}

.left.top{ top:15%; left:6%; }
.left.bottom{ bottom:20%; left:10%; animation-delay:2s;}
.right.top{ top:18%; right:8%; animation-delay:3s;}
.right.bottom{ bottom:15%; right:12%; animation-delay:4s;}

/* Creative shapes */
.shape{
  position:absolute;
  animation:float 6s infinite;
}

.circle1{
  width:40px;
  height:40px;
  background:#99f6e4;
  border-radius:50%;
  top:25%;
  left:30%;
}

.circle2{
  width:25px;
  height:25px;
  background:#a5b4fc;
  border-radius:50%;
  bottom:25%;
  right:35%;
  animation-delay:2s;
}

.ring{
  width:70px;
  height:70px;
  border:4px solid #5eead4;
  border-radius:50%;
  top:10%;
  right:20%;
  animation-delay:3s;
}

.dot{
  width:12px;
  height:12px;
  background:#38bdf8;
  border-radius:50%;
  bottom:1%;
  left:35%;
  animation-delay:4s;
}
.circle3{
  width:50px;
  height:50px;
  background:#a7f3d0;
  border-radius:50%;
  position:absolute;
  top:35%;
  left:22%;
  animation:float 7s ease-in-out infinite;
}

.ring2{
  width:90px;
  height:90px;
  border:4px solid #93c5fd;
  border-radius:50%;
  position:absolute;
  top:18%;
  left:30%;
  animation:float 9s ease-in-out infinite;
}

.dot2{
  width:14px;
  height:14px;
  background:#60a5fa;
  border-radius:50%;
  position:absolute;
  bottom:25%;
  left:28%;
  animation:float 6s ease-in-out infinite;
}
  .shape{
  position:absolute;
  animation:float 7s ease-in-out infinite;
}

/* Filled circle */
.circle-small{
  width:40px;
  height:40px;
  background:#a7f3d0;
  border-radius:50%;
  top:20%;
  left:2%;
  opacity:0.7;
}

/* Ring */
.ring-big{
  width:80px;
  height:80px;
  border:4px solid #93c5fd;
  border-radius:50%;
  top:1%;
  left:3%;
  opacity:0.6;
}

/* Dot */
.dot-small{
  width:12px;
  height:12px;
  background:#38bdf8;
  border-radius:50%;
  bottom:20%;
  left:1%;
  opacity:0.8;
}
  /* Filled circle1 */
.circle-small1{
  width:40px;
  height:40px;
  background:#a7f3d0;
  border-radius:50%;
  top:21%;
  bottom:15%;
  opacity:0.7;
}

/* Ring1 */
.ring-big1{
  width:80px;
  height:80px;
  border:4px solid #93c5fd;
  border-radius:50%;
  bottom:40%;
  left:13%;
  opacity:0.6;
}

/* Dot1 */
.dot-small1{
  width:12px;
  height:12px;
  background:#38bdf8;
  border-radius:50%;
  bottom:50%;
  left:9%;
  opacity:0.8;
}
.mini-img{
  position:absolute;
  width:90px;
  border-radius:12px;
  bottom:3%;
  left:2%;
  box-shadow:0 10px 25px rgba(0,0,0,0.15);
  animation:float 8s ease-in-out infinite;
}
   /* Filled circle2 */
.circle-small2{
  width:40px;
  height:40px;
  background:#a7f3d0;
  border-radius:50%;
  top:2%;
  bottom:1%;
  right:15%;
  opacity:0.7;
}

/* Ring2 */
.ring-big2{
  width:80px;
  height:80px;
  border:4px solid #93c5fd;
  border-radius:50%;
  bottom:50%;
  right:1%;
  opacity:0.6;
}

/* Dot2 */
.dot-small2{
  width:12px;
  height:12px;
  background:#38bdf8;
  border-radius:50%;
  top:4%;
  right:6%;
  opacity:0.8;
}
  opacity:0.8;
}

  .mini-img1{
  position:absolute;
  width:90px;
  border-radius:12px;
  bottom:4%;
  left:12%;
  box-shadow:0 10px 25px rgba(0,0,0,0.15);
  animation:float 8s ease-in-out infinite;
}
  .mini-img1{
  position:absolute;
  width:90px;
  border-radius:12px;
  top:4%;
  left:20%;
  box-shadow:0 10px 25px rgba(0,0,0,0.15);
  animation:float 8s ease-in-out infinite;
}
  .mini-img2{
  position:absolute;
  width:90px;
  border-radius:12px;
  bottom:4%;
  right:1%;
  box-shadow:0 10px 25px rgba(0,0,0,0.15);
  animation:float 8s ease-in-out infinite;
}

/* Check */
.check-card{
  position:absolute;
  top:32%;
  right:4%;
  width:65px;
  height:65px;
  background:white;
  border-radius:16px;
  display:flex;
  justify-content:center;
  align-items:center;
  color:#14b8a6;
  font-size:30px;
  box-shadow:0 10px 25px rgba(0,0,0,0.15);
  animation:float 5s infinite;
}

/* Progress circle with image */
.progress-circle{
  position:absolute;
  right:20%;
  top:38%;
  width:160px;
  height:160px;
  border-radius:50%;
  background:white;
  overflow:hidden;
  box-shadow:0 20px 50px rgba(0,0,0,0.15);
  animation:pulse 4s infinite;
}

.progress-bg{
  position:absolute;
  width:100%;
  height:100%;
  background:url("/progress-bg.png");
  background-size:cover;
  background-position:center;
  opacity:0.5;
}

.progress-text{
  position:relative;
  z-index:2;
  width:100%;
  height:100%;
  display:flex;
  flex-direction:column;
  justify-content:center;
  align-items:center;
}

.progress-text h2{
  margin:0;
  color:#14b8a6;
}

.progress-text p{
  margin:0;
  font-size:13px;
  color:#555;
}

/* ===== Login Card ===== */
.login-card {
  width: 420px;
  background: #ffffff;
  border-radius: 20px;
  box-shadow: 0 30px 80px rgba(188, 183, 183, 0.2);
  overflow: hidden;
  z-index: 5;
}

/* ===== Header ===== */
.header {
  background: linear-gradient(90deg, #48D1BD 0%, #C5DA90 100%);
  text-align: center;
  padding: 2rem;
  color: #064e3b;
}

/* ===== Logo ===== */
.logo {
  width: 60px;
  background: #ffffff;
  padding: 6px;
  border-radius: 12px;
  margin-bottom: 10px;
}

/* ===== Form ===== */
form {
  padding: 2rem;
}

/* ===== Labels ===== */
label {
  display: block;
  font-weight: 600;
  color: #065f46;
  font-size: 14px;
  margin-bottom: 4px;
}

/* ===== Inputs & Select ===== */
input,
select {
  width: 100%;
  padding: 10px;
  margin: 6px 0 16px;
  border-radius: 10px;
  border: 1px solid #a7dcd1;
  outline: none;
  font-size: 14px;
}

input:focus,
select:focus {
  border-color: #48D1BD;
}

/* ===== Button ===== */
button {
  width: 100%;
  padding: 12px;
  background: linear-gradient(90deg, #48D1BD 0%, #C5DA90 100%);
  border: none;
  border-radius: 12px;
  color: #064e3b;
  font-weight: 600;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.2s ease;
}

button:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 30px rgba(72, 209, 189, 0.45);
}

/* ===== Footer ===== */
.footer {
  text-align: center;
  padding-bottom: 20px;
  font-size: 14px;
  color: #555;
}

.footer span {
  color: #48D1BD;
  font-weight: 600;
  cursor: pointer;
}

/* ===== Error Message ===== */
.error {
  background: #fee2e2;
  color: #991b1b;
  padding: 10px;
  margin: 10px 20px;
  border-radius: 10px;
  text-align: center;
  font-size: 14px;
}
@keyframes float{
  0%{transform:translateY(0);}
  50%{transform:translateY(-18px);}
  100%{transform:translateY(0);}
}

@keyframes pulse{
  0%{transform:scale(1);}
  50%{transform:scale(1.05);}
  100%{transform:scale(1);}
}

/* --- Doodles CSS --- */
.doodle-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

.doodle-svg {
  position: absolute;
  animation: floatMargin 6s ease-in-out infinite;
  opacity: 0.6; /* Slightly visible but light */
}

@keyframes floatMargin {
  0% { margin-top: 0px; }
  50% { margin-top: -20px; }
  100% { margin-top: 0px; }
}

`}</style>

    </div>
  );
}

export default Login;
