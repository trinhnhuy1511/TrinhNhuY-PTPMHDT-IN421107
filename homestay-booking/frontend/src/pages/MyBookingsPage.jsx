import { useEffect, useState } from 'react';
import {
    UserCheck,
    Star,
    MapPin,
    Calendar,
    Clock,
    CheckCircle2,
    XCircle,
    MessageSquarePlus,
    LogOut,
    Coins,
    X,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { BOOKING_STATUS_META, formatDateVN, formatVND } from '../utils/format.js';
import ReviewModal from '../components/ReviewModal.jsx';

export default function MyBookingsPage({ onSelectRoom, notify }) {
    const [bookings, setBookings] = useState([]);
    const [today, setToday] = useState('');
    const [loading, setLoading] = useState(true);
    const [reviewBooking, setReviewBooking] = useState(null);
    const [checkoutTarget, setCheckoutTarget] = useState(null);
    const [checkoutBusy, setCheckoutBusy] = useState(false);

    async function loadBookings(silent = false) {
        if (!silent) setLoading(true);
        try {
            const data = await apiRequest('/api/bookings/mine');
            setBookings(data.bookings || []);
            setToday(data.today || '');
        } catch (err) {
            if (!silent) notify(err.message, 'error');
        } finally {
            if (!silent) setLoading(false);
        }
    }

    useEffect(() => {
        loadBookings();
        // Poll every 15s so the trip flips to "Đã nhận phòng" soon after the host confirms check-in
        const timer = setInterval(() => loadBookings(true), 15000);
        return () => clearInterval(timer);
    }, []);

    async function handleCancel(bookingId) {
        if (!window.confirm('Bạn có chắc muốn hủy đơn đặt phòng này?')) return;
        try {
            await apiRequest(`/api/bookings/${bookingId}/cancel`, { method: 'POST' });
            notify('Đã hủy đơn đặt phòng thành công.', 'success');
            loadBookings();
        } catch (err) {
            notify(err.message, 'error');
        }
    }

    async function confirmCheckout() {
        if (!checkoutTarget) return;
        setCheckoutBusy(true);
        try {
            const data = await apiRequest(`/api/bookings/${checkoutTarget.id}/checkout`, {
                method: 'POST',
            });
            const checkedOutBooking = {
                ...checkoutTarget,
                ...data.booking,
                can_review: true,
            };
            setCheckoutTarget(null);
            if (data.pending) {
                // Early check-out: only a request was sent; host must confirm before refund / review
                notify(data.message, 'success');
                await loadBookings();
                return;
            }
            notify(
                data.early_checkout
                    ? `Trả phòng sớm thành công! Đã hoàn ${formatVND(data.refund_amount)} cho ${data.unused_nights} đêm chưa ở.`
                    : 'Trả phòng thành công! Bạn đã có thể đánh giá homestay.',
                'success'
            );
            await loadBookings();
            setReviewBooking(checkedOutBooking);
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            setCheckoutBusy(false);
        }
    }

    return (
        <div className="container" style={{ paddingBottom: 48 }}>
            <div className="page-header">
                <div>
                    <h1 className="page-title">Chuyến đi của tôi</h1>
                    <p className="page-subtitle">
                        Theo dõi lịch đặt phòng, nhận phòng, trả phòng (hoàn tiền nếu trả sớm) và đánh giá homestay.
                    </p>
                </div>
                {today && (
                    <span className="badge badge-navy">
                        <Clock size={14} /> Hôm nay: {formatDateVN(today)}
                    </span>
                )}
            </div>

            {loading ? (
                <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
                    Đang tải danh sách chuyến đi...
                </div>
            ) : bookings.length === 0 ? (
                <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
                    <h3 style={{ marginTop: 0, color: 'var(--navy-900)' }}>Bạn chưa có chuyến đi nào</h3>
                    <p style={{ color: 'var(--text-muted)' }}>
                        Hãy khám phá các homestay và chọn khoảng ngày phù hợp cho kỳ nghỉ của bạn.
                    </p>
                </div>
            ) : (
                <div style={{ display: 'grid', gap: 16 }}>
                    {bookings.map((b) => {
                        const statusMeta = b.no_show_at
                            ? { label: 'Khách không đến', className: 'badge-danger' }
                            : BOOKING_STATUS_META[b.status] || {
                                label: b.status,
                                className: 'badge-info',
                            };
                        const thumb =
                            b.room_images?.[0] ||
                            'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=600&q=80';

                        const displayPrice = b.final_price !== null && b.final_price !== undefined ? b.final_price : b.total_price;

                        return (
                            <div key={b.id} className="booking-card">
                                <img
                                    src={thumb}
                                    alt={b.room_title}
                                    className="booking-thumb"
                                    style={{ cursor: 'pointer' }}
                                    onClick={() => onSelectRoom(b.room_id)}
                                />

                                <div style={{ display: 'grid', gap: 8 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                        <h3
                                            style={{ margin: 0, color: 'var(--navy-950)', cursor: 'pointer' }}
                                            onClick={() => onSelectRoom(b.room_id)}
                                        >
                                            {b.room_title}{b.unit_name ? ` · ${b.unit_name}` : ''}
                                        </h3>
                                        <span className={`badge ${statusMeta.className}`}>{statusMeta.label}</span>
                                    </div>

                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                            <MapPin size={14} /> {b.room_location}
                                        </span>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                            <Calendar size={14} /> {formatDateVN(b.check_in)} → {formatDateVN(b.check_out)} (
                                            {b.actual_nights !== null && b.actual_nights !== undefined && b.status === 'checked_out'
                                                ? `${b.actual_nights} đêm thực tế`
                                                : `${b.nights} đêm`}
                                            )
                                        </span>
                                        <span>
                                            Thanh toán: <strong style={{ color: 'var(--navy-900)' }}>{formatVND(displayPrice)}</strong>
                                        </span>
                                    </div>

                                    <div className="alert alert-info" style={{ padding: '8px 12px', fontSize: '0.84rem' }}>
                                        {b.payment_method === 'deposit_30'
                                            ? `Đặt cọc demo ${formatVND(b.deposit_amount)} · Còn lại ${formatVND(b.total_price - b.deposit_amount)} khi nhận phòng.`
                                            : `Thanh toán ${formatVND(b.total_price)} tại homestay khi nhận phòng.`}
                                    </div>

                                    {b.deposit_status === 'demo_refunded' && (
                                        <div className="alert alert-success" style={{ padding: '8px 12px', fontSize: '0.84rem' }}>
                                            Đơn đã hủy; khoản cọc demo được ghi nhận là đã hoàn.
                                        </div>
                                    )}

                                    {b.no_show_at && (
                                        <div className="alert alert-danger" style={{ padding: '8px 12px', fontSize: '0.84rem' }}>
                                            Chủ homestay đã xác nhận bạn không đến.
                                            {b.deposit_status === 'forfeited' && ` Khoản cọc demo ${formatVND(b.deposit_amount)} không được hoàn lại.`}
                                        </div>
                                    )}

                                    {b.refund_amount > 0 && (
                                        <div className="alert alert-success" style={{ padding: '8px 12px', fontSize: '0.84rem' }}>
                                            <Coins size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                                            <div>
                                                <strong>Trả phòng sớm:</strong> Đã hoàn lại{' '}
                                                <strong>{formatVND(b.refund_amount)}</strong> cho các ngày chưa ở (lịch dự kiến cũ đến{' '}
                                                {formatDateVN(b.original_check_out)}). Phòng đã mở lại trạng thái trống.
                                            </div>
                                        </div>
                                    )}

                                    {/* Check-in at the front desk: guest just gives name / phone */}
                                    {b.status === 'confirmed' && !b.no_show_at && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
                                            {b.checkin_valid_today ? (
                                                <div className="alert alert-success" style={{ padding: '8px 12px', fontSize: '0.86rem' }}>
                                                    <UserCheck size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                                                    <div>
                                                        <strong>Hôm nay bạn có thể nhận phòng.</strong> Báo với chủ nhà tên{' '}
                                                        <strong>{b.guest_name}</strong>
                                                        {b.guest_phone ? (
                                                            <>
                                                                {' '}hoặc số điện thoại <strong>{b.guest_phone}</strong>
                                                            </>
                                                        ) : null}{' '}
                                                        và mang theo CCCD / hộ chiếu.
                                                    </div>
                                                </div>
                                            ) : !b.checkin_date_reached ? (
                                                <span className="badge badge-warn">
                                                    <Clock size={13} /> Chưa đến ngày nhận phòng ({formatDateVN(b.check_in)})
                                                </span>
                                            ) : (
                                                <span className="badge badge-danger">
                                                    <XCircle size={13} /> Đã quá hạn trả phòng
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {b.status === 'checked_in' && b.checkout_requested && (
                                        <div className="alert alert-info" style={{ padding: '8px 12px', fontSize: '0.86rem' }}>
                                            <Clock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                                            <div>
                                                <strong>Đã gửi yêu cầu trả phòng sớm.</strong> Đang chờ chủ nhà xác nhận. Sau khi chủ nhà
                                                xác nhận, hệ thống sẽ hoàn tiền các đêm chưa ở và bạn có thể viết đánh giá.
                                            </div>
                                        </div>
                                    )}

                                    {/* Review display or rule hint */}
                                    {b.has_review ? (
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
                                                <Star size={14} fill="#f59e0b" color="#f59e0b" /> Đánh giá của bạn ({b.review_rating}/5):
                                            </strong>{' '}
                                            {b.review_comment}
                                        </div>
                                    ) : b.status !== 'checked_out' && b.status !== 'cancelled' && !b.no_show_at ? (
                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>
                                            * Sau khi bấm Trả phòng, bạn có thể viết đánh giá ngay.
                                        </div>
                                    ) : null}
                                </div>

                                <div className="booking-actions">
                                    {b.status === 'checked_in' && !b.checkout_requested && (
                                        <button
                                            type="button"
                                            className="btn btn-success btn-sm"
                                            onClick={() => setCheckoutTarget(b)}
                                        >
                                            <LogOut size={15} />{' '}
                                            {b.early_checkout_preview?.is_early ? 'Yêu cầu trả phòng sớm' : 'Trả phòng'}
                                        </button>
                                    )}

                                    {b.can_review && (
                                        <button
                                            type="button"
                                            className="btn btn-accent btn-sm"
                                            onClick={() => setReviewBooking(b)}
                                        >
                                            <MessageSquarePlus size={15} /> Viết đánh giá
                                        </button>
                                    )}

                                    {b.status === 'confirmed' && !b.no_show_at && (
                                        <button
                                            type="button"
                                            className="btn btn-danger btn-sm"
                                            onClick={() => handleCancel(b.id)}
                                        >
                                            Hủy đặt phòng
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        className="btn btn-outline btn-sm"
                                        onClick={() => onSelectRoom(b.room_id)}
                                    >
                                        Xem phòng
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Confirm Checkout Modal (shows early refund preview!) */}
            {checkoutTarget && (
                <div className="modal-backdrop" onClick={() => !checkoutBusy && setCheckoutTarget(null)}>
                    <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3 className="modal-title">
                                {checkoutTarget.early_checkout_preview?.is_early ? 'Yêu cầu trả phòng sớm' : 'Xác nhận trả phòng'}
                            </h3>
                            <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => !checkoutBusy && setCheckoutTarget(null)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div style={{ display: 'grid', gap: 12, marginBottom: 18 }}>
                            <div style={{ fontWeight: 700, color: 'var(--navy-950)', fontSize: '1.05rem' }}>
                                {checkoutTarget.room_title}
                            </div>
                            <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                                Lịch đã đặt: {formatDateVN(checkoutTarget.check_in)} →{' '}
                                {formatDateVN(checkoutTarget.check_out)} ({checkoutTarget.nights} đêm ·{' '}
                                {formatVND(checkoutTarget.total_price)})
                            </div>

                            {checkoutTarget.early_checkout_preview?.is_early ? (
                                <div className="alert alert-success">
                                    <Coins size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                                    <div>
                                        <strong>Bạn đang trả phòng sớm hơn dự kiến!</strong>
                                        <div style={{ fontSize: '0.86rem', marginTop: 4 }}>
                                            • Số đêm thực tế: <strong>{checkoutTarget.early_checkout_preview.actual_nights} đêm</strong>
                                            <br />• Số đêm chưa ở được hoàn lại:{' '}
                                            <strong>{checkoutTarget.early_checkout_preview.unused_nights} đêm</strong>
                                            <br />• Số tiền hoàn lại:{' '}
                                            <strong>{formatVND(checkoutTarget.early_checkout_preview.refund_amount)}</strong>
                                            <br />• Tiền phòng thực trả:{' '}
                                            <strong>{formatVND(checkoutTarget.early_checkout_preview.final_price)}</strong>
                                            <br />• Yêu cầu sẽ được gửi tới chủ nhà. Khi chủ nhà <strong>xác nhận</strong>, tiền được hoàn
                                            và phòng mới mở lại cho khách khác.
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="alert alert-info">
                                    Xác nhận hoàn tất trả phòng. Sau khi trả phòng, bạn có thể gửi đánh giá cho homestay.
                                </div>
                            )}
                        </div>

                        <div className="modal-actions">
                            <button
                                type="button"
                                className="btn btn-outline"
                                disabled={checkoutBusy}
                                onClick={() => setCheckoutTarget(null)}
                            >
                                Quay lại
                            </button>
                            <button
                                type="button"
                                className="btn btn-success"
                                disabled={checkoutBusy}
                                onClick={confirmCheckout}
                            >
                                <LogOut size={16} />
                                {checkoutBusy
                                    ? 'Đang xử lý...'
                                    : checkoutTarget.early_checkout_preview?.is_early
                                        ? 'Gửi yêu cầu trả phòng sớm'
                                        : 'Xác nhận trả phòng'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {reviewBooking && (
                <ReviewModal
                    booking={reviewBooking}
                    onClose={() => setReviewBooking(null)}
                    onSubmitted={() => {
                        setReviewBooking(null);
                        notify('Cảm ơn bạn đã gửi đánh giá homestay!', 'success');
                        loadBookings();
                    }}
                />
            )}
        </div>
    );
}
