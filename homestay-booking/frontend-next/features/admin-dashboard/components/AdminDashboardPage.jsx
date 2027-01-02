"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3, Building2, Eye, EyeOff, Lock, RefreshCw, Search, Trash2, Unlock, Users } from "lucide-react";
import {
  deleteAdminReviewAction,
  getAdminDashboardAction,
  setReviewVisibilityAction,
  setRoomApprovalAction,
  toggleAdminUserAction,
} from "../actions/admin-dashboard.actions.js";

const TABS = [["overview", "Tổng quan"], ["users", "Người dùng"], ["rooms", "Duyệt homestay"], ["reviews", "Đánh giá"]];

function formatMoney(value) {
  return `${Number(value || 0).toLocaleString("vi-VN")} ₫`;
}

function bool(value) {
  return value === true || value === 1 || value === "1";
}

function ErrorNotice({ message, onRetry }) {
  return <div className="alert alert-danger" role="alert">{message} <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>Thử lại</button></div>;
}

export default function AdminDashboardPage({ initialData, initialError }) {
  const [data, setData] = useState(initialData);
  const [error, setError] = useState(initialError);
  const [tab, setTab] = useState("overview");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState("");

  async function refresh(showError = true) {
    const result = await getAdminDashboardAction();
    if (result.error) {
      if (showError) setError(result.error);
      return false;
    }
    setData(result.data);
    setError("");
    return true;
  }

  useEffect(() => {
    if (!data && !initialError) refresh();
    const timer = setInterval(() => refresh(false), 30000);
    return () => clearInterval(timer);
  }, []);

  const users = data?.users || [];
  const rooms = data?.rooms || [];
  const reviews = data?.reviews || [];
  const filteredUsers = useMemo(() => users.filter((item) => `${item.name} ${item.email} ${item.role}`.toLowerCase().includes(query.toLowerCase())), [users, query]);
  const filteredRooms = useMemo(() => rooms.filter((item) => `${item.title} ${item.location} ${item.host_name}`.toLowerCase().includes(query.toLowerCase())), [rooms, query]);
  const filteredReviews = useMemo(() => reviews.filter((item) => `${item.comment || ""} ${item.guest_name} ${item.room_title}`.toLowerCase().includes(query.toLowerCase())), [reviews, query]);

  async function mutate(id, action, ...args) {
    setBusy(String(id));
    const result = await action(...args);
    setBusy("");
    if (result.error) {
      setError(result.error);
      return;
    }
    setError("");
    await refresh();
  }

  if (!data && !error) return <main className="container" style={{ padding: "48px 0" }}><div className="card">Đang tải dữ liệu quản trị...</div></main>;

  const revenue = data?.revenue || [];
  const highestRevenue = Math.max(1, ...revenue.map((item) => Number(item.revenue || 0)));
  const pendingCount = rooms.filter((item) => item.approval_status === "pending").length;

  return <main className="container" style={{ paddingBottom: 56 }}>
    <header className="page-header">
      <div><h1 className="page-title">Bảng điều khiển quản trị</h1><p className="page-subtitle">Quản lý tài khoản, duyệt homestay, đánh giá và thống kê.</p></div>
      <button type="button" className="btn btn-outline" onClick={() => refresh()} disabled={Boolean(busy)}><RefreshCw size={16} /> Làm mới</button>
    </header>
    {error && <ErrorNotice message={error} onRetry={() => refresh()} />}
    <nav className="tabs" style={{ marginBottom: 18, overflowX: "auto" }} aria-label="Khu vực quản trị">
      {TABS.map(([id, label]) => <button key={id} type="button" className={`tab-btn ${tab === id ? "active" : ""}`} onClick={() => { setTab(id); setQuery(""); }}>
        {id === "overview" ? <BarChart3 size={15} /> : id === "users" ? <Users size={15} /> : id === "rooms" ? <Building2 size={15} /> : <Eye size={15} />}
        {id === "rooms" ? `${label}${pendingCount ? ` (${pendingCount})` : ""}` : label}
      </button>)}
    </nav>
    {tab === "overview" && <>
      <div className="stat-grid">
        <div className="stat-card"><Users size={21} /><span>Tài khoản người dùng</span><strong>{data?.stats.users ?? 0}</strong></div>
        <div className="stat-card"><Building2 size={21} /><span>Homestay</span><strong>{data?.stats.homestays ?? 0}</strong></div>
        <div className="stat-card"><BarChart3 size={21} /><span>Đơn đặt phòng</span><strong>{data?.stats.bookings ?? 0}</strong></div>
      </div>
      <section className="card" style={{ padding: 20, marginTop: 18 }}>
        <h2 style={{ marginTop: 0 }}>Doanh thu 6 tháng gần nhất</h2>
        {!revenue.length ? <p className="text-muted">Chưa có dữ liệu doanh thu.</p> : <div style={{ display: "grid", gap: 12 }}>
          {revenue.map((item) => <div key={item.month} style={{ display: "grid", gridTemplateColumns: "90px minmax(60px, 1fr) 130px", alignItems: "center", gap: 12 }}>
            <strong>{item.month}</strong>
            <div style={{ height: 10, background: "var(--navy-100)", borderRadius: 999, overflow: "hidden" }}><div style={{ width: `${Math.min(100, Number(item.revenue || 0) / highestRevenue * 100)}%`, height: "100%", background: "var(--navy-600)" }} /></div>
            <span style={{ textAlign: "right", fontWeight: 700 }}>{formatMoney(item.revenue)}</span>
          </div>)}
        </div>}
      </section>
    </>}

    {tab !== "overview" && <>
      <label className="search-row card" style={{ padding: 12, margin: "12px 0" }}><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm kiếm..." /></label>
      {tab === "users" && (!filteredUsers.length ? <div className="card" style={{ padding: 28, textAlign: "center" }}>{query ? "Không tìm thấy người dùng phù hợp." : "Chưa có người dùng."}</div> :
        <div className="card table-wrap"><table className="table"><thead><tr><th>Người dùng</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
          {filteredUsers.map((user) => <tr key={user.id}>
            <td><strong>{user.name}</strong><div className="text-muted">{user.email}</div></td>
            <td>{user.role === "admin" ? "Quản trị viên" : user.role === "host" ? "Chủ nhà" : "Khách"}</td>
            <td><span className={`badge ${bool(user.is_active) ? "badge-success" : "badge-danger"}`}>{bool(user.is_active) ? "Đang hoạt động" : "Đã khóa"}</span></td>
            <td>{user.role !== "admin" && <button type="button" className={`btn btn-sm ${bool(user.is_active) ? "btn-outline" : "btn-primary"}`} disabled={busy === String(user.id)}
              onClick={() => mutate(user.id, toggleAdminUserAction, user.id)}>{bool(user.is_active) ? <><Lock size={14} /> Khóa</> : <><Unlock size={14} /> Mở khóa</>}</button>}</td>
          </tr>)}
        </tbody></table></div>)}

      {tab === "rooms" && (!filteredRooms.length ? <div className="card" style={{ padding: 28, textAlign: "center" }}>{query ? "Không tìm thấy homestay phù hợp." : "Chưa có homestay cần quản lý."}</div> :
        <div style={{ display: "grid", gap: 12 }}>
          {filteredRooms.map((room) => <article className="card" key={room.id} style={{ padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div><h2 style={{ margin: "0 0 4px" }}>{room.title}</h2><div className="text-muted">{room.location} · Chủ nhà: {room.host_name}</div>
              <span className={`badge ${room.approval_status === "approved" ? "badge-success" : room.approval_status === "rejected" ? "badge-danger" : "badge-warn"}`} style={{ marginTop: 8 }}>
                {room.approval_status === "approved" ? "Đã duyệt" : room.approval_status === "rejected" ? "Đã từ chối" : "Chờ duyệt"}
              </span></div>
            <div className="booking-actions">
              {room.approval_status !== "approved" && <button className="btn btn-primary btn-sm" disabled={busy === String(room.id)} onClick={() => mutate(room.id, setRoomApprovalAction, room.id, "approved")}><Eye size={14} /> Duyệt</button>}
              {room.approval_status !== "rejected" && <button className="btn btn-outline btn-sm" disabled={busy === String(room.id)} onClick={() => mutate(room.id, setRoomApprovalAction, room.id, "rejected")}>Từ chối</button>}
            </div>
          </article>)}
        </div>)}

      {tab === "reviews" && (!filteredReviews.length ? <div className="card" style={{ padding: 28, textAlign: "center" }}>{query ? "Không tìm thấy đánh giá phù hợp." : "Chưa có đánh giá."}</div> :
        <div style={{ display: "grid", gap: 12 }}>
          {filteredReviews.map((review) => <article className="card" key={review.id} style={{ padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div><strong>{review.guest_name}</strong><span className="text-muted"> · {review.room_title} · {"★".repeat(Math.max(0, Math.min(5, Number(review.rating) || 0)))}</span>
                <p style={{ margin: "8px 0" }}>{review.comment || "Không có nội dung."}</p>
                <span className={`badge ${bool(review.is_hidden) ? "badge-danger" : "badge-success"}`}>{bool(review.is_hidden) ? "Đang ẩn" : "Đang hiển thị"}</span>
              </div>
              <div className="booking-actions">
                <button className="btn btn-outline btn-sm" disabled={busy === String(review.id)} onClick={() => mutate(review.id, setReviewVisibilityAction, review.id, !bool(review.is_hidden))}>
                  {bool(review.is_hidden) ? <><Eye size={14} /> Hiện lại</> : <><EyeOff size={14} /> Ẩn</>}
                </button>
                <button className="btn btn-danger btn-sm" disabled={busy === String(review.id)} onClick={() => {
                  if (window.confirm("Xóa đánh giá này khỏi hệ thống?")) mutate(review.id, deleteAdminReviewAction, review.id);
                }}><Trash2 size={14} /> Xóa</button>
              </div>
            </div>
          </article>)}
        </div>)}
    </>}
  </main>;
}
