import { useState } from 'react';
import { X, User, Phone, Mail, Shield, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export default function AccountProfileModal({ user, onClose, onUpdated, onOpenChangePassword }) {
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: { name, phone },
      });
      onUpdated(data.user, data.message);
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
          <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <User size={20} color="var(--navy-800)" />
            Thông tin tài khoản
          </h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Đóng">
            <X size={20} />
          </button>
        </div>

        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          <Shield size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            Vai trò hiện tại:{' '}
            <strong>{user?.role === 'host' ? 'Chủ homestay (Admin)' : 'Khách đặt phòng'}</strong>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          <div className="field-group">
            <label className="field-label">
              <Mail size={13} /> Email đăng nhập
            </label>
            <input className="input" value={user?.email || ''} disabled style={{ background: '#f1f5f9' }} />
          </div>

          <div className="field-group">
            <label className="field-label">
              <User size={13} /> Họ và tên
            </label>
            <input
              className="input"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label">
              <Phone size={13} /> Số điện thoại
            </label>
            <input
              className="input"
              placeholder="09xx xxx xxx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
            <button type="button" className="btn btn-outline" onClick={onOpenChangePassword}>
              Đổi mật khẩu
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-outline" onClick={onClose}>
                Đóng
              </button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                <CheckCircle2 size={16} />
                {loading ? 'Đang lưu...' : 'Lưu thông tin'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
