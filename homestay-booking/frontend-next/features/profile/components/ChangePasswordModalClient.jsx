"use client";

import { useActionState, useEffect } from "react";
import { KeyRound, X } from "lucide-react";
import { changePasswordAction } from "../actions/profile.actions.js";

const INITIAL_STATE = {};

export default function ChangePasswordModalClient({ onClose, onSuccess }) {
  const [state, formAction, pending] = useActionState(changePasswordAction, INITIAL_STATE);

  useEffect(() => {
    if (state.message) onSuccess(state.message);
  }, [state, onSuccess]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <KeyRound size={20} color="var(--navy-800)" />
            Đổi mật khẩu
          </h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Đóng">
            <X size={20} />
          </button>
        </div>

        {state.error && <div className="alert alert-danger" style={{ marginBottom: 14 }} role="alert">{state.error}</div>}

        <form action={formAction} style={{ display: "grid", gap: 14 }}>
          <div className="field-group">
            <label className="field-label" htmlFor="current-password">Mật khẩu hiện tại</label>
            <input
              id="current-password"
              name="current_password"
              className="input"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="new-password">Mật khẩu mới</label>
            <input
              id="new-password"
              name="new_password"
              className="input"
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="confirm-password">Xác nhận mật khẩu mới</label>
            <input
              id="confirm-password"
              name="confirm_password"
              className="input"
              type="password"
              autoComplete="new-password"
              minLength={6}
              required
            />
          </div>
          <p className="text-muted" style={{ margin: 0, fontSize: "0.82rem" }}>
            Mật khẩu mới cần ít nhất 6 ký tự, gồm chữ hoa, chữ số và ký tự đặc biệt.
          </p>
          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>Hủy</button>
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
