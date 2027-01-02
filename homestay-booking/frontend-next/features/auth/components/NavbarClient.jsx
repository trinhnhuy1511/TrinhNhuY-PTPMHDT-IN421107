"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  Bell,
  CalendarCheck,
  ChevronDown,
  Compass,
  Heart,
  LogIn,
  LogOut,
  Menu,
  ReceiptText,
  ShieldCheck,
  User,
  UserCheck,
  X,
} from "lucide-react";
import { logoutAction } from "../actions/auth.actions.js";
import AuthModalClient from "./AuthModalClient.jsx";
import AccountProfileModalClient from "../../profile/components/AccountProfileModalClient.jsx";
import ChangePasswordModalClient from "../../profile/components/ChangePasswordModalClient.jsx";
import HostNotificationsBell from "../../host-dashboard/components/HostNotificationsBell.jsx";

function roleName(role) {
  return role === "host" ? "Chủ nhà" : role === "admin" ? "Quản trị" : "Khách";
}

export default function NavbarClient({ user, sessionError }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authModal, setAuthModal] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [toast, setToast] = useState("");
  const dropdownRef = useRef(null);
  const [, startLogout] = useTransition();

  useEffect(() => {
    const url = new URL(window.location.href);
    const resetToken = url.searchParams.get("reset_token") || "";
    if (resetToken) setAuthModal({ resetToken });
    else if (url.searchParams.get("auth") === "required") setAuthModal({ resetToken: "" });
    if (url.searchParams.get("access") === "denied") setAccessDenied(true);
  }, [pathname]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  function openAuth() {
    setAuthModal({ resetToken: "" });
  }

  function go(target) {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    router.push(target);
  }

  function handleLogout() {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    startLogout(() => logoutAction());
  }

  function handleAuthSuccess() {
    const url = new URL(window.location.href);
    const requestedPath = url.searchParams.get("next");
    let destination = url.pathname;
    if (requestedPath) {
      const candidate = new URL(requestedPath, window.location.origin);
      if (candidate.origin === window.location.origin) {
        destination = `${candidate.pathname}${candidate.search}${candidate.hash}`;
      }
    }
    router.replace(destination);
    router.refresh();
    setAuthModal(null);
  }

  const currentPage = pathname === "/" || pathname.startsWith("/homestay/");
  const roleClass = user && (user.role === "host" || user.role === "admin") ? "host" : "";

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <button type="button" className="brand" onClick={() => go("/")}>
            <img className="brand-logo" src="/logo.svg" alt="NavyStay" width="44" height="44" />
            <div className="brand-text">
              <span className="brand-name">NavyStay</span>
              <span className="brand-sub">Homestay &amp; Nghỉ dưỡng</span>
            </div>
          </button>
          {!user && (
            <nav className="nav-links desktop-only">
              <button
                type="button"
                className={`nav-btn ${currentPage ? "active" : ""}`}
                onClick={() => go("/")}
              >
                <Compass size={16} />
                Khám phá phòng
              </button>
            </nav>
          )}
          <div className="nav-actions desktop-only">
        {user ? (
              <>
              {user.role === "host" && <HostNotificationsBell />}
              <div className="account-dropdown-wrap" ref={dropdownRef}>
            <button
              type="button"
              className="nav-user-pill clickable"
              onClick={() => setAccountMenuOpen((open) => !open)}
              aria-expanded={accountMenuOpen}
            >
              <UserCheck size={15} color="#93c5fd" />
              <span style={{ fontWeight: 700 }}>{user.name}</span>
              <span className={`role-chip ${roleClass}`}>{roleName(user.role)}</span>
              <ChevronDown size={15} color="#bfdbfe" />
            </button>
            {accountMenuOpen && (
              <div className="account-dropdown-menu">
                <div className="account-dropdown-header">
                  <div style={{ fontWeight: 700, color: "var(--navy-950)" }}>{user.name}</div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{user.email}</div>
                </div>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    setProfileOpen(true);
                  }}
                >
                  <User size={16} /> Thông tin tài khoản
                </button>
                {user.role === "guest" && (
                  <>
                    <button type="button" className="dropdown-item" onClick={() => go("/chuyen-di")}>
                      <CalendarCheck size={16} /> Chuyến đi &amp; Trả phòng
                    </button>
                    <button type="button" className="dropdown-item" onClick={() => go("/yeu-thich")}>
                      <Heart size={16} /> Homestay yêu thích
                    </button>
                    <button type="button" className="dropdown-item" onClick={() => go("/lich-su-thanh-toan")}>
                      <ReceiptText size={16} /> Lịch sử chuyển khoản &amp; đặt cọc
                    </button>
                  </>
                )}
                {user.role === "host" && (
                  <button type="button" className="dropdown-item" onClick={() => go("/quan-ly")}>
                    <Building2 size={16} /> Giao diện Admin Homestay
                  </button>
                )}
                {user.role === "admin" && (
                  <button type="button" className="dropdown-item" onClick={() => go("/admin")}>
                    <ShieldCheck size={16} /> Bảng điều khiển Quản trị
                  </button>
                )}
                <div className="dropdown-divider" />
                <button type="button" className="dropdown-item danger" onClick={handleLogout}>
                  <LogOut size={16} /> Đăng xuất
                </button>
              </div>
            )}
          </div>
          </>
        ) : (
          <button type="button" className="btn btn-accent btn-sm" onClick={openAuth}>
            <LogIn size={16} /> Đăng nhập / Đăng ký
          </button>
        )}
      </div>

      <div className="mobile-controls">
        {!user && (
          <button type="button" className="btn btn-accent btn-sm" onClick={openAuth}>
            <LogIn size={15} /> Đăng nhập
          </button>
        )}
        <button
          type="button"
          className="nav-icon-btn"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-label="Mở menu"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
        </div>

      {mobileMenuOpen && (
        <div className="mobile-drawer">
          <div className="container mobile-drawer-inner">
            {user && (
              <div className="mobile-user-card">
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <UserCheck size={18} color="#93c5fd" />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{user.name}</div>
                    <div style={{ fontSize: "0.78rem", color: "#93c5fd" }}>{user.email}</div>
                  </div>
                </div>
                <div className="mobile-user-actions">
                  {user.role === "host" && <button type="button" className="nav-icon-btn" aria-label="Thông báo chủ nhà" onClick={() => go("/quan-ly?tab=bookings")}><Bell size={17} /></button>}
                  <span className={`role-chip ${roleClass}`}>{roleName(user.role)}</span>
                </div>
              </div>
            )}
            <button
              type="button"
              className={`mobile-nav-item ${currentPage ? "active" : ""}`}
              onClick={() => go("/")}
            >
              <Compass size={18} /> Khám phá phòng
            </button>
            {user?.role === "guest" && (
              <>
                <button type="button" className={`mobile-nav-item ${pathname === "/chuyen-di" ? "active" : ""}`} onClick={() => go("/chuyen-di")}>
                  <CalendarCheck size={18} /> Chuyến đi &amp; Trả phòng
                </button>
                <button type="button" className={`mobile-nav-item ${pathname === "/yeu-thich" ? "active" : ""}`} onClick={() => go("/yeu-thich")}>
                  <Heart size={18} /> Homestay yêu thích
                </button>
                <button type="button" className={`mobile-nav-item ${pathname === "/lich-su-thanh-toan" ? "active" : ""}`} onClick={() => go("/lich-su-thanh-toan")}>
                  <ReceiptText size={18} /> Lịch sử chuyển khoản &amp; đặt cọc
                </button>
              </>
            )}
            {user?.role === "host" && (
              <button type="button" className={`mobile-nav-item ${pathname === "/quan-ly" ? "active" : ""}`} onClick={() => go("/quan-ly")}>
                <Building2 size={18} /> Admin Homestay
              </button>
            )}
            {user?.role === "admin" && (
              <button type="button" className={`mobile-nav-item ${pathname === "/admin" ? "active" : ""}`} onClick={() => go("/admin")}>
                <ShieldCheck size={18} /> Bảng điều khiển Quản trị
              </button>
            )}
            {user ? (
              <>
                <button
                  type="button"
                  className="mobile-nav-item"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setProfileOpen(true);
                  }}
                >
                  <User size={18} /> Thông tin tài khoản
                </button>
                <button type="button" className="mobile-nav-item danger" onClick={handleLogout}>
                  <LogOut size={18} /> Đăng xuất
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-accent" style={{ width: "100%", marginTop: 4 }} onClick={openAuth}>
                <LogIn size={17} /> Đăng nhập / Đăng ký
              </button>
            )}
          </div>
        </div>
      )}
      </header>

      {sessionError && (
        <span className="badge badge-danger" role="status" title={sessionError} style={{ marginInlineStart: 8 }}>
          Không thể kiểm tra phiên đăng nhập
        </span>
      )}
      {accessDenied && (
        <span className="badge badge-danger" role="status" style={{ marginInlineStart: 8 }}>
          Tài khoản không có quyền truy cập trang này
        </span>
      )}

      {authModal && (
        <AuthModalClient
          resetToken={authModal.resetToken}
          onClose={() => setAuthModal(null)}
          onAuthSuccess={handleAuthSuccess}
        />
      )}
      {profileOpen && user && (
        <AccountProfileModalClient
          user={user}
          onClose={() => setProfileOpen(false)}
          onUpdated={(message) => {
            setProfileOpen(false);
            setAccessDenied(false);
            setToast(message);
          }}
          onOpenChangePassword={() => {
            setProfileOpen(false);
            setChangePasswordOpen(true);
          }}
        />
      )}
      {changePasswordOpen && (
        <ChangePasswordModalClient
          onClose={() => setChangePasswordOpen(false)}
          onSuccess={(message) => {
            setChangePasswordOpen(false);
            setToast(message);
          }}
        />
      )}
      {toast && (
        <div className="toast-container" role="status">
          <div className="toast success">{toast}</div>
        </div>
      )}
    </>
  );
}
