import React from "react";
import RealisticRobot from "./components/RealisticRobot";

function Home(props) {
  
  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div style={{ minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}>

      {/* --- Hero Section --- */}
      <div className="bg-gradient-light" style={{ 
        paddingBottom: "6rem",
        clipPath: "polygon(0 0, 100% 0, 100% 90%, 0 100%)",
        position: "relative",
        overflow: "hidden"
      }}>
       
        {/* --- Background Elements from Login Page --- */}
        
        {/* Floating task images */}
        <div className="card-float left top"><img src="/task1.png" alt="Dashboard UI" /></div>
        <div className="card-float left bottom"><img src="/task2.png" alt="Task board UI" /></div>
        <div className="card-float right bottom"><img src="/task4.png" alt="Team task UI" /></div>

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
        
        {/* Extra Login Page Elements */}
        <div className="check-card" style={{ top: "20%", right: "15%" }}>✔</div>
        <div className="progress-circle" style={{ top: "50%", right: "8%" }}>
          <div className="progress-bg"></div>
          <div className="progress-text">
            <h2>85%</h2>
            <p>Complete</p>
          </div>
        </div>

        {/* Navbar */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "1.2rem 3rem",
          maxWidth: "1200px",
          margin: "0 auto",
          position: "relative",
          zIndex: 10
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <img src="/logo.png" alt="ProManage" style={{ width: "32px", height: "32px" }} />
            <h2 style={{ margin: 0, fontWeight: "800", fontSize: "1.5rem", color: "#1e293b" }}>ProManage</h2>
          </div>

          <div style={{ display: "flex", gap: "2.5rem", alignItems: "center", fontWeight: "500", color: "#334155" }}>
            <span onClick={() => scrollToSection('home')} style={{ cursor: "pointer", opacity: 0.9 }}>Home</span>
            <span onClick={() => scrollToSection('projects')} style={{ cursor: "pointer", opacity: 0.9 }}>Projects</span>
            <span onClick={() => scrollToSection('tasks')} style={{ cursor: "pointer", opacity: 0.9 }}>Tasks</span>
            
            <button
                style={{
                  background: "transparent",
                  color: "#0f766e",
                  border: "none",
                  fontWeight: "600",
                  cursor: "pointer",
                  marginRight: "1rem"
                }}
                onClick={() => props.setPage && props.setPage("register")}
              >
                Customer
              </button>
              <button
                style={{
                  background: "rgba(15, 118, 110, 0.1)",
                  border: "1px solid rgba(15, 118, 110, 0.2)",
                  padding: "0.5rem 1.2rem",
                borderRadius: "999px",
                color: "#0f766e",
                fontWeight: "600",
                cursor: "pointer",
                backdropFilter: "blur(10px)",
                transition: "all 0.2s"
              }}
              onClick={() => props.setPage && props.setPage("login")}
              onMouseOver={(e) => {
                e.target.style.background = "#0f766e";
                e.target.style.color = "white";
              }}
              onMouseOut={(e) => {
                e.target.style.background = "rgba(15, 118, 110, 0.1)";
                e.target.style.color = "#0f766e";
              }}
            >
              Get Started
            </button>
          </div>
        </div>

        {/* Hero Content */}
        <div id="home" className="animate-fade-in-up" style={{ 
          textAlign: "center", 
          padding: "5rem 2rem", 
          maxWidth: "900px", 
          margin: "0 auto",
          position: "relative",
          zIndex: 10
        }}>
          
          <h1 style={{ 
            fontSize: "4.5rem", 
            fontWeight: "900", 
            margin: "0.5rem 0 1.5rem", 
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
            color: "#0f172a"
          }}>
            Manage Work.<br />
            <span style={{ color: "#0d9488" }}>Build Future.</span>
          </h1>

          <p className="animate-delay-100 animate-fade-in-up" style={{ 
            fontSize: "1.3rem", 
            opacity: 0.9, 
            maxWidth: "600px", 
            margin: "0 auto 2rem",
            lineHeight: 1.6,
            color: "#475569"
          }}>
            Streamline your projects, collaborate with your team, and hit your deadlines with ProManage.
          </p>

           <button 
            className="animate-delay-200 animate-fade-in-up"
            onClick={() => props.setPage && props.setPage("login")}
            style={{
              background: "#0f766e",
              color: "white",
              border: "none",
              padding: "1rem 2.5rem",
              borderRadius: "999px",
              fontWeight: "700",
              fontSize: "1.1rem",
              cursor: "pointer",
              boxShadow: "0 10px 25px -5px rgba(15, 118, 110, 0.4)",
              transition: "transform 0.2s",
              marginRight: "1rem"
            }}
            onMouseOver={(e) => e.target.style.transform = "translateY(-2px)"}
            onMouseOut={(e) => e.target.style.transform = "translateY(0)"}
          >
            Get Started for Free
          </button>
          
        </div>
      </div>
      {/* --- Projects Section --- */}
      <div id="projects" style={{ padding: "6rem 2rem", background: "#fff" }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
          <div className="text-center mb-4">
            <span style={{ color: "#0f766e", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", fontSize: "0.9rem" }}>Projects</span>
            <h2 style={{ fontSize: "2.5rem", fontWeight: "800", marginTop: "0.5rem", color: "#1e293b" }}>
              Organize projects with ease
            </h2>
            <p style={{ color: "#64748b", fontSize: "1.1rem", maxWidth: "600px", margin: "0 auto" }}>
              Keep all your project details in one place. Track progress, manage resources, and stay on schedule.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "2rem", marginTop: "4rem" }}>
            <FeatureCard 
              icon="📁" 
              title="Centralized Workspace" 
              desc="Access all your project files, discussions, and tasks in a single, organized dashboard." 
            />
            <FeatureCard 
              icon="📊" 
              title="Real-time Progress" 
              desc="Visualize project status with interactive charts and timelines to identify bottlenecks instantly." 
            />
            <FeatureCard 
              icon="👥" 
              title="Team Collaboration" 
              desc="Assign roles, mention team members, and collaborate in real-time without the chaos." 
            />
          </div>
        </div>
      </div>

      {/* --- Tasks Section --- */}
      <div id="tasks" style={{ padding: "6rem 2rem", background: "#f8fafc" }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "4rem", flexDirection: "row-reverse" }}>
            
            <div style={{ flex: 1 }}>
              <span style={{ color: "#0f766e", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", fontSize: "0.9rem" }}>Tasks</span>
              <h2 style={{ fontSize: "2.5rem", fontWeight: "800", marginTop: "0.5rem", color: "#1e293b" }}>
                Master your daily tasks
              </h2>
              <p style={{ color: "#64748b", fontSize: "1.1rem", marginBottom: "2rem" }}>
                Break down complex projects into manageable tasks. Set priorities, deadlines, and dependencies to ensure nothing falls through the cracks.
              </p>
              
              <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "1rem" }}>
                <CheckItem text="Smart prioritization with drag-and-drop" />
                <CheckItem text="Automated reminders and notifications" />
                <CheckItem text="Subtasks and checklists for granular control" />
                <CheckItem text="Time tracking and estimation" />
              </ul>
            </div>

            <div style={{ flex: 1, position: "relative" }}>
              {/* Abstract Visual Representation of Tasks */}
              <div className="animate-float" style={{ 
                background: "white", 
                padding: "2rem", 
                borderRadius: "20px", 
                boxShadow: "0 20px 40px -10px rgba(0,0,0,0.1)",
                border: "1px solid #e2e8f0"
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                  <div style={{ fontWeight: "700", color: "#1e293b" }}>My Tasks</div>
                  <div style={{ fontSize: "0.9rem", color: "#64748b" }}>Today</div>
                </div>
                
                <TaskMock title="Design System Update" tag="High" color="#fee2e2" text="#991b1b" />
                <TaskMock title="Client Meeting Preparation" tag="Medium" color="#fef3c7" text="#92400e" />
                <TaskMock title="Bug Fixes: Login Flow" tag="Low" color="#d1fae5" text="#065f46" />
                
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* --- Footer --- */}
      <div style={{ background: "#0f172a", color: "white", padding: "4rem 2rem", textAlign: "center" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", marginBottom: "1rem" }}>
           <img src="/logo.png" alt="ProManage" style={{ width: "24px", height: "24px", opacity: 0.8 }} />
           <h3 style={{ margin: 0 }}>ProManage</h3>
        </div>
        <p style={{ color: "#94a3b8" }}>&copy; {new Date().getFullYear()} ProManage Inc. All rights reserved.</p>
      </div>

      <RealisticRobot user={props.user} />
    </div>
  );
}

/* --- Components --- */

const FeatureCard = ({ icon, title, desc }) => (
  <div className="card" style={{ padding: "2rem", textAlign: "left", border: "none", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}>
    <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>{icon}</div>
    <h3 style={{ fontSize: "1.25rem", fontWeight: "700", marginBottom: "0.5rem", color: "#1e293b" }}>{title}</h3>
    <p style={{ color: "#64748b", lineHeight: 1.6 }}>{desc}</p>
  </div>
);

const CheckItem = ({ text }) => (
  <li style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "1.05rem", color: "#334155" }}>
    <span style={{ color: "#10b981", fontSize: "1.2rem" }}>✓</span> {text}
  </li>
);

const TaskMock = ({ title, tag, color, text }) => (
  <div style={{ 
    display: "flex", 
    alignItems: "center", 
    justifyContent: "space-between", 
    padding: "1rem", 
    background: "#f8fafc", 
    borderRadius: "12px", 
    marginBottom: "0.75rem" 
  }}>
    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
      <div style={{ width: 18, height: 18, borderRadius: "50%", border: "2px solid #cbd5e1" }} />
      <span style={{ fontWeight: "500", color: "#334155" }}>{title}</span>
    </div>
    <span style={{ 
      background: color, 
      color: text, 
      padding: "0.2rem 0.6rem", 
      borderRadius: "99px", 
      fontSize: "0.75rem", 
      fontWeight: "600" 
    }}>{tag}</span>
  </div>
);

export default Home;
