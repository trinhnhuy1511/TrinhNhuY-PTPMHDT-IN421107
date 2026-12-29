import { useState } from 'react';
import { X, LogIn, AlertTriangle, User, Phone, Calendar, Home } from 'lucide-react';
import { formatDateVN, formatVND } from '../../../utils/format.js';
import useHostManagement from '../hooks/useHostManagement.js';

/**
 * Front-desk check-in confirmation.
 * The host finds the booking by guest name / phone (no check-in code), checks the guest's ID,
 * then confirms here.
 */
export default function CheckInModal({ booking, onClose, onCheckedIn }) {
    const { checkIn } = useHostManagement();
    const [idVerified, setIdVerified] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    async function handleConfirm() {
        setError('');
        setLoading(true);
        try {
            const data = await checkIn(booking.id);
            onCheckedIn(data.booking, data.message);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    const rowStyle = { display: 'flex', alignItems: 'center', gap: 8 };

    return (
        <div className="modal-backdrop" onClick={() => !loading && onClose()}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="modal-title">Xác nhận nhận phòng</h3>
                    <button className="btn btn-ghost btn-sm" onClick={onClose} disabled={loading}>
                        <X size={20} />
                    </button>
                </div>

                <div
                    style={{
                        background: 'var(--navy-50)',
                        border: '1px solid var(--border)',
                        borderRadius: 12,
                        padding: 14,
                        marginBottom: 16,
                        fontSize: '0.9rem',
                        display: 'grid',
                        gap: 8,
                    }}
                >
                    <div style={rowStyle}>
                        <Home size={15} />{' '}
                        <strong>
                            {booking.room_title}
                            {booking.unit_name ? ` · ${booking.unit_name}` : ''}
                        </strong>
                    </div>
                    <div style={rowStyle}>
                        <User size={15} /> {booking.guest_name}
                    </div>
                    <div style={rowStyle}>
                        <Phone size={15} /> {booking.guest_phone || 'Chưa có số điện thoại'}
                    </div>
                    <div style={rowStyle}>
                        <Calendar size={15} /> {formatDateVN(booking.check_in)} → {formatDateVN(booking.check_out)} (
                        {booking.nights} đêm · {booking.guests_count} khách)
                    </div>
                    <div>
                        <strong>Tổng tiền:</strong> {formatVND(booking.total_price)}
                    </div>
                    {booking.guest_note && (
                        <div style={{ color: 'var(--text-muted)' }}>Ghi chú: “{booking.guest_note}”</div>
                    )}
                </div>

                <label
                    style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        marginBottom: 16,
                        fontSize: '0.9rem',
                        cursor: 'pointer',
                    }}
                >
                    <input
                        type="checkbox"
                        checked={idVerified}
                        onChange={(e) => setIdVerified(e.target.checked)}
                        style={{ marginTop: 3 }}
                    />
                    <span>
                        Đã đối chiếu <strong>CCCD / hộ chiếu</strong> của khách với thông tin đặt phòng.
                    </span>
                </label>

                {error && (
                    <div className="alert alert-danger" style={{ marginBottom: 14 }}>
                        <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                        <div>{error}</div>
                    </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                    <button type="button" className="btn btn-outline" onClick={onClose} disabled={loading}>
                        Đóng
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        disabled={loading || !idVerified}
                        onClick={handleConfirm}
                    >
                        <LogIn size={16} />
                        {loading ? 'Đang xử lý...' : 'Xác nhận cho nhận phòng'}
                    </button>
                </div>
            </div>
        </div>
    );
}
