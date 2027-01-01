"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Mail, Phone, Shield, User, X } from "lucide-react";
import { updateProfileAction } from "../actions/profile.actions.js";

const INITIAL_STATE = {};

export default function AccountProfileModalClient({
  user,
  onClose,
  onUpdated,
  onOpenChangePassword,
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(updateProfileAction, INITIAL_STATE);

  useEffect(() => {
    if (state.user) {
      router.refresh();
      onUpdated(state.message);
    }
  }, [state, router, onUpdated]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <User size={20} color="var(--navy-800)" />
            Thông tin tài khoản
          </h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Đóng">
            <X size={20} />
          </button>
        </div>

        <div className="alert alert-info" style={{ marginBottom: 16 }}>
          <Shield size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            Vai trò hiện tại:{" "}
            <strong>
              {user.role === "host" ? "Chủ homestay (Admin)" : user.role === "admin" ? "Quản trị viên" : "Khách đặt phòng"}
            </strong>
          </div>
        </div>

        {state.error && <div className="alert alert-danger" style={{ marginBottom: 14 }} role="alert">{state.error}</div>}

        <form action={formAction} style={{ display: "grid", gap: 14 }}>
          <div className="field-group">
            <label className="field-label" htmlFor="profile-email"><Mail size={13} /> Email đăng nhập</label>
            <input id="profile-email" className="input" value={user.email} disabled style={{ background: "#f1f5f9" }} />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="profile-name"><User size={13} /> Họ và tên</label>
            <input
              id="profile-name"
              name="name"
              className="input"
              required
              minLength={2}
              defaultValue={user.name}
            />
          </div>
          <div className="field-group">
            <label className="field-label" htmlFor="profile-phone"><Phone size={13} /> Số điện thoại</label>
            <input
              id="profile-phone"
              name="phone"
              className="input"
              placeholder="09xx xxx xxx"
              defaultValue={user.phone || ""}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginTop: 4 }}>
            <button type="button" className="btn btn-outline" onClick={onOpenChangePassword}>Đổi mật khẩu</button>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn btn-outline" onClick={onClose}>Đóng</button>
              <button type="submit" className="btn btn-primary" disabled={pending}>
                <CheckCircle2 size={16} />
                {pending ? "Đang lưu..." : "Lưu thông tin"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
