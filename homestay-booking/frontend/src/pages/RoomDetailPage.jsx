import { useEffect, useState } from 'react';
import {
    ArrowLeft,
    MapPin,
    Star,
    Users,
    BedDouble,
    Bath,
    Check,
    CalendarCheck,
    AlertCircle,
    Phone,
    Search,
    DoorOpen,
    Heart,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { calcNights, formatDateVN, formatVND, getTodayLocal } from '../utils/format.js';
import DateRangePicker from '../components/DateRangePicker.jsx';
import BookingPaymentPage from '../components/BookingPaymentPage.jsx';

export default function RoomDetailPage({
    roomId,
    initialDates = {},
    user,
    onBack,
    onOpenAuth,
    onGoMyBookings,
    isFavorite = false,
    onToggleFavorite,
    notify,
}) {
    const today = getTodayLocal();
    const [room, setRoom] = useState(null);
    const [units, setUnits] = useState([]);
    const [selectedUnitId, setSelectedUnitId] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);

    const [checkIn, setCheckIn] = useState(initialDates.checkIn || '');
    const [checkOut, setCheckOut] = useState(initialDates.checkOut || '');
    const [guestsCount, setGuestsCount] = useState(Number(initialDates.guests || 2));
    const [guestNote, setGuestNote] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [bookingError, setBookingError] = useState('');
    const [createdBooking, setCreatedBooking] = useState(null);
    const [showPayment, setShowPayment] = useState(false);

    // Dates are only sent to the server when both are chosen and valid, so the list of rooms
    // shows which ones are free for exactly those nights (and fit the number of guests).
    const validRange = Boolean(checkIn && checkOut && checkIn < checkOut);

    async function loadDetail({ silent = false } = {}) {
        if (!silent) setLoading(true);
        try {
            const params = new URLSearchParams();
            if (validRange) {
                params.set('check_in', checkIn);
                params.set('check_out', checkOut);
            }
            if (Number(guestsCount) > 0) params.set('guests', String(Number(guestsCount)));
            const qs = params.toString();
            const data = await apiRequest(`/api/rooms/${roomId}${qs ? `?${qs}` : ''}`);
            setRoom(data.room);
            setUnits(data.units || []);
            setReviews(data.reviews || []);
        } catch (err) {
            notify(err.message, 'error');
        } finally {
            if (!silent) setLoading(false);
        }
    }

    // first load of the page
    useEffect(() => {
        loadDetail();
    }, [roomId]);

    // re-check room availability whenever dates / guests change
    useEffect(() => {
        if (!room) return undefined;
        const timer = setTimeout(() => loadDetail({ silent: true }), 250);
        return () => clearTimeout(timer);
    }, [checkIn, checkOut, guestsCount]);

    // keep the selection valid: auto-pick the only free room, drop a room that is no longer free
    useEffect(() => {
        if (units.length === 0) return;
        const current = units.find((u) => u.id === selectedUnitId);
        if (current && !current.available) {
            setSelectedUnitId(null);
            setBookingError('Phòng bạn chọn không còn trống với ngày / số khách này. Vui lòng chọn phòng khác.');
        } else if (!current && units.filter((u) => u.available).length === 1 && units.length === 1) {
            setSelectedUnitId(units[0].id);
        }
    }, [units]);

    const selectedUnit = units.find((u) => u.id === selectedUnitId) || null;
    const nights = calcNights(checkIn, checkOut);
    const totalPrice = selectedUnit ? nights * selectedUnit.price_per_night : 0;
    const availableCount = units.filter((u) => u.available).length;
    const minPrice = units.length ? Math.min(...units.map((u) => u.price_per_night)) : room?.price_per_night;

    async function handleBook(e) {
        e.preventDefault();
        setBookingError('');

        if (!user) {
            onOpenAuth();
            return;
        }
        if (user.role !== 'guest') {
            setBookingError('Bạn đang đăng nhập bằng tài khoản Chủ nhà. Hãy chuyển sang tài khoản Khách để đặt phòng.');
            return;
        }
        if (!selectedUnit) {
            setBookingError('Vui lòng chọn một phòng trong danh sách phòng của homestay.');
            return;
        }
        if (!checkIn || !checkOut) {
            setBookingError('Vui lòng chọn ngày nhận phòng và ngày trả phòng.');
            return;
        }
        if (Number(guestsCount) > selectedUnit.max_guests) {
            setBookingError(`Phòng ${selectedUnit.name} chỉ nhận tối đa ${selectedUnit.max_guests} khách.`);
            return;
        }

        setShowPayment(true);
    }

    async function handleConfirmPayment(paymentMethod) {
        setBookingError('');
        setSubmitting(true);
        try {
            const data = await apiRequest('/api/bookings', {
                method: 'POST',
                body: {
                    room_id: room.id,
                    unit_id: selectedUnit.id,
                    check_in: checkIn,
                    check_out: checkOut,
                    guests_count: Number(guestsCount),
                    guest_note: guestNote,
                    payment_method: paymentMethod,
                },
            });
            setCreatedBooking(data.booking);
            setShowPayment(false);
            notify('Đã xác nhận đặt phòng. Khi đến, báo tên hoặc số điện thoại với chủ nhà.', 'success');
            await loadDetail({ silent: true });
        } catch (err) {
            setBookingError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) {
        return (
            <div className="container" style={{ padding: '48px 20px' }}>
                <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
                    Đang tải thông tin homestay...
                </div>
            </div>
        );
    }

    if (!room) {
        return (
            <div className="container" style={{ padding: '48px 20px' }}>
                <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
                    <p>Không tìm thấy homestay.</p>
                    <button className="btn btn-primary" onClick={onBack}>
                        Quay lại trang chủ
                    </button>
                </div>
            </div>
        );
    }

    if (showPayment && selectedUnit) {
        return (
            <BookingPaymentPage
                room={room}
                unit={selectedUnit}
                checkIn={checkIn}
                checkOut={checkOut}
                guestsCount={guestsCount}
                nights={nights}
                totalPrice={totalPrice}
                error={bookingError}
                submitting={submitting}
                onBack={() => {
                    setShowPayment(false);
                    setBookingError('');
                }}
                onConfirm={handleConfirmPayment}
            />
        );
    }

    const images = room.images?.length
        ? room.images
        : ['https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=600&q=60'];

    return (
        <div className="container" style={{ paddingTop: 24 }}>
            <button className="btn btn-ghost" onClick={onBack} style={{ marginBottom: 14, paddingLeft: 6 }}>
                <ArrowLeft size={18} /> Quay lại danh sách phòng
            </button>

            <div style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                    <h1 className="page-title" style={{ marginBottom: 6 }}>{room.title}</h1>
                    <button
                        type="button"
                        className={`btn ${isFavorite ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => onToggleFavorite?.(room.id)}
                        aria-pressed={isFavorite}
                    >
                        <Heart size={17} fill={isFavorite ? 'currentColor' : 'none'} />
                        {isFavorite ? 'Đã yêu thích' : 'Lưu yêu thích'}
                    </button>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Star size={16} fill="#f59e0b" color="#f59e0b" />
                        <strong>{room.review_count > 0 ? room.avg_rating : 'Mới'}</strong> ({room.review_count} đánh giá)
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <MapPin size={16} color="var(--navy-700)" />
                        {room.address} ({room.location})
                    </span>
                </div>
            </div>

            <div className="gallery-grid">
                <img src={images[0]} alt={room.title} className="gallery-main" />
                <div className="gallery-side">
                    <img src={images[1] || images[0]} alt={room.title} className="gallery-thumb" />
                    <img src={images[2] || images[0]} alt={room.title} className="gallery-thumb" />
                    {images[3] && <img src={images[3]} alt={room.title} className="gallery-thumb" />}
                    {images[4] && <img src={images[4]} alt={room.title} className="gallery-thumb" />}
                </div>
            </div>

            <div className="detail-layout">
                {/* Left column */}
                <div style={{ display: 'grid', gap: 22 }}>
                    <div className="panel">
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: 12,
                                paddingBottom: 16,
                                borderBottom: '1px solid var(--border)',
                            }}
                        >
                            <div>
                                <h3 style={{ margin: '0 0 4px', color: 'var(--navy-950)' }}>
                                    Chủ homestay: {room.host_name}
                                </h3>
                                <div style={{ display: 'flex', gap: 14, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                        <DoorOpen size={15} /> {units.length} phòng để lựa chọn
                                    </span>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                                        <Users size={15} /> Từ {formatVND(minPrice)} / đêm
                                    </span>
                                </div>
                            </div>
                            {room.host_phone && (
                                <span className="badge badge-navy">
                                    <Phone size={13} /> {room.host_phone}
                                </span>
                            )}
                        </div>

                        <p style={{ margin: '16px 0 0', color: 'var(--text-main)', lineHeight: 1.7 }}>
                            {room.description}
                        </p>
                    </div>

                    <div className="panel">
                        <h3 style={{ margin: '0 0 14px', color: 'var(--navy-950)' }}>Tiện nghi chung của homestay</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 10 }}>
                            {(room.amenities || []).map((item) => (
                                <div
                                    key={item}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 8,
                                        padding: '9px 12px',
                                        borderRadius: 10,
                                        background: 'var(--navy-50)',
                                        color: 'var(--navy-900)',
                                        fontSize: '0.88rem',
                                        fontWeight: 600,
                                    }}
                                >
                                    <Check size={16} color="var(--navy-700)" />
                                    {item}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="panel" id="room-list">
                        <h3 style={{ margin: '0 0 6px', color: 'var(--navy-950)' }}>Chọn phòng</h3>
                        <p style={{ margin: '0 0 14px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                            Nhập ngày ở và số khách để xem phòng nào còn trống, rồi bấm chọn phòng bạn muốn đặt.
                        </p>

                        <div className="unit-filter">
                            <div className="field-group">
                                <label className="field-label">Ngày đến</label>
                                <input
                                    type="date"
                                    className="input"
                                    min={today}
                                    value={checkIn}
                                    onChange={(e) => {
                                        setCheckIn(e.target.value);
                                        setBookingError('');
                                    }}
                                />
                            </div>
                            <div className="field-group">
                                <label className="field-label">Ngày đi</label>
                                <input
                                    type="date"
                                    className="input"
                                    min={checkIn || today}
                                    value={checkOut}
                                    onChange={(e) => {
                                        setCheckOut(e.target.value);
                                        setBookingError('');
                                    }}
                                />
                            </div>
                            <div className="field-group">
                                <label className="field-label">Số khách</label>
                                <input
                                    type="number"
                                    min={1}
                                    className="input"
                                    value={guestsCount}
                                    onChange={(e) => setGuestsCount(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="unit-summary">
                            <Search size={15} />
                            {validRange ? (
                                <span>
                                    Từ <strong>{formatDateVN(checkIn)}</strong> đến <strong>{formatDateVN(checkOut)}</strong> ({nights}{' '}
                                    đêm): còn <strong>{availableCount}</strong> / {units.length} phòng trống
                                    {Number(guestsCount) > 0 ? ` cho ${guestsCount} khách` : ''}.
                                </span>
                            ) : (
                                <span>
                                    Chưa chọn ngày: đang hiện tất cả {units.length} phòng. Chọn ngày đến / ngày đi để lọc phòng trống.
                                </span>
                            )}
                        </div>

                        <div style={{ display: 'grid', gap: 14, marginTop: 14 }}>
                            {units.length === 0 && (
                                <p style={{ color: 'var(--text-muted)', margin: 0 }}>Homestay này hiện chưa mở phòng nào.</p>
                            )}
                            {units.map((u) => {
                                const cover = (u.images && u.images[0]) || images[0];
                                const selected = u.id === selectedUnitId;
                                const reasonText =
                                    u.reason === 'occupied'
                                        ? 'Đang có khách'
                                        : u.reason === 'booked'
                                        ? 'Đã có khách ở ngày này'
                                        : u.reason === 'capacity'
                                            ? `Chỉ chứa tối đa ${u.max_guests} khách`
                                            : 'Tạm ngưng nhận khách';
                                return (
                                    <div
                                        key={u.id}
                                        className={`unit-card${selected ? ' selected' : ''}${u.available ? '' : ' unavailable'}`}
                                    >
                                        <img src={cover} alt={u.name} className="unit-cover" />
                                        <div className="unit-body">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                                <h4 style={{ margin: 0, color: 'var(--navy-950)', fontSize: '1.02rem' }}>{u.name}</h4>
                                                {u.available ? (
                                                    <span className="badge badge-success">
                                                        <Check size={12} /> {validRange ? 'Còn trống' : 'Đang nhận khách'}
                                                    </span>
                                                ) : (
                                                    <span className="badge badge-danger">{reasonText}</span>
                                                )}
                                            </div>
                                            {u.description && (
                                                <p style={{ margin: '6px 0 8px', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                                                    {u.description}
                                                </p>
                                            )}
                                            <div className="unit-facts">
                                                <span><Users size={14} /> Tối đa {u.max_guests} khách</span>
                                                <span><BedDouble size={14} /> {u.bedrooms} phòng ngủ · {u.beds} giường</span>
                                                <span><Bath size={14} /> {u.bathrooms} phòng tắm</span>
                                            </div>
                                            {u.amenities?.length > 0 && (
                                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                                                    {u.amenities.map((a) => (
                                                        <span key={a} className="badge badge-navy">{a}</span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                        <div className="unit-action">
                                            <div>
                                                <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--navy-900)' }}>
                                                    {formatVND(u.price_per_night)}
                                                </span>
                                                <span className="price-unit"> / đêm</span>
                                            </div>
                                            {validRange && u.available && (
                                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                                    {nights} đêm: {formatVND(nights * u.price_per_night)}
                                                </div>
                                            )}
                                            <button
                                                type="button"
                                                className={selected ? 'btn btn-success btn-sm' : 'btn btn-primary btn-sm'}
                                                disabled={!u.available}
                                                onClick={() => {
                                                    setSelectedUnitId(u.id);
                                                    setBookingError('');
                                                }}
                                            >
                                                {selected ? 'Đã chọn' : 'Chọn phòng này'}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="panel">
                        <h3 style={{ margin: '0 0 6px', color: 'var(--navy-950)' }}>
                            {selectedUnit ? `Lịch của ${selectedUnit.name}` : 'Lịch phòng'}
                        </h3>
                        {selectedUnit ? (
                            <>
                                <p style={{ margin: '0 0 14px', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                                    Các ngày màu đỏ là ngày phòng này đã có khách đặt. Mỗi phòng có lịch riêng và không bao giờ bị đặt trùng ngày.
                                </p>
                                <DateRangePicker
                                    key={selectedUnit.id}
                                    bookedRanges={selectedUnit.booked_ranges || []}
                                    checkIn={checkIn}
                                    checkOut={checkOut}
                                    onChange={(newIn, newOut) => {
                                        setCheckIn(newIn);
                                        setCheckOut(newOut);
                                        setBookingError('');
                                    }}
                                    onConflictWarning={(msg) => setBookingError(msg)}
                                />
                                {(selectedUnit.booked_ranges || []).length > 0 && (
                                    <div style={{ marginTop: 14 }}>
                                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--navy-800)', marginBottom: 6 }}>
                                            Các khoảng ngày đã được đặt sắp tới:
                                        </div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                            {selectedUnit.booked_ranges.map((b, i) => (
                                                <span key={i} className="badge badge-danger">
                                                    {formatDateVN(b.check_in)} → {formatDateVN(b.check_out)}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </>
                        ) : (
                            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                                Hãy chọn một phòng ở trên để xem lịch trống chi tiết của phòng đó.
                            </p>
                        )}
                    </div>

                    <div className="panel">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                            <h3 style={{ margin: 0, color: 'var(--navy-950)' }}>
                                Đánh giá từ khách đã trả phòng ({reviews.length})
                            </h3>
                            {room.review_count > 0 && (
                                <span className="badge badge-warn">
                                    <Star size={13} fill="#f59e0b" color="#f59e0b" /> {room.avg_rating} / 5.0
                                </span>
                            )}
                        </div>

                        {reviews.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                                Chưa có đánh giá nào. Chỉ khách đã trả phòng mới có thể viết đánh giá.
                            </p>
                        ) : (
                            <div style={{ display: 'grid', gap: 14 }}>
                                {reviews.map((rv) => (
                                    <div
                                        key={rv.id}
                                        style={{
                                            padding: 14,
                                            borderRadius: 12,
                                            background: 'var(--bg-page)',
                                            border: '1px solid var(--border)',
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                            <strong style={{ color: 'var(--navy-900)' }}>{rv.guest_name}</strong>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700 }}>
                                                <Star size={14} fill="#f59e0b" color="#f59e0b" /> {rv.rating}/5
                                            </span>
                                        </div>
                                        <p style={{ margin: '0 0 6px', fontSize: '0.92rem' }}>{rv.comment}</p>
                                        <div style={{ fontSize: '0.78rem', color: 'var(--text-light)' }}>
                                            {rv.unit_name ? `${rv.unit_name} · ` : ''}Lưu trú: {formatDateVN(rv.check_in)} → {formatDateVN(rv.check_out)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right column: Booking Card */}
                <aside className="panel booking-panel-aside">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 }}>
                        <div>
                            {!selectedUnit && <span className="price-unit">Từ </span>}
                            <span style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--navy-900)' }}>
                                {formatVND(selectedUnit ? selectedUnit.price_per_night : minPrice)}
                            </span>
                            <span className="price-unit"> / đêm</span>
                        </div>
                        <span className="badge badge-navy">{selectedUnit ? selectedUnit.name : `${units.length} phòng`}</span>
                    </div>

                    {createdBooking ? (
                        <div style={{ display: 'grid', gap: 14 }}>
                            <div className="alert alert-success">
                                <CalendarCheck size={20} style={{ flexShrink: 0 }} />
                                <div>
                                    <strong>Đặt phòng đã được xác nhận!</strong>
                                    <div style={{ fontSize: '0.84rem', marginTop: 2 }}>
                                        {createdBooking.unit_name ? `${createdBooking.unit_name}: ` : 'Lịch phòng '}từ {formatDateVN(createdBooking.check_in)} đến{' '}
                                        {formatDateVN(createdBooking.check_out)} đã được giữ riêng cho bạn.
                                    </div>
                                </div>
                            </div>

                            <div className="payment-confirmation-card">
                                <strong>
                                    {createdBooking.payment_method === 'deposit_30'
                                        ? 'Đã chọn đặt cọc 30% (demo)'
                                        : 'Thanh toán khi nhận phòng'}
                                </strong>
                                {createdBooking.payment_method === 'deposit_30' ? (
                                    <span>
                                        Cọc {formatVND(createdBooking.deposit_amount)} · Còn lại{' '}
                                        {formatVND(createdBooking.total_price - createdBooking.deposit_amount)} khi nhận phòng.
                                        Đây là bản demo, chưa thu tiền thật.
                                    </span>
                                ) : (
                                    <span>Thanh toán {formatVND(createdBooking.total_price)} tại homestay khi nhận phòng.</span>
                                )}
                            </div>

                            {createdBooking.payment_method === 'deposit_30' && (
                                <div className="alert alert-warn">
                                    Nếu khách không đến, chủ homestay có thể xác nhận vắng mặt và khoản cọc demo sẽ không được hoàn lại.
                                </div>
                            )}

                            <div
                                style={{
                                    background: 'var(--navy-50)',
                                    border: '1px solid var(--border)',
                                    borderRadius: 12,
                                    padding: 16,
                                    textAlign: 'center',
                                }}
                            >
                                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--navy-800)', marginBottom: 8 }}>
                                    CÁCH NHẬN PHÒNG
                                </div>
                                <div style={{ fontSize: '0.92rem', color: 'var(--navy-950)' }}>
                                    Ngày nhận phòng <strong>{formatDateVN(createdBooking.check_in)}</strong>, báo với chủ nhà tên{' '}
                                    <strong>{createdBooking.guest_name}</strong>
                                    {createdBooking.guest_phone ? (
                                        <>
                                            {' '}hoặc số điện thoại <strong>{createdBooking.guest_phone}</strong>
                                        </>
                                    ) : null}
                                    .
                                </div>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '10px 0 0' }}>
                                    Vui lòng mang theo CCCD / hộ chiếu. Chỉ nhận phòng được từ ngày đến.
                                </p>
                            </div>

                            <button type="button" className="btn btn-primary" onClick={onGoMyBookings}>
                                Xem trong Chuyến đi của tôi
                            </button>
                            <button
                                type="button"
                                className="btn btn-outline"
                                onClick={() => {
                                    setCreatedBooking(null);
                                    setCheckIn('');
                                    setCheckOut('');
                                }}
                            >
                                Đặt thêm khoảng ngày khác
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleBook} style={{ display: 'grid', gap: 14 }}>
                            {selectedUnit ? (
                                <div className="selected-room-box">
                                    <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>{selectedUnit.name}</div>
                                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 2 }}>
                                        {checkIn && checkOut
                                            ? `${formatDateVN(checkIn)} → ${formatDateVN(checkOut)}`
                                            : 'Chọn ngày ở phần "Chọn phòng" bên trái'}
                                    </div>
                                    <a href="#room-list" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                                        Đổi phòng / đổi ngày
                                    </a>
                                </div>
                            ) : (
                                <div className="selected-room-box empty">
                                    <DoorOpen size={18} /> Chưa chọn phòng. Hãy chọn một phòng trong danh sách bên trái.
                                </div>
                            )}

                            <div className="field-group">
                                <label className="field-label">
                                    Số khách{selectedUnit ? ` (tối đa ${selectedUnit.max_guests})` : ''}
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    max={selectedUnit ? selectedUnit.max_guests : undefined}
                                    className="input"
                                    value={guestsCount}
                                    onChange={(e) => setGuestsCount(e.target.value)}
                                />
                            </div>

                            <div className="field-group">
                                <label className="field-label">Ghi chú cho chủ homestay</label>
                                <textarea
                                    className="textarea"
                                    rows={2}
                                    placeholder="Giờ dự kiến đến, yêu cầu thêm..."
                                    value={guestNote}
                                    onChange={(e) => setGuestNote(e.target.value)}
                                />
                            </div>

                            {bookingError && (
                                <div className="alert alert-danger">
                                    <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                                    <div>{bookingError}</div>
                                </div>
                            )}

                            {selectedUnit && nights > 0 && (
                                <div
                                    style={{
                                        background: 'var(--navy-50)',
                                        borderRadius: 12,
                                        padding: 14,
                                        display: 'grid',
                                        gap: 8,
                                        fontSize: '0.92rem',
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span>
                                            {formatVND(selectedUnit.price_per_night)} × {nights} đêm
                                        </span>
                                        <strong>{formatVND(totalPrice)}</strong>
                                    </div>
                                    <div
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            paddingTop: 8,
                                            borderTop: '1px solid var(--border-strong)',
                                            fontSize: '1.05rem',
                                            color: 'var(--navy-900)',
                                        }}
                                    >
                                        <strong>Tổng thanh toán</strong>
                                        <strong>{formatVND(totalPrice)}</strong>
                                    </div>
                                </div>
                            )}

                            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                                {submitting
                                    ? 'Đang xác nhận đặt phòng...'
                                    : user
                                        ? 'Xác nhận đặt phòng'
                                        : 'Đăng nhập để đặt phòng'}
                            </button>

                            <div style={{ fontSize: '0.8rem', color: 'var(--text-light)', textAlign: 'center' }}>
                                Nhận phòng bằng tên / số điện thoại · Chỉ nhận phòng được từ ngày đến
                            </div>
                        </form>
                    )}
                </aside>
            </div>
        </div>
    );
}
