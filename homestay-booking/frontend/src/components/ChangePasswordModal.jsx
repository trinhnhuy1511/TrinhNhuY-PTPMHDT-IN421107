import { useState } from 'react';
import { KeyRound, X } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export default function ChangePasswordModal({ onClose, onSuccess }) {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');
        setLoading(true);
        try {
            const data = await apiRequest('/api/auth/change-password', {
                method: 'POST',
                body: {
                    current_password: currentPassword,
                    new_password: newPassword,
                    confirm_password: confirmPassword,
                },
            });
            onSuccess(data.message || 'Đổi mật khẩu thành công.');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal-card" onClick={(event) => event.stopPropagation()}>
                <div className="modal-header">
                    <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <KeyRound size={20} color="var(--navy-800)" />
                        Đổi mật khẩu
                    </h3>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Đóng">
                        <X size={20} />
                    </button>
                </div>

                {error && <div className="alert alert-danger" style={{ marginBottom: 14 }}>{error}</div>}

                <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
                    <div className="field-group">
                        <label className="field-label" htmlFor="current-password">Mật khẩu hiện tại</label>
                        <input
                            id="current-password"
                            className="input"
                            type="password"
                            autoComplete="current-password"
                            required
                            value={currentPassword}
                            onChange={(event) => setCurrentPassword(event.target.value)}
                        />
                    </div>
                    <div className="field-group">
                        <label className="field-label" htmlFor="new-password">Mật khẩu mới</label>
                        <input
                            id="new-password"
                            className="input"
                            type="password"
                            autoComplete="new-password"
                            required
                            value={newPassword}
                            onChange={(event) => setNewPassword(event.target.value)}
                        />
                    </div>
                    <div className="field-group">
                        <label className="field-label" htmlFor="confirm-password">Xác nhận mật khẩu mới</label>
                        <input
                            id="confirm-password"
                            className="input"
                            type="password"
                            autoComplete="new-password"
                            required
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                        />
                    </div>
                    <p className="text-muted" style={{ margin: 0, fontSize: '0.82rem' }}>
                        Mật khẩu mới cần ít nhất 6 ký tự, gồm chữ hoa, chữ số và ký tự đặc biệt.
                    </p>
                    <div className="modal-actions">
                        <button type="button" className="btn btn-outline" onClick={onClose}>Hủy</button>
                        <button type="submit" className="btn btn-primary" disabled={loading}>
                            {loading ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
