import { useEffect, useState } from 'react';
import { CalendarDays, Coins, ReceiptText } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { formatDateVN, formatVND } from '../utils/format.js';

function paymentStatus(booking) {
    if (booking.deposit_status === 'forfeited') {
        return { label: 'Cọc demo đã giữ lại', className: 'badge-danger' };
    }
    if (booking.deposit_status === 'demo_refunded') {
        return { label: 'Cọc demo đã hoàn', className: 'badge-success' };
    }
    if (booking.deposit_status === 'demo_paid') {
        return { label: 'Đã ghi nhận cọc demo', className: 'badge-success' };
    }
    if (booking.status === 'cancelled') {
        return { label: 'Đã hủy - không phát sinh thanh toán', className: 'badge-danger' };
    }
    return { label: 'Thanh toán khi nhận phòng', className: 'badge-info' };
}

export default function PaymentHistoryPage({ notify }) {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        apiRequest('/api/bookings/mine')
            .then((data) => {
                if (active) {
                    setBookings((data.bookings || []).slice().sort((a, b) => b.created_at.localeCompare(a.created_at)));
                }
            })
            .catch((err) => {
                if (active) notify(err.message, 'error');
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [notify]);

    return (
        <div className="container" style={{ padding: '32px 0 48px' }}>
            <div className="page-header">
                <div>
                    <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <ReceiptText size={27} color="var(--navy-700)" />
                        Lịch sử chuyển khoản &amp; đặt cọc
                    </h1>
                    <p className="page-subtitle">Xem lại phương thức thanh toán và trạng thái cọc theo từng đơn đặt phòng.</p>
                </div>
            </div>

            <div className="alert alert-info" style={{ marginBottom: 20 }}>
                Đây là lịch sử demo. Hệ thống hiện chưa kết nối ngân hàng/cổng thanh toán và không thu tiền thật.
            </div>

            {loading ? (
                <div className="panel" style={{ textAlign: 'center', padding: 48 }}>Đang tải lịch sử thanh toán...</div>
            ) : bookings.length === 0 ? (
                <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
                    <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>Chưa có lịch sử thanh toán</h3>
                    <p style={{ color: 'var(--text-muted)' }}>Thông tin thanh toán sẽ xuất hiện sau khi bạn đặt phòng.</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gap: 14 }}>
                    {bookings.map((booking) => {
                        const status = paymentStatus(booking);
                        const deposit = booking.payment_method === 'deposit_30';
                        const depositAmount = Number(booking.deposit_amount || 0);
                        const remaining = Math.max(0, Number(booking.total_price || 0) - depositAmount);
                        return (
                            <article className="panel" key={booking.id} style={{ padding: 20 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                                    <div>
                                        <h3 style={{ margin: '0 0 6px', color: 'var(--navy-900)' }}>{booking.room_title}</h3>
                                        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                                            {booking.unit_name ? `${booking.unit_name} · ` : ''}{booking.room_location}
                                        </div>
                                    </div>
                                    <span className={`badge ${status.className}`}>{status.label}</span>
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginTop: 16, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                        <CalendarDays size={16} />
                                        {formatDateVN(booking.check_in)} – {formatDateVN(booking.check_out)}
                                    </span>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                        <Coins size={16} />
                                        {deposit ? `Cọc demo: ${formatVND(depositAmount)}` : `Thanh toán tại homestay: ${formatVND(booking.total_price)}`}
                                    </span>
                                </div>
                                <div style={{ borderTop: '1px solid var(--border)', marginTop: 14, paddingTop: 12, display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                                    <span>Tổng đơn: <strong>{formatVND(booking.total_price)}</strong></span>
                                    {deposit && booking.deposit_status !== 'forfeited' && (
                                        <span>Còn lại khi nhận phòng: <strong>{formatVND(remaining)}</strong></span>
                                    )}
                                    <span style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>Mã đặt phòng #{booking.id}</span>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
