import { useEffect, useRef, useState } from 'react';
import {
  Home,
  Compass,
  CalendarCheck,
  Building2,
  Heart,
  ReceiptText,
  LogIn,
  LogOut,
  UserCheck,
  User,
  ChevronDown,
  Menu,
  X,
  Bell,
  DoorOpen,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { formatDateVN } from '../utils/format.js';

function HostNotifications({ onNavigate }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [error, setError] = useState('');
  const notificationsRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadNotifications() {
      try {
        const data = await apiRequest('/api/bookings/host');
        if (!active) return;
        const bookings = data.bookings || [];
        const items = bookings
          .filter((booking) => (
            (booking.status === 'confirmed' && !booking.no_show_at) ||
            (booking.status === 'checked_in' && booking.checkout_requested)
          ))
          .map((booking) => {
            const checkoutRequested = booking.status === 'checked_in' && booking.checkout_requested;
            return {
              id: booking.id,
              title: checkoutRequested ? 'Khách yêu cầu trả phòng' : 'Đơn chờ nhận phòng',
              description: `${booking.guest_name} · ${booking.room_title}`,
              date: checkoutRequested ? booking.checkout_requested_at : booking.check_in,
              dateLabel: checkoutRequested
                ? `Yêu cầu lúc ${booking.checkout_requested_at || ''}`
                : `Nhận phòng ${formatDateVN(booking.check_in)}`,
              icon: checkoutRequested ? DoorOpen : CalendarCheck,
            };
          })
          .sort((a, b) => String(b.date).localeCompare(String(a.date)));
        setNotifications(items.slice(0, 6));
        setPendingCount(items.length);
        setError('');
      } catch (err) {
        if (active) setError(err.message || 'Không thể tải thông báo.');
      }
    }

    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="notification-wrap" ref={notificationsRef}>
      <button
        type="button"
        className="nav-icon-btn notification-button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Thông báo${pendingCount ? `, ${pendingCount} việc cần xử lý` : ''}`}
        aria-expanded={open}
      >
        <Bell size={19} />
        {pendingCount > 0 && (
          <span className="notification-count">{pendingCount > 99 ? '99+' : pendingCount}</span>
        )}
      </button>
      {open && (
        <div className="notification-menu">
          <div className="notification-header">
            <strong>Thông báo</strong>
            <span>{pendingCount} việc cần xử lý</span>
          </div>
          {error ? (
            <div className="notification-empty notification-error" role="alert">{error}</div>
          ) : notifications.length ? (
            <div className="notification-list">
              {notifications.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    type="button"
                    className="notification-item"
                    key={`${item.id}-${item.title}`}
                    onClick={() => {
                      setOpen(false);
                      onNavigate('host-dashboard');
                    }}
                  >
                    <span className="notification-item-icon"><Icon size={17} /></span>
                    <span className="notification-item-copy">
                      <strong>{item.title}</strong>
                      <span>{item.description}</span>
                      <small>{item.dateLabel}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="notification-empty">Bạn không có việc nào cần xử lý.</div>
          )}
          {notifications.length > 0 && (
            <button
              type="button"
              className="notification-footer"
              onClick={() => {
                setOpen(false);
                onNavigate('host-dashboard');
              }}
            >
              Xem giao diện Admin
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function Navbar({
  user,
  currentPage,
  onNavigate,
  onOpenAuth,
  onOpenProfile,
  onLogout,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function go(target) {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    onNavigate(target);
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <button className="brand" onClick={() => go('home')}>
          <img className="brand-logo" src="/logo.svg" alt="NavyStay" width="44" height="44" />
          <div className="brand-text">
            <span className="brand-name">NavyStay</span>
            <span className="brand-sub">Homestay & Nghỉ dưỡng</span>
          </div>
        </button>

        {/* Keep the desktop header compact for authenticated guest and host views. */}
        {!user && (
          <nav className="nav-links desktop-only">
            <button
              className={`nav-btn ${currentPage === 'home' || currentPage === 'room-detail' ? 'active' : ''}`}
              onClick={() => go('home')}
            >
              <Compass size={16} />
              Khám phá phòng
            </button>
          </nav>
        )}

        {/* Desktop user account dropdown (integrates Profile, Change Password, Logout & navigation) */}
        <div className="nav-actions desktop-only">
          {user ? (
            <>
            {user.role === 'host' && <HostNotifications onNavigate={go} />}
            <div className="account-dropdown-wrap" ref={dropdownRef}>
              <button
                type="button"
                className="nav-user-pill clickable"
                onClick={() => setAccountMenuOpen((v) => !v)}
                aria-expanded={accountMenuOpen}
              >
                <UserCheck size={15} color="#93c5fd" />
                <span style={{ fontWeight: 700 }}>{user.name}</span>
                <span className={`role-chip ${user.role === 'host' || user.role === 'admin' ? 'host' : ''}`}>
                  {user.role === 'host' ? 'Chủ nhà' : user.role === 'admin' ? 'Quản trị' : 'Khách'}
                </span>
                <ChevronDown size={15} color="#bfdbfe" />
              </button>

              {accountMenuOpen && (
                <div className="account-dropdown-menu">
                  <div className="account-dropdown-header">
                    <div style={{ fontWeight: 700, color: 'var(--navy-950)' }}>{user.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{user.email}</div>
                  </div>

                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onOpenProfile();
                    }}
                  >
                    <User size={16} /> Thông tin tài khoản
                  </button>

                  {user.role === 'guest' ? (
                    <>
                      <button type="button" className="dropdown-item" onClick={() => go('my-bookings')}>
                        <CalendarCheck size={16} /> Chuyến đi & Trả phòng
                      </button>
                      <button type="button" className="dropdown-item" onClick={() => go('favorite-homestays')}>
                        <Heart size={16} /> Homestay yêu thích
                      </button>
                      <button type="button" className="dropdown-item" onClick={() => go('payment-history')}>
                        <ReceiptText size={16} /> Lịch sử chuyển khoản & đặt cọc
                      </button>
                    </>
                  ) : user.role === 'host' ? (
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => go('host-dashboard')}
                    >
                      <Building2 size={16} /> Giao diện Admin Homestay
                    </button>
                  ) : user.role === 'admin' ? (
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => go('admin-dashboard')}
                    >
                      <ShieldCheck size={16} /> Bảng điều khiển Quản trị
                    </button>
                  ) : null}

                  <div className="dropdown-divider" />

                  <button
                    type="button"
                    className="dropdown-item danger"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onLogout();
                    }}
                  >
                    <LogOut size={16} /> Đăng xuất
                  </button>
                </div>
              )}
            </div>
            </>
          ) : (
            <button type="button" className="btn btn-accent btn-sm" onClick={onOpenAuth}>
              <LogIn size={16} />
              Đăng nhập / Đăng ký
            </button>
          )}
        </div>

        {/* Mobile compact controls */}
        <div className="mobile-controls">
          {!user && (
            <button type="button" className="btn btn-accent btn-sm" onClick={onOpenAuth}>
              <LogIn size={15} />
              Đăng nhập
            </button>
          )}

          <button
            type="button"
            className="nav-icon-btn"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Mở menu"
          >
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      {mobileMenuOpen && (
        <div className="mobile-drawer">
          <div className="container mobile-drawer-inner">
            {user && (
              <div className="mobile-user-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <UserCheck size={18} color="#93c5fd" />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{user.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#93c5fd' }}>{user.email}</div>
                  </div>
                </div>
                <div className="mobile-user-actions">
                  {user.role === 'host' && <HostNotifications onNavigate={go} />}
                  <span className={`role-chip ${user.role === 'host' || user.role === 'admin' ? 'host' : ''}`}>
                    {user.role === 'host' ? 'Chủ nhà' : user.role === 'admin' ? 'Quản trị' : 'Khách'}
                  </span>
                </div>
              </div>
            )}

            <button
              className={`mobile-nav-item ${currentPage === 'home' || currentPage === 'room-detail' ? 'active' : ''}`}
              onClick={() => go('home')}
            >
              <Compass size={18} />
              Khám phá phòng
            </button>

            {user?.role === 'guest' && (
              <>
                <button className={`mobile-nav-item ${currentPage === 'my-bookings' ? 'active' : ''}`} onClick={() => go('my-bookings')}>
                  <CalendarCheck size={18} /> Chuyến đi & Trả phòng
                </button>
                <button className={`mobile-nav-item ${currentPage === 'favorite-homestays' ? 'active' : ''}`} onClick={() => go('favorite-homestays')}>
                  <Heart size={18} /> Homestay yêu thích
                </button>
                <button className={`mobile-nav-item ${currentPage === 'payment-history' ? 'active' : ''}`} onClick={() => go('payment-history')}>
                  <ReceiptText size={18} /> Lịch sử chuyển khoản & đặt cọc
                </button>
              </>
            )}

            {user?.role === 'host' && (
              <button
                className={`mobile-nav-item ${currentPage === 'host-dashboard' ? 'active' : ''}`}
                onClick={() => go('host-dashboard')}
              >
                <Building2 size={18} />
                Admin Homestay
              </button>
            )}

            {user?.role === 'admin' && (
              <button
                className={`mobile-nav-item ${currentPage === 'admin-dashboard' ? 'active' : ''}`}
                onClick={() => go('admin-dashboard')}
              >
                <ShieldCheck size={18} />
                Bảng điều khiển Quản trị
              </button>
            )}

            {user ? (
              <>
                <button
                  className="mobile-nav-item"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenProfile();
                  }}
                >
                  <User size={18} />
                  Thông tin tài khoản
                </button>
                <button
                  className="mobile-nav-item danger"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                >
                  <LogOut size={18} />
                  Đăng xuất
                </button>
              </>
            ) : (
              <button
                className="btn btn-accent"
                style={{ width: '100%', marginTop: 4 }}
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
              >
                <LogIn size={17} />
                Đăng nhập / Đăng ký
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
