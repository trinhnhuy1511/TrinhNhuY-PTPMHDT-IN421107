import { useState } from 'react';
import { X, Star } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { formatDateVN } from '../utils/format.js';

export default function ReviewModal({ booking, onClose, onSubmitted }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/reviews', {
        method: 'POST',
        body: {
          booking_id: booking.id,
          rating,
          comment,
        },
      });
      onSubmitted(data.review);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Đánh giá trải nghiệm lưu trú</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          <div>
            <strong>{booking.room_title}</strong>
            <div style={{ fontSize: '0.82rem', marginTop: 2 }}>
              Thời gian ở: {formatDateVN(booking.check_in)} → {formatDateVN(booking.check_out)} (Đã trả phòng)
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
          <div className="field-group">
            <label className="field-label">Mức độ hài lòng ({rating}/5 sao)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  style={{
                    background: star <= rating ? 'var(--gold-50)' : '#fff',
                    border: star <= rating ? '1.5px solid var(--gold-500)' : '1px solid var(--border)',
                    borderRadius: 10,
                    padding: '8px 12px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Star
                    size={20}
                    fill={star <= rating ? '#f59e0b' : 'none'}
                    color={star <= rating ? '#f59e0b' : '#94a3b8'}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Nhận xét của bạn</label>
            <textarea
              className="textarea"
              rows={4}
              required
              minLength={5}
              placeholder="Chia sẻ cảm nhận về độ sạch sẽ, vị trí, tiện nghi và sự hỗ trợ của chủ nhà..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Đóng
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Đang gửi...' : 'Gửi đánh giá'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
