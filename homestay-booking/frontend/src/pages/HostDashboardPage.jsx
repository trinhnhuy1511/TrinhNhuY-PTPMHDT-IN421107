import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Plus,
    LogIn,
    Search,
    Edit3,
    Eye,
    EyeOff,
    Trash2,
    CheckCircle2,
    LogOut,
    Clock,
    Calendar,
    User,
    Phone,
    RefreshCw,
    Coins,
    Star,
    DoorOpen,
    Users,
    UserX,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { BOOKING_STATUS_META, bookingMatchesSearch, formatDateVN, formatVND, getTodayLocal } from '../utils/format.js';
import RoomFormModal from '../components/RoomFormModal.jsx';
import CheckInModal from '../components/CheckInModal.jsx';
import UnitFormModal from '../components/UnitFormModal.jsx';

function getBookingRevenue(booking) {
    if (booking.status === 'cancelled') return 0;
    if (booking.no_show_at) {
        return booking.deposit_status === 'forfeited' ? Number(booking.deposit_amount || 0) : 0;
    }
    return Number(booking.final_price ?? booking.total_price ?? 0);
}

export default function HostDashboardPage({ onSelectRoom, notify }) {
    const [tab, setTab] = useState('bookings');
    const [rooms, setRooms] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [today, setToday] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(true);

    const [roomModal, setRoomModal] = useState({ open: false, room: null });
    const [checkInTarget, setCheckInTarget] = useState(null);
    const [unitModal, setUnitModal] = useState({ open: false, homestay: null, unit: null });

    const loadAll = useCallback(
        async (silent = false) => {
            if (!silent) setLoading(true);
            try {
                const [roomsData, bookingsData] = await Promise.all([
                    apiRequest('/api/rooms/host/mine'),
                    apiRequest('/api/bookings/host'),
                ]);
                setRooms(roomsData.rooms || []);
                setBookings(bookingsData.bookings || []);
                setToday(bookingsData.today || '');
            } catch (err) {
                if (!silent) notify(err.message, 'error');
            } finally {
                if (!silent) setLoading(false);
            }
        },
        [notify]
    );

    useEffect(() => {
        loadAll(false);
        // Live polling every 15s so Host Admin sees new customer bookings/checkouts in real time
        const timer = setInterval(() => loadAll(true), 15000);
        return () => clearInterval(timer);
    }, [loadAll]);

    const stats = useMemo(() => {
        const allUnits = rooms.flatMap((r) => r.units || []);
        const activeRooms = allUnits.filter((u) => u.is_active).length;
        const totalUnits = allUnits.length;
        const upcoming = bookings.filter((b) => b.status === 'confirmed' && !b.no_show_at).length;
        const staying = bookings.filter((b) => b.status === 'checked_in').length;
        const revenue = bookings.reduce((sum, booking) => sum + getBookingRevenue(booking), 0);
        return { activeRooms, totalUnits, upcoming, staying, revenue };
    }, [rooms, bookings]);

    const revenueByMonth = useMemo(() => {
        const currentMonth = (today || getTodayLocal()).slice(0, 7);
        const currentDate = new Date(`${currentMonth}-01T12:00:00`);
        return Array.from({ length: 6 }, (_, index) => {
            const monthDate = new Date(currentDate);
            monthDate.setMonth(currentDate.getMonth() - 5 + index);
            const year = monthDate.getFullYear();
            const month = String(monthDate.getMonth() + 1).padStart(2, '0');
            const key = `${year}-${month}`;
            const revenue = bookings.reduce(
                (sum, booking) => sum + (booking.check_in?.slice(0, 7) === key ? getBookingRevenue(booking) : 0),
                0
            );
            return {
                key,
                label: `T${month}`,
                revenue,
                isCurrent: key === currentMonth,
            };
        });
    }, [bookings, today]);

    const revenueSummary = useMemo(() => ({
        currentMonth: revenueByMonth.find((month) => month.isCurrent)?.revenue || 0,
        sixMonths: revenueByMonth.reduce((sum, month) => sum + month.revenue, 0),
        bookingCount: bookings.filter((booking) => getBookingRevenue(booking) > 0).length,
    }), [bookings, revenueByMonth]);

    const filteredBookings = useMemo(() => {
        return bookings.filter((b) => {
            if (statusFilter === 'arriving_today') {
                if (!(b.status === 'confirmed' && !b.no_show_at && b.check_in === today)) return false;
            } else if (statusFilter === 'no_show') {
                if (!b.no_show_at) return false;
            } else if (statusFilter === 'confirmed') {
                if (b.status !== 'confirmed' || b.no_show_at) return false;
            } else if (statusFilter !== 'all' && b.status !== statusFilter) {
                return false;
            }
            // Front-desk search: guest name (accent-insensitive) or phone number (any part)
            return bookingMatchesSearch(b, searchText);
        });
    }, [bookings, statusFilter, searchText, today]);

    async function handleToggleRoom(roomId) {
        try {
            const res = await apiRequest(`/api/rooms/${roomId}/toggle`, { method: 'PATCH' });
            notify(res.is_active ? 'Đã mở lại nhận khách cho phòng.' : 'Đã tạm ẩn phòng.', 'success');
            loadAll(false);
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    async function handleToggleUnit(roomId, unitId) {
        try {
            const res = await apiRequest(`/api/rooms/${roomId}/units/${unitId}/toggle`, { method: 'PATCH' });
            notify(res.is_active ? 'Phòng đã mở lại nhận khách.' : 'Đã tạm ẩn phòng.', 'success');
            loadAll(false);
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    async function handleDeleteUnit(roomId, unit) {
        if (!window.confirm(`Xóa phòng "${unit.name}"?`)) return;
        try {
            await apiRequest(`/api/rooms/${roomId}/units/${unit.id}`, { method: 'DELETE' });
            notify('Đã xóa phòng.', 'success');
            loadAll(false);
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    async function handleDeleteRoom(roomId) {
        if (!window.confirm('Bạn có chắc chắn muốn xóa homestay này?')) return;
        try {
            await apiRequest(`/api/rooms/${roomId}`, { method: 'DELETE' });
            notify('Đã xóa homestay.', 'success');
            loadAll(false);
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    async function handleCheckout(b) {
        const preview = b.early_checkout_preview;
        const confirmMsg = preview?.is_early
            ? `Khách trả phòng sớm (${preview.unused_nights} đêm chưa ở). Hệ thống sẽ hoàn ${formatVND(
                preview.refund_amount
            )} và mở lại phòng trống ngay. Tiếp tục?`
            : 'Xác nhận trả phòng cho khách?';
        if (!window.confirm(confirmMsg)) return;

        try {
            const res = await apiRequest(`/api/bookings/${b.id}/checkout`, { method: 'POST' });
            notify(res.message || 'Đã xác nhận trả phòng!', 'success');
            loadAll(false);
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    async function handleCancelBooking(bookingId) {
        if (!window.confirm('Bạn có chắc muốn hủy đơn đặt phòng này?')) return;
        try {
            await apiRequest(`/api/bookings/${bookingId}/cancel`, { method: 'POST' });
            notify('Đã hủy đơn đặt phòng.', 'success');
            loadAll(false);
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    async function handleMarkNoShow(booking) {
        const message = booking.deposit_status === 'demo_paid'
            ? `Xác nhận khách không đến? Khoản cọc demo ${formatVND(booking.deposit_amount)} sẽ được ghi nhận là không hoàn lại và phòng được mở lại.`
            : 'Xác nhận khách không đến? Lịch phòng sẽ được mở lại.';
        if (!window.confirm(message)) return;

        try {
            const result = await apiRequest(`/api/bookings/${booking.id}/no-show`, { method: 'POST' });
            notify(result.message, 'success');
            loadAll(false);
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    const highestRevenue = Math.max(...revenueByMonth.map((month) => month.revenue), 1);

    return (
        <div className="container" style={{ paddingBottom: 56 }}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Giao diện Admin — Chủ Homestay</h1>
                    <p className="page-subtitle">
                        Quản lý phòng đăng, tiếp nhận khách theo tên / số điện thoại và xử lý trả phòng / hoàn tiền theo thời gian thực.
                    </p>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => loadAll(false)}
                        title="Làm mới dữ liệu"
                    >
                        <RefreshCw size={16} /> Làm mới
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setRoomModal({ open: true, room: null })}
                    >
                        <Plus size={17} /> Đăng homestay mới
                    </button>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-label">Phòng đang hoạt động</div>
                    <div className="stat-value">
                        {stats.activeRooms} / {stats.totalUnits}
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Đơn chờ nhận phòng</div>
                    <div className="stat-value">{stats.upcoming}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Khách đang lưu trú</div>
                    <div className="stat-value">{stats.staying}</div>
                </div>
                <div className="stat-card">
                    <div className="stat-label">Tổng doanh thu đơn đặt phòng</div>
                    <div className="stat-value" style={{ fontSize: '1.3rem' }}>
                        {formatVND(stats.revenue)}
                    </div>
                </div>
            </div>

            <section className="revenue-panel" aria-labelledby="revenue-heading">
                <div className="revenue-chart-section">
                    <div className="revenue-panel-heading">
                        <div>
                            <h2 id="revenue-heading">Thống kê giá trị đặt phòng</h2>
                            <p>Phân bổ theo tháng nhận phòng trong 6 tháng gần nhất</p>
                        </div>
                        <span className="revenue-current-value">{formatVND(revenueSummary.currentMonth)}</span>
                    </div>
                    <div className="revenue-chart" role="img" aria-label="Biểu đồ giá trị đặt phòng theo tháng nhận phòng">
                        {revenueByMonth.map((month) => {
                            const height = month.revenue ? Math.max((month.revenue / highestRevenue) * 100, 4) : 0;
                            return (
                                <div className="revenue-month" key={month.key} title={`${month.key}: ${formatVND(month.revenue)}`}>
                                    <span className="revenue-bar-value">{month.revenue ? formatVND(month.revenue) : '—'}</span>
                                    <div className="revenue-bar-track">
                                        <div
                                            className={`revenue-bar ${month.isCurrent ? 'current' : ''}`}
                                            style={{ height: `${height}%` }}
                                        />
                                    </div>
                                    <span className={`revenue-month-label ${month.isCurrent ? 'current' : ''}`}>
                                        {month.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                    <p className="revenue-footnote">
                        Đơn đã hủy không được tính; khách không đến chỉ tính tiền cọc bị giữ lại.
                    </p>
                </div>
                <div className="revenue-summary">
                    <div className="revenue-summary-item">
                        <span>Giá trị đơn tháng này</span>
                        <strong>{formatVND(revenueSummary.currentMonth)}</strong>
                    </div>
                    <div className="revenue-summary-item">
                        <span>Giá trị đơn 6 tháng</span>
                        <strong>{formatVND(revenueSummary.sixMonths)}</strong>
                    </div>
                    <div className="revenue-summary-item">
                        <span>Đơn có doanh thu</span>
                        <strong>{revenueSummary.bookingCount}</strong>
                    </div>
                </div>
            </section>

            <div className="tabs">
                <button
                    className={`tab-btn ${tab === 'bookings' ? 'active' : ''}`}
                    onClick={() => setTab('bookings')}
                >
                    Đơn đặt phòng ({bookings.length})
                </button>
                <button
                    className={`tab-btn ${tab === 'rooms' ? 'active' : ''}`}
                    onClick={() => setTab('rooms')}
                >
                    Homestay của tôi ({rooms.length})
                </button>
            </div>

            {loading ? (
                <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
                    Đang tải dữ liệu quản lý...
                </div>
            ) : tab === 'bookings' ? (
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                        <div className="amenity-chips">
                            {[
                                { key: 'all', label: 'Tất cả' },
                                { key: 'arriving_today', label: 'Đến hôm nay' },
                                { key: 'confirmed', label: 'Chờ nhận phòng' },
                                { key: 'checked_in', label: 'Đang lưu trú' },
                                { key: 'checked_out', label: 'Đã trả phòng' },
                                { key: 'no_show', label: 'Khách không đến' },
                                { key: 'cancelled', label: 'Đã hủy' },
                            ].map((item) => (
                                <button
                                    key={item.key}
                                    className={`chip ${statusFilter === item.key ? 'active' : ''}`}
                                    onClick={() => setStatusFilter(item.key)}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                        {today && (
                            <span className="badge badge-navy">
                                <Clock size={13} /> Hôm nay: {formatDateVN(today)}
                            </span>
                        )}
                    </div>

                    <div style={{ position: 'relative', marginBottom: 16 }}>
                        <Search
                            size={17}
                            style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }}
                        />
                        <input
                            className="input"
                            type="search"
                            placeholder="Tìm khách nhận phòng theo tên hoặc số điện thoại..."
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            style={{ paddingLeft: 42 }}
                        />
                    </div>

                    {filteredBookings.length === 0 ? (
                        <div className="panel" style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
                            {searchText.trim()
                                ? 'Không tìm thấy khách nào khớp với tên / số điện thoại đã nhập.'
                                : 'Không có đơn đặt phòng nào trong mục này.'}
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gap: 14 }}>
                            {filteredBookings.map((b) => {
                                const statusMeta = b.no_show_at
                                    ? { label: 'Khách không đến', className: 'badge-danger' }
                                    : BOOKING_STATUS_META[b.status] || {
                                        label: b.status,
                                        className: 'badge-info',
                                    };
                                const thumb =
                                    b.room_images?.[0] ||
                                    'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=600&q=80';
                                const displayPrice =
                                    b.final_price !== null && b.final_price !== undefined ? b.final_price : b.total_price;

                                return (
                                    <div key={b.id} className="booking-card">
                                        <img src={thumb} alt={b.room_title} className="booking-thumb" />

                                        <div style={{ display: 'grid', gap: 7 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                                <strong style={{ fontSize: '1.05rem', color: 'var(--navy-950)' }}>
                                                    {b.room_title}{b.unit_name ? ` · ${b.unit_name}` : ''}
                                                </strong>
                                                <span className={`badge ${statusMeta.className}`}>{statusMeta.label}</span>
                                            </div>

                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                    <User size={14} /> {b.guest_name}
                                                </span>
                                                {b.guest_phone && (
                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                        <Phone size={14} /> {b.guest_phone}
                                                    </span>
                                                )}
                                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                    <Calendar size={14} /> {formatDateVN(b.check_in)} → {formatDateVN(b.check_out)} ({b.nights} đêm · {b.guests_count} khách)
                                                </span>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                                <strong style={{ color: 'var(--navy-900)' }}>{formatVND(displayPrice)}</strong>
                                                <span className="badge badge-navy">
                                                    {b.payment_method === 'deposit_30'
                                                        ? `Đã cọc  ${formatVND(b.deposit_amount)}`
                                                        : 'Thanh toán khi nhận phòng'}
                                                </span>
                                                {b.deposit_status === 'forfeited' && (
                                                    <span className="badge badge-danger">Đã giữ cọc do khách không đến</span>
                                                )}
                                                {b.deposit_status === 'demo_refunded' && (
                                                    <span className="badge badge-success">Cọc demo đã hoàn khi hủy</span>
                                                )}

                                                {b.refund_amount > 0 && (
                                                    <span className="badge badge-success">
                                                        <Coins size={13} /> Đã hoàn {formatVND(b.refund_amount)} (trả sớm)
                                                    </span>
                                                )}

                                                {b.status === 'checked_in' && b.checkout_requested && (
                                                    <span className="badge badge-warn">
                                                        <LogOut size={13} /> Khách yêu cầu trả phòng sớm - chờ bạn xác nhận
                                                    </span>
                                                )}

                                                {b.status === 'confirmed' && !b.checkin_date_reached && (
                                                    <span className="badge badge-warn">
                                                        Chưa đến ngày nhận phòng ({formatDateVN(b.check_in)})
                                                    </span>
                                                )}
                                                {b.status === 'confirmed' && b.checkin_valid_today && (
                                                    <span className="badge badge-success">
                                                        <CheckCircle2 size={13} /> Có thể nhận phòng
                                                    </span>
                                                )}
                                            </div>

                                            {b.guest_note && (
                                                <div style={{ fontSize: '0.83rem', color: 'var(--text-muted)' }}>
                                                    Ghi chú: “{b.guest_note}”
                                                </div>
                                            )}

                                            {b.no_show_at && (
                                                <div className="alert alert-danger" style={{ padding: '8px 12px', fontSize: '0.84rem' }}>
                                                    Đã xác nhận khách không đến. {b.deposit_status === 'forfeited'
                                                        ? `Cọc demo ${formatVND(b.deposit_amount)} được giữ lại.`
                                                        : 'Phòng đã được mở lại.'}
                                                </div>
                                            )}

                                            {b.status === 'checked_out' && (
                                                <div style={{ fontSize: '0.83rem', color: 'var(--text-muted)' }}>
                                                    Khách đã trả phòng{b.checked_out_at ? ` lúc ${b.checked_out_at}` : ''}.
                                                </div>
                                            )}

                                            {b.status === 'checked_out' &&
                                                (b.has_review ? (
                                                    <div
                                                        style={{
                                                            background: 'var(--gold-50)',
                                                            border: '1px solid #fde68a',
                                                            borderRadius: 10,
                                                            padding: '8px 12px',
                                                            fontSize: '0.86rem',
                                                        }}
                                                    >
                                                        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                                            <Star size={14} fill="#f59e0b" color="#f59e0b" /> Đánh giá của khách (
                                                            {b.review_rating}/5):
                                                        </strong>{' '}
                                                        {b.review_comment}
                                                    </div>
                                                ) : (
                                                    <div style={{ fontSize: '0.83rem', color: 'var(--text-light)' }}>
                                                        Khách chưa gửi đánh giá.
                                                    </div>
                                                ))}
                                        </div>

                                        <div className="booking-actions">
                                            {b.status === 'confirmed' && !b.no_show_at && (
                                                <>
                                                    <button
                                                        type="button"
                                                        className="btn btn-primary btn-sm"
                                                        disabled={!b.checkin_valid_today}
                                                        title={
                                                            b.checkin_valid_today
                                                                ? 'Xác nhận khách nhận phòng'
                                                                : `Chỉ nhận phòng được từ ngày ${formatDateVN(b.check_in)}`
                                                        }
                                                        onClick={() => setCheckInTarget(b)}
                                                    >
                                                        <LogIn size={15} /> Xác nhận nhận phòng
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="btn btn-danger btn-sm"
                                                        onClick={() => handleCancelBooking(b.id)}
                                                    >
                                                        Hủy đơn
                                                    </button>
                                                    {b.checkin_date_reached && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline btn-sm"
                                                            onClick={() => handleMarkNoShow(b)}
                                                        >
                                                            <UserX size={15} /> Xác nhận không đến
                                                        </button>
                                                    )}
                                                </>
                                            )}

                                            {b.status === 'checked_in' && (
                                                <button
                                                    type="button"
                                                    className="btn btn-success btn-sm"
                                                    onClick={() => handleCheckout(b)}
                                                >
                                                    <LogOut size={15} />{' '}
                                                    {b.checkout_requested ? 'Xác nhận khách trả phòng sớm' : 'Xác nhận trả phòng'}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            ) : (
                <div style={{ display: 'grid', gap: 16 }}>
                    {rooms.length === 0 ? (
                        <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
                            <h3 style={{ marginTop: 0 }}>Bạn chưa đăng homestay nào</h3>
                            <button
                                className="btn btn-primary"
                                onClick={() => setRoomModal({ open: true, room: null })}
                            >
                                <Plus size={16} /> Đăng homestay đầu tiên
                            </button>
                        </div>
                    ) : (
                        rooms.map((r) => (
                            <div key={r.id} className="booking-card">
                                <img
                                    src={
                                        r.images?.[0] ||
                                        'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=600&q=80'
                                    }
                                    alt={r.title}
                                    className="booking-thumb"
                                    style={{ cursor: 'pointer' }}
                                    onClick={() => onSelectRoom(r.id)}
                                />

                                <div style={{ display: 'grid', gap: 6 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                        <h3
                                            style={{ margin: 0, color: 'var(--navy-950)', cursor: 'pointer' }}
                                            onClick={() => onSelectRoom(r.id)}
                                        >
                                            {r.title}
                                        </h3>
                                        <span className={`badge ${r.is_active ? 'badge-success' : 'badge-warn'}`}>
                                            {r.is_active ? 'Đang mở đặt phòng' : 'Đang tạm ẩn'}
                                        </span>
                                    </div>
                                    <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                                        {r.address} ({r.location})
                                    </div>
                                    <div style={{ fontSize: '0.9rem' }}>
                                        <strong>{(r.units || []).filter((u) => u.is_active).length}</strong> phòng đang mở
                                        {(r.units || []).some((u) => u.is_active) && (
                                            <>
                                                {' '}
                                                · từ <strong style={{ color: 'var(--navy-900)' }}>{formatVND(r.price_per_night)}</strong> / đêm
                                            </>
                                        )}{' '}
                                        · <strong>{r.active_bookings_count || 0}</strong> lượt đặt sắp tới/đang ở
                                    </div>
                                </div>

                                <div className="booking-actions">
                                    <button
                                        type="button"
                                        className="btn btn-outline btn-sm"
                                        onClick={() => setRoomModal({ open: true, room: r })}
                                    >
                                        <Edit3 size={14} /> Chỉnh sửa
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-outline btn-sm"
                                        onClick={() => handleToggleRoom(r.id)}
                                    >
                                        {r.is_active ? <EyeOff size={14} /> : <Eye size={14} />}
                                        {r.is_active ? 'Tạm ẩn phòng' : 'Mở nhận khách'}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-danger btn-sm"
                                        onClick={() => handleDeleteRoom(r.id)}
                                    >
                                        <Trash2 size={14} /> Xóa
                                    </button>
                                </div>

                                <div className="units-panel">
                                    <div className="units-panel-head">
                                        <strong>
                                            <DoorOpen size={15} style={{ verticalAlign: '-2px' }} /> Các phòng trong homestay (
                                            {(r.units || []).length})
                                        </strong>
                                        <button
                                            type="button"
                                            className="btn btn-primary btn-sm"
                                            onClick={() => setUnitModal({ open: true, homestay: r, unit: null })}
                                        >
                                            <Plus size={14} /> Thêm phòng
                                        </button>
                                    </div>

                                    {(r.units || []).length === 0 && (
                                        <div className="alert alert-warn" style={{ marginTop: 10 }}>
                                            Homestay chưa có phòng nào nên khách chưa nhìn thấy và chưa đặt được. Hãy bấm "Thêm phòng".
                                        </div>
                                    )}

                                    {(r.units || []).map((u) => (
                                        <div key={u.id} className={`unit-row${u.is_active ? '' : ' hidden-unit'}`}>
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                    <strong style={{ color: 'var(--navy-950)' }}>{u.name}</strong>
                                                    {!u.is_active ? (
                                                        <span className="badge badge-warn">Đang ẩn</span>
                                                    ) : u.occupied_now ? (
                                                        <span className="badge badge-danger">Đang có khách</span>
                                                    ) : (
                                                        <span className="badge badge-success">Đang trống</span>
                                                    )}
                                                    {(u.booked_ranges || []).length > 0 && (
                                                        <span className="badge badge-navy">{u.booked_ranges.length} lượt đặt sắp tới</span>
                                                    )}
                                                </div>
                                                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 3 }}>
                                                    <strong style={{ color: 'var(--navy-900)' }}>{formatVND(u.price_per_night)}</strong> / đêm ·{' '}
                                                    <Users size={12} style={{ verticalAlign: '-1px' }} /> tối đa {u.max_guests} khách ·{' '}
                                                    {u.bedrooms} phòng ngủ · {u.beds} giường
                                                    {u.amenities?.length > 0 && <> · {u.amenities.join(', ')}</>}
                                                </div>
                                            </div>
                                            <div className="unit-row-actions">
                                                <button
                                                    type="button"
                                                    className="btn btn-outline btn-sm"
                                                    onClick={() => setUnitModal({ open: true, homestay: r, unit: u })}
                                                >
                                                    <Edit3 size={13} /> Sửa
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-outline btn-sm"
                                                    onClick={() => handleToggleUnit(r.id, u.id)}
                                                >
                                                    {u.is_active ? <EyeOff size={13} /> : <Eye size={13} />}
                                                    {u.is_active ? 'Ẩn' : 'Mở'}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-danger btn-sm"
                                                    onClick={() => handleDeleteUnit(r.id, u)}
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {roomModal.open && (
                <RoomFormModal
                    room={roomModal.room}
                    onClose={() => setRoomModal({ open: false, room: null })}
                    onSaved={(saved, isEdit) => {
                        setRoomModal({ open: false, room: null });
                        notify(
                            isEdit ? 'Đã cập nhật homestay!' : 'Đã gửi homestay đi duyệt. Nó sẽ xuất hiện trên trang chủ sau khi admin duyệt.',
                            'success'
                        );
                        loadAll(false);
                        // a brand-new homestay has no rooms yet: jump straight to adding the first one
                        if (!isEdit) setUnitModal({ open: true, homestay: saved, unit: null });
                    }}
                />
            )}

            {unitModal.open && (
                <UnitFormModal
                    homestay={unitModal.homestay}
                    unit={unitModal.unit}
                    onClose={() => setUnitModal({ open: false, homestay: null, unit: null })}
                    onSaved={(_unit, isEdit) => {
                        setUnitModal({ open: false, homestay: null, unit: null });
                        notify(isEdit ? 'Đã cập nhật phòng!' : 'Đã thêm phòng mới!', 'success');
                        loadAll(false);
                    }}
                />
            )}

            {checkInTarget && (
                <CheckInModal
                    booking={checkInTarget}
                    onClose={() => setCheckInTarget(null)}
                    onCheckedIn={(_booking, msg) => {
                        setCheckInTarget(null);
                        notify(msg || 'Nhận phòng thành công!', 'success');
                        loadAll(false);
                    }}
                />
            )}
        </div>
    );
}
