"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, LogIn, ShieldCheck, UserPlus, X } from "lucide-react";
import { authAction } from "../actions/auth.actions.js";

const INITIAL_STATE = { mode: "", error: "", success: "", authenticated: false };

function clearResetToken() {
  const url = new URL(window.location.href);
  url.searchParams.delete("reset_token");
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}

export default function AuthModalClient({ onClose, onAuthSuccess, resetToken = "" }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(authAction, INITIAL_STATE);
  const [mode, setMode] = useState(resetToken ? "reset" : "login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("guest");
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (state.authenticated && state.user) {
      router.refresh();
      onAuthSuccess(state.user);
      return;
    }
    if (state.resetComplete) {
      setMode("login");
      setPassword("");
      setConfirmPassword("");
      setNotice(state.success);
      clearResetToken();
    }
  }, [state, router, onAuthSuccess]);

  function closeModal() {
    if (resetToken) clearResetToken();
    onClose();
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setNotice("");
  }

  const title = {
    login: "Đăng nhập NavyStay",
    register: "Tạo tài khoản mới",
    forgot: "Quên mật khẩu?",
    reset: "Đặt lại mật khẩu",
  }[mode];

  return (
    <div className="modal-backdrop" onClick={closeModal}>
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={closeModal} aria-label="Đóng">
            <X size={20} />
          </button>
        </div>

        {(mode === "login" || mode === "register") ? (
          <div className="tabs" style={{ marginBottom: 16 }}>
            <button type="button" className={`tab-btn ${mode === "login" ? "active" : ""}`} onClick={() => changeMode("login")}>
              <LogIn size={15} style={{ marginRight: 6, verticalAlign: "middle" }} />
              Đăng nhập
            </button>
            <button type="button" className={`tab-btn ${mode === "register" ? "active" : ""}`} onClick={() => changeMode("register")}>
              <UserPlus size={15} style={{ marginRight: 6, verticalAlign: "middle" }} />
              Đăng ký
            </button>
          </div>
        ) : (
          <button type="button" className="auth-back-link" onClick={() => changeMode("login")}>
            <ArrowLeft size={15} /> Quay lại đăng nhập
          </button>
        )}

        {state.mode === mode && state.error && (
          <div className="alert alert-danger" style={{ marginBottom: 14 }} role="alert">{state.error}</div>
        )}
        {notice && <div className="alert alert-success" style={{ marginBottom: 14 }} role="status">{notice}</div>}
        {state.mode === mode && state.success && !state.resetComplete && (
          <div className="alert alert-success" style={{ marginBottom: 14 }} role="status">
            {state.success}
            {state.resetUrl && (
              <div style={{ marginTop: 8 }}>
                <a href={state.resetUrl} style={{ fontWeight: 700, wordBreak: "break-all" }}>
                  Đặt lại mật khẩu ngay
                </a>
              </div>
            )}
          </div>
        )}

        <form action={formAction} style={{ display: "grid", gap: 14 }}>
          <input type="hidden" name="mode" value={mode} />
          {mode === "reset" && <input type="hidden" name="token" value={resetToken} />}
          {mode === "register" && <input type="hidden" name="role" value={role} />}

          {mode === "register" && (
            <>
              <div className="field-group">
                <label className="field-label">Bạn tham gia với vai trò</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <button type="button" className={`btn ${role === "guest" ? "btn-primary" : "btn-outline"}`} onClick={() => setRole("guest")}>
                    Khách đặt phòng
                  </button>
                  <button type="button" className={`btn ${role === "host" ? "btn-primary" : "btn-outline"}`} onClick={() => setRole("host")}>
                    Chủ homestay
                  </button>
                </div>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-name">Họ và tên</label>
                <input
                  id="auth-name"
                  name="name"
                  className="input"
                  required
                  minLength={2}
                  placeholder="Ví dụ: Nguyễn Văn An"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-phone">Số điện thoại</label>
                <input
                  id="auth-phone"
                  name="phone"
                  className="input"
                  placeholder="09xx xxx xxx"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </div>
            </>
          )}

          {mode !== "reset" && (
            <div className="field-group">
              <label className="field-label" htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                className="input"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
          )}

          {(mode === "login" || mode === "register" || mode === "reset") && (
            <>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-password">
                  {mode === "reset" ? "Mật khẩu mới" : "Mật khẩu"}
                </label>
                <div className="password-input-wrap">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    className="input"
                    required
                    minLength={6}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    className="password-visibility-btn"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              {(mode === "register" || mode === "reset") && (
                <p className="auth-helper-text">
                  Mật khẩu cần ít nhất 6 ký tự, gồm chữ in hoa, số và ký tự đặc biệt.
                </p>
              )}
            </>
          )}

          {mode === "reset" && (
            <div className="field-group">
              <label className="field-label" htmlFor="auth-confirm-password">Xác nhận mật khẩu mới</label>
              <input
                id="auth-confirm-password"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                className="input"
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </div>
          )}

          {mode === "forgot" && (
            <p className="auth-helper-text">
              Nhập email bạn dùng để đăng ký. Chúng tôi sẽ gửi liên kết đặt lại mật khẩu nếu tài khoản tồn tại.
            </p>
          )}
          {mode === "login" && (
            <div className="auth-forgot-row">
              <button type="button" className="auth-link" onClick={() => changeMode("forgot")}>
                Quên mật khẩu?
              </button>
            </div>
          )}

          {(mode !== "reset" || resetToken) && (
            <button type="submit" className="btn btn-primary btn-lg" disabled={pending}>
              {pending ? "Đang xử lý..." : {
                login: "Đăng nhập",
                register: "Hoàn tất đăng ký",
                forgot: "Gửi liên kết đặt lại",
                reset: "Cập nhật mật khẩu",
              }[mode]}
            </button>
          )}
        </form>

        {mode === "reset" && !resetToken && (
          <div className="alert alert-warn">
            Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Hãy yêu cầu liên kết mới.
          </div>
        )}

        <div style={{
          marginTop: 16,
          paddingTop: 12,
          borderTop: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          gap: 8,
          fontSize: "0.8rem",
          color: "var(--text-muted)",
        }}>
          <ShieldCheck size={16} color="var(--navy-700)" style={{ flexShrink: 0 }} />
          {mode === "forgot" || mode === "reset"
            ? "Liên kết đặt lại mật khẩu chỉ sử dụng được một lần và sẽ hết hạn sau 1 giờ."
            : "Thông tin tài khoản và mật khẩu được mã hóa an toàn. Bạn có thể đổi mật khẩu bất kỳ lúc nào sau khi đăng nhập."}
        </div>
      </div>
    </div>
  );
}
