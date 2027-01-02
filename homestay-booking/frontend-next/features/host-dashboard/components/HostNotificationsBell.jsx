"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, CalendarCheck, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { getHostNotificationsAction } from "../actions/host-dashboard.actions.js";

function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("vi-VN");
}

export default function HostNotificationsBell() {
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const rootRef = useRef(null);

  async function loadNotifications() {
    const result = await getHostNotificationsAction();
    if (result.error) {
      setError(result.error);
    } else {
      setNotifications(result.notifications);
      setError("");
    }
    setLoading(false);
  }

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function closeOutside(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, []);

  return (
    <div className="notification-wrap" ref={rootRef}>
      <button
        type="button"
        className="nav-icon-btn notification-button"
        aria-label={`Thông báo chủ nhà${notifications.length ? `, ${notifications.length} mục mới` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={18} />
        {notifications.length > 0 && <span className="notification-count">{notifications.length}</span>}
      </button>
      {open && <section className="notification-menu" aria-label="Thông báo chủ nhà">
        <header className="notification-header">
          <strong>Thông báo</strong>
          <span>{notifications.length} cần xử lý</span>
        </header>
        {error ? <div className="notification-empty notification-error">{error}<button className="btn btn-outline btn-sm" onClick={loadNotifications}>Thử lại</button></div>
          : loading ? <div className="notification-empty">Đang tải thông báo...</div>
            : notifications.length === 0 ? <div className="notification-empty">Bạn không có thông báo mới.</div>
              : <div className="notification-list">{notifications.map((item) => <button
                type="button"
                className="notification-item"
                key={item.id}
                onClick={() => {
                  setOpen(false);
                  router.push("/quan-ly?tab=bookings");
                }}
              >
                <span className="notification-item-icon">{item.icon === "checkout" ? <LogOut size={16} /> : <CalendarCheck size={16} />}</span>
                <span className="notification-item-copy">
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                  <small>{formatDate(item.date)}</small>
                </span>
              </button>)}</div>}
        <button type="button" className="notification-footer" onClick={() => { setOpen(false); router.push("/quan-ly?tab=bookings"); }}>
          Mở đơn đặt phòng
        </button>
      </section>}
    </div>
  );
}
