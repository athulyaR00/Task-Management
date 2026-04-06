import React, { useState, useEffect, useCallback, useRef } from "react";
import { API_URL } from "./config";

function NotificationBell({ user }) {
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const unreadCount = notifications.filter(n => !n.is_read).length;
  const prevUnreadCount = useRef(0);

  // Play sound when unread count increases
  useEffect(() => {
    if (unreadCount > prevUnreadCount.current) {
      // Use a pleasant notification sound
      const audio = new Audio("https://assets.mixkit.co/sfx/preview/mixkit-software-interface-start-2574.mp3");
      audio.play().catch(e => console.warn("Audio play failed:", e));
    }
    prevUnreadCount.current = unreadCount;
  }, [unreadCount]);

  const fetchNotifications = useCallback(() => {
    if (!user) return;
    fetch(`${API_URL}/notifications/${user.id}`)
      .then(r => r.json())
      .then(setNotifications)
      .catch(console.error);
  }, [user]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const markAsRead = (id) => {
    fetch(`${API_URL}/notifications/${id}/read`, { method: "PUT" })
      .then(() => {
        setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
      });
  };

  return (
    <div style={{ position: "relative" }}>
      <div 
        onClick={() => setShowDropdown(!showDropdown)}
        style={{ cursor: "pointer", position: "relative", marginRight: "20px" }}
      >
        <span style={{ fontSize: "24px" }}>🔔</span>
        {unreadCount > 0 && (
          <div style={{
            position: "absolute",
            top: "-5px",
            right: "-5px",
            background: "red",
            color: "white",
            borderRadius: "50%",
            width: "20px",
            height: "20px",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            fontSize: "12px",
            fontWeight: "bold"
          }}>
            {unreadCount}
          </div>
        )}
      </div>

      {showDropdown && (
        <div style={{
          position: "absolute",
          top: "40px",
          right: "0",
          width: "300px",
          background: "white",
          borderRadius: "12px",
          boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
          zIndex: 1000,
          maxHeight: "400px",
          overflowY: "auto",
          border: "1px solid #e5e7eb"
        }}>
          <div style={{ padding: "10px", borderBottom: "1px solid #e5e7eb", fontWeight: "bold", background: "#f9fafb" }}>
            Notifications
          </div>
          {notifications.length === 0 ? (
            <div style={{ padding: "20px", textAlign: "center", color: "#6b7280" }}>No notifications</div>
          ) : (
            notifications.map(n => (
              <div 
                key={n.id} 
                onClick={() => !n.is_read && markAsRead(n.id)}
                style={{
                  padding: "12px",
                  borderBottom: "1px solid #f3f4f6",
                  background: n.is_read ? "white" : "#ecfeff",
                  cursor: "pointer",
                  transition: "background 0.2s"
                }}
              >
                <p style={{ margin: 0, fontSize: "14px", color: "#374151" }}>{n.message}</p>
                <small style={{ color: "#9ca3af", fontSize: "11px" }}>{new Date(n.created_at).toLocaleString()}</small>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
