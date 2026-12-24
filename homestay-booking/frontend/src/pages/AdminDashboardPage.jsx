import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, Building2, Eye, EyeOff, Lock, RefreshCw, Search, Trash2, Unlock, Users } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { formatVND } from '../utils/format.js';

export default function AdminDashboardPage({ notify }) {
    const [tab, setTab] = useState('overview');
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ users: 0, homestays: 0, bookings: 0 });
    const [revenue, setRevenue] = useState([]);
    const [users, setUsers] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [query, setQuery] = useState('');

    const loadAll = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        try {
            const [statsData, usersData, roomsData, reviewsData] = await Promise.all([
                apiRequest('/api/admin/stats'),
                apiRequest('/api/admin/users'),
                apiRequest('/api/admin/rooms'),
                apiRequest('/api/admin/reviews'),
            ]);
            setStats(statsData.stats || { users: 0, homestays: 0, bookings: 0 });
            setRevenue(statsData.revenue_by_month || []);
            setUsers(usersData.users || []);
            setRooms(roomsData.rooms || []);
            setReviews(reviewsData.reviews || []);
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            if (!silent) setLoading(false);
        }
    }, [notify]);

    useEffect(() => {
        loadAll();
        const timer = setInterval(() => loadAll(true), 30000);
        return () => clearInterval(timer);
    }, [loadAll]);

    const filteredUsers = useMemo(() => users.filter((u) =>
        `${u.name} ${u.email} ${u.role}`.toLowerCase().includes(query.toLowerCase())
    ), [users, query]);
    const filteredRooms = useMemo(() => rooms.filter((r) =>
        `${r.title} ${r.location} ${r.host_name}`.toLowerCase().includes(query.toLowerCase())
    ), [rooms, query]);
    const filteredReviews = useMemo(() => reviews.filter((r) =>
        `${r.comment} ${r.guest_name} ${r.room_title}`.toLowerCase().includes(query.toLowerCase())
    ), [reviews, query]);

    async function toggleUser(user) {
        try {
            const result = await apiRequest(`/api/admin/users/${user.id}/toggle`, { method: 'PATCH' });
            notify(result.is_active ? 'Đã mở khóa tài khoản.' : 'Đã khóa tài khoản.', 'success');
            loadAll(true);
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    async function approveRoom(room, status) {
        try {
            await apiRequest(`/api/admin/rooms/${room.id}/approval`, { method: 'PATCH', body: { status } });
            notify(status === 'approved' ? 'Đã duyệt homestay. Homestay đã xuất hiện trên trang chủ.' : 'Đã từ chối homestay.', 'success');
            loadAll(true);
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    async function toggleReview(review) {
        try {
            const hidden = !Boolean(review.is_hidden);
            await apiRequest(`/api/admin/reviews/${review.id}/visibility`, { method: 'PATCH', body: { hidden } });
            notify(hidden ? 'Đã ẩn đánh giá.' : 'Đã hiển thị lại đánh giá.', 'success');
            loadAll(true);
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    async function deleteReview(review) {
        if (!window.confirm('Xóa đánh giá này khỏi hệ thống?')) return;
        try {
            await apiRequest(`/api/admin/reviews/${review.id}`, { method: 'DELETE' });
            notify('Đã xóa đánh giá.', 'success');
            loadAll(true);
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    const pendingCount = rooms.filter((room) => room.approval_status === 'pending').length;
    const highestRevenue = Math.max(...revenue.map((item) => item.revenue), 1);

    return (
        <div className="container" style={{ paddingBottom: 56 }}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Bảng điều khiển Quản trị</h1>
                    <p className="page-subtitle">Quản lý tài khoản, duyệt homestay, đánh giá và thống kê hệ thống.</p>
                </div>
                <button type="button" className="btn btn-outline" onClick={() => loadAll(false)}>
                    <RefreshCw size={16} /> Làm mới
                </button>
            </div>

            <div className="tabs" style={{ marginBottom: 18, overflowX: 'auto' }}>
                {[
                    ['overview', 'Tổng quan', BarChart3],
                    ['users', 'Người dùng', Users],
                    ['rooms', `Duyệt homestay${pendingCount ? ` (${pendingCount})` : ''}`, Building2],
                    ['reviews', 'Đánh giá', Eye],
                ].map(([id, label, Icon]) => (
                    <button key={id} type="button" className={`tab-btn ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>
                        <Icon size={15} /> {label}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>Đang tải dữ liệu...</div>
            ) : tab === 'overview' ? (
                <>
                    <div className="stat-grid">
                        <div className="stat-card"><Users size={22} /><span>Tài khoản người dùng</span><strong>{stats.users}</strong></div>
                        <div className="stat-card"><Building2 size={22} /><span>Homestay</span><strong>{stats.homestays}</strong></div>
                        <div className="stat-card"><BarChart3 size={22} /><span>Đơn đặt phòng</span><strong>{stats.bookings}</strong></div>
                    </div>
                    <div className="card" style={{ padding: 20, marginTop: 18 }}>
                        <h3 style={{ marginTop: 0 }}>Doanh thu 6 tháng gần nhất</h3>
                        <div style={{ display: 'grid', gap: 10 }}>
                            {revenue.map((item) => (
                                <div key={item.month} style={{ display: 'grid', gridTemplateColumns: '90px 1fr 130px', alignItems: 'center', gap: 12 }}>
                                    <strong>{item.month}</strong>
                                    <div style={{ height: 10, background: 'var(--navy-100)', borderRadius: 999, overflow: 'hidden' }}>
                                        <div style={{ width: `${(item.revenue / highestRevenue) * 100}%`, height: '100%', background: 'var(--navy-600)', borderRadius: 999 }} />
                                    </div>
                                    <span style={{ textAlign: 'right', fontWeight: 700 }}>{formatVND(item.revenue)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            ) : (
                <>
                    <div className="card" style={{ padding: 12, marginBottom: 14 }}>
                        <div className="search-row">
                            <Search size={16} />
                            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm kiếm..." />
                        </div>
                    </div>

                    {tab === 'users' && (
                        <div className="card table-wrap">
                            <table className="table">
                                <thead><tr><th>Người dùng</th><th>Vai trò</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                                <tbody>
                                    {filteredUsers.map((u) => (
                                        <tr key={u.id}>
                                            <td><strong>{u.name}</strong><div className="text-muted">{u.email}</div></td>
                                            <td><span className={`role-chip ${u.role === 'host' ? 'host' : ''}`}>{u.role === 'admin' ? 'Quản trị viên' : u.role === 'host' ? 'Chủ nhà' : 'Khách'}</span></td>
                                            <td>{u.is_active ? <span className="badge badge-success">Đang hoạt động</span> : <span className="badge badge-danger">Đã khóa</span>}</td>
                                            <td>
                                                {u.role !== 'admin' && (
                                                    <button type="button" className={`btn btn-sm ${u.is_active ? 'btn-outline' : 'btn-primary'}`} onClick={() => toggleUser(u)}>
                                                        {u.is_active ? <Lock size={14} /> : <Unlock size={14} />}
                                                        {u.is_active ? 'Khóa' : 'Mở khóa'}
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {tab === 'rooms' && (
                        <div style={{ display: 'grid', gap: 12 }}>
                            {filteredRooms.map((room) => (
                                <div className="card" key={room.id} style={{ padding: 16, display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                                    <div>
                                        <h3 style={{ margin: '0 0 4px' }}>{room.title}</h3>
                                        <div className="text-muted">{room.location} · Chủ nhà: {room.host_name}</div>
                                        <div style={{ marginTop: 8 }}>
                                            {room.approval_status === 'pending' ? <span className="badge badge-warning">Chờ duyệt</span> :
                                             room.approval_status === 'approved' ? <span className="badge badge-success">Đã duyệt</span> :
                                             <span className="badge badge-danger">Đã từ chối</span>}
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                        {room.approval_status !== 'approved' && (
                                            <button type="button" className="btn btn-primary btn-sm" onClick={() => approveRoom(room, 'approved')}><Eye size={14} /> Duyệt</button>
                                        )}
                                        {room.approval_status !== 'rejected' && (
                                            <button type="button" className="btn btn-outline btn-sm" onClick={() => approveRoom(room, 'rejected')}>Từ chối</button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {tab === 'reviews' && (
                        <div style={{ display: 'grid', gap: 12 }}>
                            {filteredReviews.map((review) => (
                                <div className="card" key={review.id} style={{ padding: 16 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
                                        <div>
                                            <strong>{review.guest_name}</strong>
                                            <span className="text-muted"> · {review.room_title} · {'★'.repeat(review.rating)}</span>
                                            <p style={{ margin: '8px 0 0' }}>{review.comment}</p>
                                            {review.is_hidden ? <span className="badge badge-danger" style={{ marginTop: 8 }}>Đang ẩn</span> : <span className="badge badge-success" style={{ marginTop: 8 }}>Đang hiển thị</span>}
                                        </div>
                                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                            <button type="button" className="btn btn-outline btn-sm" onClick={() => toggleReview(review)}>
                                                {review.is_hidden ? <Eye size={14} /> : <EyeOff size={14} />}
                                                {review.is_hidden ? 'Hiện lại' : 'Ẩn'}
                                            </button>
                                            <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteReview(review)}>
                                                <Trash2 size={14} /> Xóa
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
