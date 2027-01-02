"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Building2, CalendarDays, Check, CheckCircle2, Clock3, Coins, DoorOpen, Eye, EyeOff,
  LogIn, LogOut, Phone, Plus, RefreshCw, Search, Star, Trash2, UserRound, UserX, Users,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { formatDateVN, formatVND } from "../../shared/model/format.js";
import {
  cancelHostBookingAction,
  checkInHostBookingAction,
  checkoutHostBookingAction,
  deleteHostRoomAction,
  deleteHostUnitAction,
  getHostDashboardAction,
  markHostBookingNoShowAction,
  saveHostRoomAction,
  saveHostUnitAction,
  toggleHostRoomAction,
  toggleHostUnitAction,
} from "../actions/host-dashboard.actions.js";
import { toHostRevenueModel } from "../model/host-dashboard.model.js";

const TABS = [
  ["bookings", "Đơn đặt phòng"],
  ["homestays", "Homestay & phòng"],
  ["doanh-thu", "Doanh thu"],
];
const BOOKING_FILTERS = [
  ["all", "Tất cả"], ["arriving_today", "Đến hôm nay"], ["confirmed", "Chờ nhận phòng"],
  ["checked_in", "Đang lưu trú"], ["checked_out", "Đã trả phòng"],
  ["no_show", "Khách không đến"], ["cancelled", "Đã hủy"],
];
const AMENITIES = ["Wi-Fi tốc độ cao", "Điều hòa", "Bếp", "Máy giặt", "Hồ bơi", "Chỗ đậu xe"];

function formatDate(value) {
  return formatDateVN(value) || "—";
}

function formatMoney(value) {
  return formatVND(value);
}

function statusLabel(booking) {
  if (booking.no_show_at) return ["Khách không đến", "badge-danger"];
  const statuses = {
    confirmed: ["Chờ nhận phòng", "badge-info"],
    checked_in: ["Đã nhận phòng", "badge-navy"],
    checked_out: ["Đã trả phòng", "badge-success"],
    cancelled: ["Đã hủy", "badge-danger"],
  };
  return statuses[booking.status] || [booking.status || "Không rõ", "badge-info"];
}

function normalizeActive(value) {
  return value === true || value === 1 || value === "1";
}

function ErrorNotice({ message, onRetry }) {
  return <div className="alert alert-danger" role="alert">{message} {onRetry && <button className="btn btn-outline btn-sm" onClick={onRetry}>Thử lại</button>}</div>;
}

function RevenueDashboard({ model, rooms, homestayId, onHomestayChange, onMonthChange }) {
  const highestRevenue = Math.max(1, ...model.months.map((item) => item.revenue));
  const hasRevenue = model.months.some((item) => item.revenue > 0);
  const selectedHomestay = rooms.some((room) => String(room.id) === homestayId) ? homestayId : "all";
  const statusNames = {
    confirmed: "Chờ nhận phòng",
    checked_in: "Đang lưu trú",
    checked_out: "Đã trả phòng",
    cancelled: "Đã hủy",
    no_show: "Khách không đến",
  };
  const summaryCards = [
    ["Tháng này", formatMoney(model.summary.currentMonth)],
    ["6 tháng", formatMoney(model.summary.sixMonths)],
    ["Số đơn có doanh thu", model.summary.orderCount.toLocaleString("vi-VN")],
    ["Trung bình mỗi đơn", formatMoney(model.summary.averageOrder)],
    ["Đã hoàn do trả sớm", formatMoney(model.summary.earlyRefunds)],
    ["Cọc giữ lại do khách không đến", formatMoney(model.summary.retainedDeposits)],
  ];

  return <>
    <div className="revenue-filters">
      <label className="field-group">
        <span className="field-label">Homestay</span>
        <select className="input" value={selectedHomestay} onChange={(event) => onHomestayChange(event.target.value)}>
          <option value="all">Tất cả homestay</option>
          {rooms.map((room) => <option value={room.id} key={room.id}>{room.title}</option>)}
        </select>
      </label>
      <label className="field-group">
        <span className="field-label">Tháng</span>
        <select className="input" value={model.selectedMonth} onChange={(event) => onMonthChange(event.target.value)}>
          <option value="all">Tất cả 6 tháng</option>
          {model.months.map((item) => <option value={item.key} key={item.key}>{item.key}</option>)}
        </select>
      </label>
    </div>
    <section className="revenue-panel revenue-panel-chart" aria-labelledby="revenue-heading">
      <div className="revenue-chart-section">
        <div className="revenue-panel-heading">
          <div>
            <h2 id="revenue-heading">Thống kê giá trị đặt phòng</h2>
            <p>Phân bổ theo tháng nhận phòng trong 6 tháng gần nhất · Bấm cột để xem các đơn.</p>
          </div>
          <span className="revenue-current-value">{formatMoney(model.summary.currentMonth)}</span>
        </div>
        {!hasRevenue && <p className="text-muted" role="status">Chưa có doanh thu trong khoảng thời gian này.</p>}
        <div className="revenue-chart" role="group" aria-label="Doanh thu theo tháng">
          {model.months.map((item) => {
            const height = item.revenue ? Math.max((item.revenue / highestRevenue) * 100, 4) : 0;
            return <button
              type="button"
              className="revenue-month"
              key={item.key}
              title={`${item.key}: ${formatMoney(item.revenue)}`}
              aria-pressed={model.selectedMonth === item.key}
              onClick={() => onMonthChange(item.key)}
            >
              <span className="revenue-bar-value">{item.revenue ? formatMoney(item.revenue) : "—"}</span>
              <span className="revenue-bar-track">
                <span className={`revenue-bar ${item.isCurrent ? "current" : ""} ${model.selectedMonth === item.key ? "selected" : ""}`} style={{ height: `${height}%` }} />
              </span>
              <span className={`revenue-month-label ${item.isCurrent ? "current" : ""}`}>{item.label}</span>
            </button>;
          })}
        </div>
        <p className="revenue-footnote">Đơn đã hủy không tính; khách không đến chỉ tính cọc bị giữ lại; trả phòng sớm tính theo số tiền thực thu.</p>
      </div>
    </section>
    <div className="revenue-kpis">
      {summaryCards.map(([label, value]) => <article className="revenue-kpi card" key={label}>
        <span>{label}</span><strong>{value}</strong><small>{label === "Tháng này" ? "Theo ngày nhận phòng hiện tại" : "Lũy kế trong 6 tháng gần nhất"}</small>
      </article>)}
    </div>
    <section className="card revenue-table-section">
      <h2>Doanh thu theo homestay</h2>
      {!model.byHomestay.length ? <p className="text-muted">Không có homestay phù hợp với bộ lọc.</p> :
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Homestay</th><th>Số đơn</th><th>Số đêm thực tế</th><th>Doanh thu</th><th>Tỷ lệ</th></tr></thead>
          <tbody>{model.byHomestay.map((item) => <tr key={item.id}>
            <td><strong>{item.name}</strong></td><td>{item.orderCount}</td><td>{item.nights}</td><td>{formatMoney(item.revenue)}</td><td>{item.percentage.toFixed(1)}%</td>
          </tr>)}</tbody>
        </table></div>}
    </section>
    <section className="card revenue-table-section">
      <h2>Đơn đặt phòng{model.selectedMonth !== "all" ? ` · ${model.selectedMonth}` : " · 6 tháng gần nhất"}</h2>
      {!model.orders.length ? <p className="text-muted">Không có đơn đặt phòng trong khoảng thời gian đã chọn.</p> :
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Khách</th><th>Phòng</th><th>Ngày</th><th>Trạng thái</th><th>Số tiền</th></tr></thead>
          <tbody>{model.orders.map((item) => <tr key={item.id}>
            <td>{item.guest}</td><td>{item.room}</td><td>{formatDate(item.checkIn)} – {formatDate(item.checkOut)}</td>
            <td>{statusNames[item.status] || item.status}</td><td>{formatMoney(item.amount)}</td>
          </tr>)}</tbody>
        </table></div>}
    </section>
  </>;
}

function HostEditor({ room, unit, isUnit: forceUnit = false, onClose, onSaved }) {
  const isUnit = forceUnit || Boolean(unit) || Boolean(room && !room.address);
  const [values, setValues] = useState(() => isUnit ? {
    name: unit?.name || "",
    description: unit?.description || "",
    price_per_night: unit?.price_per_night || 1000000,
    max_guests: unit?.max_guests || 2,
    bedrooms: unit?.bedrooms || 1,
    beds: unit?.beds || 1,
    bathrooms: unit?.bathrooms || 1,
    amenities: unit?.amenities || [],
    images: unit?.images || [],
  } : {
    title: room?.title || "",
    location: room?.location || "",
    address: room?.address || "",
    description: room?.description || "",
    amenities: room?.amenities || ["Wi-Fi tốc độ cao", "Điều hòa"],
    images: room?.images || [],
  });
  const [imagesText, setImagesText] = useState((values.images || []).join("\n"));
  const [amenitiesText, setAmenitiesText] = useState((values.amenities || []).join(", "));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  function set(key, value) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    const body = {
      ...values,
      amenities: amenitiesText.split(",").map((item) => item.trim()).filter(Boolean),
      images: imagesText.split("\n").map((item) => item.trim()).filter(Boolean),
    };
    const result = isUnit
      ? await saveHostUnitAction(room.id, unit?.id || null, body)
      : await saveHostRoomAction(room?.id || null, body);
    setPending(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    onSaved();
  }

  const textField = (name, label, required = false, type = "text") => (
    <label className="field-group" key={name}>
      <span className="field-label">{label}</span>
      <input className="input" type={type} required={required} min={type === "number" ? 1 : undefined}
        value={values[name] ?? ""} onChange={(event) => set(name, event.target.value)} />
    </label>
  );

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !pending && onClose()}>
      <section className="modal-card wide" role="dialog" aria-modal="true" aria-labelledby="host-editor-title">
        <div className="modal-header">
          <div>
            <h2 className="modal-title" id="host-editor-title">{isUnit ? (unit ? "Sửa phòng" : "Thêm phòng") : (room ? "Sửa homestay" : "Đăng homestay")}</h2>
            {isUnit && <p className="text-muted">{room.title}</p>}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} disabled={pending} aria-label="Đóng">×</button>
        </div>
        {error && <ErrorNotice message={error} />}
        <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          {isUnit ? (
            <>
              <div className="form-row-2">
                {textField("name", "Tên phòng", true)}
                {textField("price_per_night", "Giá mỗi đêm (VNĐ)", true, "number")}
                {textField("max_guests", "Số khách tối đa", true, "number")}
                {textField("bedrooms", "Phòng ngủ", true, "number")}
                {textField("beds", "Số giường", true, "number")}
                {textField("bathrooms", "Phòng tắm", true, "number")}
              </div>
              <label className="field-group"><span className="field-label">Mô tả phòng</span><textarea className="textarea" rows={3} value={values.description} onChange={(event) => set("description", event.target.value)} /></label>
            </>
          ) : (
            <>
              <div className="form-row-2">
                {textField("title", "Tên homestay", true)}
                {textField("location", "Khu vực / tỉnh thành", true)}
              </div>
              {textField("address", "Địa chỉ chi tiết", true)}
              <label className="field-group"><span className="field-label">Mô tả</span><textarea className="textarea" rows={3} required value={values.description} onChange={(event) => set("description", event.target.value)} /></label>
            </>
          )}
          <label className="field-group">
            <span className="field-label">Tiện nghi (phân cách bằng dấu phẩy)</span>
            <div className="amenity-chips">
              {AMENITIES.map((amenity) => {
                const selected = amenitiesText.split(",").map((item) => item.trim()).includes(amenity);
                return <button type="button" className={`chip ${selected ? "active" : ""}`} key={amenity}
                  onClick={() => setAmenitiesText((current) => {
                    const items = current.split(",").map((item) => item.trim()).filter(Boolean);
                    return (items.includes(amenity) ? items.filter((item) => item !== amenity) : [...items, amenity]).join(", ");
                  })}>{amenity}</button>;
              })}
            </div>
            <input className="input" value={amenitiesText} onChange={(event) => setAmenitiesText(event.target.value)} />
          </label>
          <label className="field-group">
            <span className="field-label">Đường dẫn hình ảnh (mỗi dòng một URL HTTPS)</span>
            <textarea className="textarea" rows={3} value={imagesText} onChange={(event) => setImagesText(event.target.value)} placeholder="https://..." />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={pending}>Hủy</button>
            <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Đang lưu..." : "Lưu thay đổi"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function HostDashboardPage({ initialData, initialError }) {
  const [data, setData] = useState(initialData);
  const [error, setError] = useState(initialError);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState(null);
  const [checkInTarget, setCheckInTarget] = useState(null);
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState("");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const tab = TABS.some(([id]) => id === requestedTab) ? requestedTab : "bookings";
  const today = data?.today;
  const revenueHomestayId = searchParams.get("homestay") || "all";
  const revenueMonth = searchParams.get("month") || "all";

  async function refresh(showError = true) {
    const result = await getHostDashboardAction();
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

  function updateQuery(changes) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    const queryString = params.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  }

  const rooms = data?.rooms || [];
  const bookings = data?.bookings || [];
  const revenueModel = useMemo(() => toHostRevenueModel({
    rooms,
    bookings,
    today,
    homestayId: revenueHomestayId,
    month: revenueMonth,
  }), [rooms, bookings, today, revenueHomestayId, revenueMonth]);
  const filteredBookings = useMemo(() => bookings.filter((booking) => {
    if (filter === "arriving_today" && !(booking.status === "confirmed" && !booking.no_show_at && booking.check_in === data?.today)) return false;
    if (filter === "no_show" && !booking.no_show_at) return false;
    if (filter === "confirmed" && !(booking.status === "confirmed" && !booking.no_show_at)) return false;
    if (!["all", "arriving_today", "no_show", "confirmed"].includes(filter) && booking.status !== filter) return false;
    return `${booking.guest_name || ""} ${booking.guest_phone || ""} ${booking.room_title || ""} ${booking.unit_name || ""}`.toLowerCase().includes(query.toLowerCase());
  }), [bookings, data?.today, filter, query]);
  const allUnits = rooms.flatMap((room) => room.units || []);

  async function mutate(key, action, ...args) {
    setBusy(key);
    const result = await action(...args);
    setBusy("");
    if (result.error) {
      setError(result.error);
      return false;
    }
    setError("");
    await refresh();
    return result.data;
  }

  async function confirmAction(question, action, id) {
    if (!window.confirm(question)) return;
    await mutate(`${id}`, action, id);
  }

  if (!data && !error) {
    return <main className="container" style={{ padding: "48px 0" }}><div className="card">Đang tải dữ liệu quản lý...</div></main>;
  }

  return (
    <main className="container" style={{ paddingBottom: 56 }}>
      <header className="page-header">
        <div><h1 className="page-title">Bảng điều khiển chủ nhà</h1><p className="page-subtitle">Quản lý homestay, phòng, đơn đặt và yêu cầu trả phòng.</p></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn btn-outline" onClick={() => refresh()} disabled={Boolean(busy)}><RefreshCw size={16} /> Làm mới</button>
          <button className="btn btn-primary" onClick={() => setEditor({ room: null, unit: null })}><Plus size={16} /> Đăng homestay</button>
        </div>
      </header>
      {error && <ErrorNotice message={error} onRetry={() => refresh()} />}
      <div className="stat-grid" style={{ marginBottom: 18 }}>
        <div className="stat-card"><DoorOpen size={20} /><span>Phòng đang mở</span><strong>{allUnits.filter((unit) => normalizeActive(unit.is_active)).length} / {allUnits.length}</strong></div>
        <div className="stat-card"><CalendarDays size={20} /><span>Đơn chờ nhận phòng</span><strong>{bookings.filter((item) => item.status === "confirmed" && !item.no_show_at).length}</strong></div>
        <div className="stat-card"><Users size={20} /><span>Khách đang lưu trú</span><strong>{bookings.filter((item) => item.status === "checked_in").length}</strong></div>
      </div>
      <nav className="tabs" aria-label="Quản lý chủ nhà">
        {TABS.map(([id, label]) => <button key={id} className={`tab-btn ${tab === id ? "active" : ""}`} onClick={() => updateQuery({ tab: id })}>
          {label}
        </button>)}
      </nav>

      {tab === "bookings" && <>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
          <div className="amenity-chips">
            {BOOKING_FILTERS.map(([id, label]) => <button key={id} className={`chip ${filter === id ? "active" : ""}`} onClick={() => setFilter(id)}>{label}</button>)}
          </div>
          {today && <span className="badge badge-navy"><Clock3 size={13} /> Hôm nay: {formatDate(today)}</span>}
        </div>
        <div style={{ position: "relative", marginBottom: 16 }}>
          <Search size={17} style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "var(--text-light)" }} />
          <input
            className="input"
            type="search"
            placeholder="Tìm khách nhận phòng theo tên hoặc số điện thoại..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ paddingLeft: 42 }}
          />
        </div>
        {!filteredBookings.length ? <div className="panel" style={{ textAlign: "center", padding: 40, color: "var(--text-muted)" }}>
          {query.trim() ? "Không tìm thấy khách nào khớp với tên / số điện thoại đã nhập." : "Không có đơn đặt phòng nào trong mục này."}
        </div> :
          <div style={{ display: "grid", gap: 14 }}>
            {filteredBookings.map((booking) => {
              const [label, badge] = statusLabel(booking);
              const id = booking.id;
              const thumb = booking.room_images?.[0] || "https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=600&q=80";
              const displayPrice = booking.final_price !== null && booking.final_price !== undefined ? booking.final_price : booking.total_price;
              return <div key={id} className="booking-card">
                <img src={thumb} alt={booking.room_title} className="booking-thumb" />
                <div style={{ display: "grid", gap: 7 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "1.05rem", color: "var(--navy-950)" }}>
                      {booking.room_title}{booking.unit_name ? ` · ${booking.unit_name}` : ""}
                    </strong>
                    <span className={`badge ${badge}`}>{label}</span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: "0.88rem", color: "var(--text-muted)" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><UserRound size={14} /> {booking.guest_name}</span>
                    {booking.guest_phone && <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Phone size={14} /> {booking.guest_phone}</span>}
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <CalendarDays size={14} /> {formatDate(booking.check_in)} → {formatDate(booking.check_out)} ({booking.nights} đêm · {booking.guests_count} khách)
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <strong style={{ color: "var(--navy-900)" }}>{formatMoney(displayPrice)}</strong>
                    <span className="badge badge-navy">
                      {booking.payment_method === "deposit_30" ? `Đã cọc  ${formatMoney(booking.deposit_amount)}` : "Thanh toán khi nhận phòng"}
                    </span>
                    {booking.deposit_status === "forfeited" && <span className="badge badge-danger">Đã giữ cọc do khách không đến</span>}
                    {booking.deposit_status === "demo_refunded" && <span className="badge badge-success">Cọc demo đã hoàn khi hủy</span>}
                    {booking.refund_amount > 0 && <span className="badge badge-success"><Coins size={13} /> Đã hoàn {formatMoney(booking.refund_amount)} (trả sớm)</span>}
                    {booking.status === "checked_in" && booking.checkout_requested && <span className="badge badge-warn"><LogOut size={13} /> Khách yêu cầu trả phòng sớm - chờ bạn xác nhận</span>}
                    {booking.status === "confirmed" && !booking.checkin_date_reached && <span className="badge badge-warn">Chưa đến ngày nhận phòng ({formatDate(booking.check_in)})</span>}
                    {booking.status === "confirmed" && booking.checkin_valid_today && <span className="badge badge-success"><CheckCircle2 size={13} /> Có thể nhận phòng</span>}
                  </div>
                  {booking.guest_note && <div style={{ fontSize: "0.83rem", color: "var(--text-muted)" }}>Ghi chú: “{booking.guest_note}”</div>}
                  {booking.no_show_at && <div className="alert alert-danger" style={{ padding: "8px 12px", fontSize: "0.84rem" }}>
                    Đã xác nhận khách không đến. {booking.deposit_status === "forfeited" ? `Cọc demo ${formatMoney(booking.deposit_amount)} được giữ lại.` : "Phòng đã được mở lại."}
                  </div>}
                  {booking.status === "checked_out" && <div style={{ fontSize: "0.83rem", color: "var(--text-muted)" }}>
                    Khách đã trả phòng{booking.checked_out_at ? ` lúc ${booking.checked_out_at}` : ""}.
                  </div>}
                  {booking.status === "checked_out" && (booking.has_review ?
                    <div style={{ background: "var(--gold-50)", border: "1px solid #fde68a", borderRadius: 10, padding: "8px 12px", fontSize: "0.86rem" }}>
                      <strong style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Star size={14} fill="#f59e0b" color="#f59e0b" /> Đánh giá của khách ({booking.review_rating}/5):</strong>{" "}
                      {booking.review_comment}
                    </div> :
                    <div style={{ fontSize: "0.83rem", color: "var(--text-light)" }}>Khách chưa gửi đánh giá.</div>)}
                </div>
                <div className="booking-actions">
                  {booking.status === "confirmed" && !booking.no_show_at && <>
                    <button type="button" className="btn btn-primary btn-sm" disabled={!booking.checkin_valid_today || busy === String(id)}
                      title={booking.checkin_valid_today ? "Xác nhận khách nhận phòng" : `Chỉ nhận phòng được từ ngày ${formatDate(booking.check_in)}`}
                      onClick={() => { setCheckInTarget(booking); setVerified(false); }}><LogIn size={15} /> Xác nhận nhận phòng</button>
                    <button type="button" className="btn btn-danger btn-sm" disabled={busy === String(id)}
                      onClick={() => confirmAction("Bạn có chắc muốn hủy đơn đặt phòng này?", cancelHostBookingAction, id)}>Hủy đơn</button>
                    {booking.checkin_date_reached && <button type="button" className="btn btn-outline btn-sm" disabled={busy === String(id)}
                      onClick={() => confirmAction("Xác nhận khách không đến?", markHostBookingNoShowAction, id)}><UserX size={15} /> Xác nhận không đến</button>}
                  </>}
                  {booking.status === "checked_in" && <button type="button" className="btn btn-success btn-sm" disabled={busy === String(id)}
                    onClick={() => confirmAction("Xác nhận khách trả phòng?", checkoutHostBookingAction, id)}><LogOut size={15} /> {booking.checkout_requested ? "Xác nhận khách trả phòng sớm" : "Xác nhận trả phòng"}</button>}
                </div>
              </div>;
            })}
          </div>}
      </>}

      {tab === "homestays" && (!rooms.length ?
        <div className="card" style={{ padding: 36, textAlign: "center" }}><h2>Bạn chưa đăng homestay nào</h2><button className="btn btn-primary" onClick={() => setEditor({ room: null, unit: null })}><Plus size={15} /> Đăng homestay đầu tiên</button></div> :
        <div style={{ display: "grid", gap: 14, marginTop: 16 }}>
          {rooms.map((room) => <article className="card" key={room.id} style={{ padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
              <div><h2 style={{ margin: 0 }}>{room.title}</h2><p className="text-muted">{room.address} · {room.location}</p><span className={`badge ${normalizeActive(room.is_active) ? "badge-success" : "badge-warn"}`}>{normalizeActive(room.is_active) ? "Đang nhận đặt phòng" : "Đang tạm ẩn"}</span></div>
              <div className="booking-actions">
                <button className="btn btn-outline btn-sm" onClick={() => setEditor({ room, unit: null })}>Sửa homestay</button>
                <button className="btn btn-outline btn-sm" disabled={busy === String(room.id)} onClick={() => mutate(String(room.id), toggleHostRoomAction, room.id)}>{normalizeActive(room.is_active) ? <><EyeOff size={14} /> Tạm ẩn</> : <><Eye size={14} /> Mở lại</>}</button>
                <button className="btn btn-danger btn-sm" onClick={() => confirmAction("Xóa homestay này?", deleteHostRoomAction, room.id)}><Trash2 size={14} /> Xóa</button>
              </div>
            </div>
            {room.description && <p>{room.description}</p>}
            <section className="units-panel">
              <div className="units-panel-head"><strong><DoorOpen size={15} /> Phòng ({room.units?.length || 0})</strong><button className="btn btn-primary btn-sm" onClick={() => setEditor({ room, unit: null, makeUnit: true })}><Plus size={14} /> Thêm phòng</button></div>
              {!room.units?.length ? <p className="text-muted">Homestay chưa có phòng để khách đặt.</p> : room.units.map((unit) => <div className="unit-row" key={unit.id}>
                <div><strong>{unit.name}</strong><div className="text-muted">{formatMoney(unit.price_per_night)} / đêm · {unit.max_guests} khách · {unit.bedrooms} phòng ngủ · {unit.beds} giường</div></div>
                <div className="booking-actions">
                  <button className="btn btn-outline btn-sm" onClick={() => setEditor({ room, unit })}>Sửa</button>
                  <button className="btn btn-outline btn-sm" onClick={() => mutate(`${room.id}-${unit.id}`, toggleHostUnitAction, room.id, unit.id)}>{normalizeActive(unit.is_active) ? "Ẩn" : "Mở"}</button>
                  <button className="btn btn-danger btn-sm" onClick={() => confirmAction(`Xóa phòng "${unit.name}"?`, async (unitId) => {
                    const result = await deleteHostUnitAction(room.id, unitId);
                    if (result.error) return result;
                    return { ...result, data: true };
                  }, unit.id)}><Trash2 size={13} /></button>
                </div>
              </div>)}
            </section>
          </article>)}
        </div>)}

      {tab === "doanh-thu" && <RevenueDashboard
        model={revenueModel}
        rooms={rooms}
        homestayId={revenueHomestayId}
        onHomestayChange={(homestay) => updateQuery({ homestay })}
        onMonthChange={(month) => updateQuery({ month: month === "all" ? "" : month })}
      />}

      {checkInTarget && <div className="modal-backdrop" role="presentation">
        <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="checkin-title">
          <div className="modal-header"><h2 className="modal-title" id="checkin-title">Xác nhận nhận phòng</h2><button className="btn btn-ghost btn-sm" onClick={() => setCheckInTarget(null)} aria-label="Đóng">×</button></div>
          <p><strong>{checkInTarget.guest_name}</strong> · {checkInTarget.room_title}{checkInTarget.unit_name ? ` · ${checkInTarget.unit_name}` : ""}</p>
          <p>{formatDate(checkInTarget.check_in)} → {formatDate(checkInTarget.check_out)} · {checkInTarget.guests_count} khách</p>
          <label style={{ display: "flex", gap: 8, alignItems: "center", margin: "16px 0" }}><input type="checkbox" checked={verified} onChange={(event) => setVerified(event.target.checked)} /> Đã đối chiếu giấy tờ tùy thân của khách.</label>
          <div className="modal-actions">
            <button className="btn btn-outline" onClick={() => setCheckInTarget(null)}>Đóng</button>
            <button className="btn btn-primary" disabled={!verified || Boolean(busy)} onClick={async () => {
              const result = await mutate(String(checkInTarget.id), checkInHostBookingAction, checkInTarget.id);
              if (result) setCheckInTarget(null);
            }}><Check size={15} /> Xác nhận nhận phòng</button>
          </div>
        </section>
      </div>}
      {editor && <HostEditor room={editor.room} unit={editor.makeUnit ? null : editor.unit} isUnit={editor.makeUnit} onClose={() => setEditor(null)} onSaved={async () => { setEditor(null); await refresh(); }} />}
    </main>
  );
}
