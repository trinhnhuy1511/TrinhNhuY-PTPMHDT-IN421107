import { useState } from 'react';
import { X, LogIn, UserPlus, ShieldCheck, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export default function AuthModal({ onClose, onAuthSuccess, resetToken = '' }) {
  const [mode, setMode] = useState(resetToken ? 'reset' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('guest');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [resetUrl, setResetUrl] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (mode === 'reset' && password !== confirmPassword) {
      setError('Xác nhận mật khẩu mới không khớp.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'forgot') {
        const data = await apiRequest('/api/auth/forgot-password', {
          method: 'POST',
          body: { email },
        });
        setSuccess(data.message);
        setResetUrl(data.reset_url || '');
        return;
      }

      if (mode === 'reset') {
        const data = await apiRequest('/api/auth/reset-password', {
          method: 'POST',
          body: { token: resetToken, password, confirmPassword },
        });
        setSuccess(data.message);
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        const params = new URLSearchParams(window.location.search);
        params.delete('reset_token');
        const query = params.toString();
        window.history.replaceState(
          window.history.state,
          '',
          `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
        );
        return;
      }

      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload = mode === 'login' ? { email, password } : { name, email, password, role, phone };
      const data = await apiRequest(endpoint, { method: 'POST', body: payload });
      onAuthSuccess(data.user, data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const closeModal = () => {
    if (resetToken) {
      const params = new URLSearchParams(window.location.search);
      params.delete('reset_token');
      const query = params.toString();
      window.history.replaceState(
        window.history.state,
        '',
        `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
      );
    }
    onClose();
  };

  const title = {
    login: 'Đăng nhập NavyStay',
    register: 'Tạo tài khoản mới',
    forgot: 'Quên mật khẩu?',
    reset: 'Đặt lại mật khẩu',
  }[mode];

  return (
    <div className="modal-backdrop" onClick={closeModal}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button className="btn btn-ghost btn-sm" onClick={closeModal} aria-label="Đóng">
            <X size={20} />
          </button>
        </div>

        {(mode === 'login' || mode === 'register') ? (
          <div className="tabs" style={{ marginBottom: 16 }}>
            <button
              className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
                setSuccess('');
              }}
            >
              <LogIn size={15} style={{ marginRight: 6, verticalAlign: 'middle' }} />
              Đăng nhập
            </button>
            <button
              className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
                setSuccess('');
              }}
            >
              <UserPlus size={15} style={{ marginRight: 6, verticalAlign: 'middle' }} />
              Đăng ký
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="auth-back-link"
            onClick={() => {
              setMode('login');
              setError('');
              setSuccess('');
            }}
          >
            <ArrowLeft size={15} /> Quay lại đăng nhập
          </button>
        )}

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: 14 }}>
            {error}
          </div>
        )}
        {success && (
          <div className="alert alert-success" style={{ marginBottom: 14 }} role="status">
            {success}
            {resetUrl && (
              <div style={{ marginTop: 8 }}>
                <a href={resetUrl} style={{ fontWeight: 700, wordBreak: 'break-all' }}>
                  Đặt lại mật khẩu ngay
                </a>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          {mode === 'register' && (
            <>
              <div className="field-group">
                <label className="field-label">Bạn tham gia với vai trò</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <button
                    type="button"
                    className={`btn ${role === 'guest' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setRole('guest')}
                  >
                    Khách đặt phòng
                  </button>
                  <button
                    type="button"
                    className={`btn ${role === 'host' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setRole('host')}
                  >
                    Chủ homestay
                  </button>
                </div>
              </div>

              <div className="field-group">
                <label className="field-label">Họ và tên</label>
                <input
                  className="input"
                  required
                  placeholder="Ví dụ: Nguyễn Văn An"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label">Số điện thoại</label>
                <input
                  className="input"
                  placeholder="09xx xxx xxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </>
          )}

          {mode !== 'reset' && (
            <div className="field-group">
              <label className="field-label" htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                className="input"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'reset') && (
            <>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-password">
                  {mode === 'reset' ? 'Mật khẩu mới' : 'Mật khẩu'}
                </label>
                <div className="password-input-wrap">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    className="input"
                    required
                    minLength={6}
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="password-visibility-btn"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              {(mode === 'register' || mode === 'reset') && (
                <p className="auth-helper-text">
                  Mật khẩu cần ít nhất 6 ký tự, gồm chữ in hoa, số và ký tự đặc biệt.
                </p>
              )}
            </>
          )}

          {mode === 'reset' && (
            <div className="field-group">
              <label className="field-label" htmlFor="auth-confirm-password">Xác nhận mật khẩu mới</label>
              <input
                id="auth-confirm-password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                required
                minLength={6}
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          )}

          {mode === 'forgot' && (
            <p className="auth-helper-text">
              Nhập email bạn dùng để đăng ký. Chúng tôi sẽ gửi liên kết đặt lại mật khẩu nếu tài khoản tồn tại.
            </p>
          )}

          {mode === 'login' && (
            <div className="auth-forgot-row">
              <button
                type="button"
                className="auth-link"
                onClick={() => {
                  setMode('forgot');
                  setError('');
                  setSuccess('');
                }}
              >
                Quên mật khẩu?
              </button>
            </div>
          )}

          {(mode !== 'reset' || resetToken) && (
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? 'Đang xử lý...' : {
                login: 'Đăng nhập',
                register: 'Hoàn tất đăng ký',
                forgot: 'Gửi liên kết đặt lại',
                reset: 'Cập nhật mật khẩu',
              }[mode]}
            </button>
          )}
        </form>

        {mode === 'reset' && !resetToken && (
          <div className="alert alert-warn">Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Hãy yêu cầu liên kết mới.</div>
        )}

        <div
          style={{
            marginTop: 16,
            paddingTop: 12,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
          }}
        >
          <ShieldCheck size={16} color="var(--navy-700)" style={{ flexShrink: 0 }} />
          {mode === 'forgot' || mode === 'reset'
            ? 'Liên kết đặt lại mật khẩu chỉ sử dụng được một lần và sẽ hết hạn sau 1 giờ.'
            : 'Thông tin tài khoản và mật khẩu được mã hóa an toàn. Bạn có thể đổi mật khẩu bất kỳ lúc nào sau khi đăng nhập.'}
        </div>
      </div>
    </div>
  );
}
