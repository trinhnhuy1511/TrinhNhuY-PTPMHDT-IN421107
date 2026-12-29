import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import AuthModal from './features/auth/components/AuthModal.jsx';
import AccountProfileModal from './features/profile/components/AccountProfileModal.jsx';
import ChangePasswordModal from './features/profile/components/ChangePasswordModal.jsx';
import HomePage from './pages/HomePage.jsx';
import { getStoredToken, setStoredToken } from './api/client.js';
import useAuth from './features/auth/hooks/useAuth.js';
import { useFavoriteActions } from './features/favorites/hooks/useFavoriteRooms.js';

const RoomDetailPage = lazy(() => import('./pages/RoomDetailPage.jsx'));
const MyBookingsPage = lazy(() => import('./pages/MyBookingsPage.jsx'));
const HostDashboardPage = lazy(() => import('./pages/HostDashboardPage.jsx'));
const FavoriteHomestaysPage = lazy(() => import('./pages/FavoriteHomestaysPage.jsx'));
const PaymentHistoryPage = lazy(() => import('./pages/PaymentHistoryPage.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage.jsx'));

const DEFAULT_SHORT_SLUG = '/k7m3x9';

function parseLocation() {
  const path = window.location.pathname || '/';
  const roomMatch = path.match(/^\/homestay\/(\d+)/);
  if (roomMatch) {
    return { page: 'room-detail', roomId: Number(roomMatch[1]) };
  }
  if (path === '/chuyen-di') {
    return { page: 'my-bookings', roomId: null };
  }
  if (path === '/yeu-thich') {
    return { page: 'favorite-homestays', roomId: null };
  }
  if (path === '/lich-su-thanh-toan') {
    return { page: 'payment-history', roomId: null };
  }
  if (path === '/admin') {
    return { page: 'admin-dashboard', roomId: null };
  }
  if (path === '/quan-ly') {
    return { page: 'host-dashboard', roomId: null };
  }
  return { page: 'home', roomId: null };
}

function routeToPath(page, roomId, homeBase = '/') {
  if (page === 'room-detail' && roomId) return `/homestay/${roomId}`;
  if (page === 'my-bookings') return '/chuyen-di';
  if (page === 'favorite-homestays') return '/yeu-thich';
  if (page === 'payment-history') return '/lich-su-thanh-toan';
  if (page === 'admin-dashboard') return '/admin';
  if (page === 'host-dashboard') return '/quan-ly';
  return homeBase;
}

export default function App() {
  const { getCurrentUser } = useAuth();
  const { listFavoriteIds, toggleFavorite } = useFavoriteActions();
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState([]);

  const initialRoute = parseLocation();
  const [homeBase] = useState(() => {
    const p = window.location.pathname;
    if (
      p && p !== '/' && !p.startsWith('/homestay/') && p !== '/chuyen-di' &&
      p !== '/yeu-thich' && p !== '/lich-su-thanh-toan' && p !== '/quan-ly' && p !== '/admin'
    ) {
      return p;
    }
    return DEFAULT_SHORT_SLUG;
  });

  const [page, setPage] = useState(initialRoute.page);
  const [selectedRoomId, setSelectedRoomId] = useState(initialRoute.roomId);
  const [initialDates, setInitialDates] = useState({});
  const [toasts, setToasts] = useState([]);
  const resetToken = new URLSearchParams(window.location.search).get('reset_token') || '';

  const notify = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const syncUrl = useCallback(
    (nextPage, nextRoomId = null, replace = false) => {
      const targetPath = routeToPath(nextPage, nextRoomId, homeBase);
      if (window.location.pathname !== targetPath) {
        if (replace) {
          window.history.replaceState({ page: nextPage, roomId: nextRoomId }, '', targetPath);
        } else {
          window.history.pushState({ page: nextPage, roomId: nextRoomId }, '', targetPath);
        }
      }
    },
    [homeBase]
  );

  useEffect(() => {
    if (window.location.pathname === '/') {
      window.history.replaceState(
        { page: 'home', roomId: null },
        '',
        `${homeBase}${window.location.search}${window.location.hash}`
      );
    }
  }, [homeBase]);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseLocation();
      setPage(parsed.page);
      setSelectedRoomId(parsed.roomId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }
    getCurrentUser()
      .then((currentUser) => {
        setUser(currentUser);
      })
      .catch(() => {
        setStoredToken('');
      })
      .finally(() => {
        setAuthChecked(true);
      });
  }, []);

  useEffect(() => {
    let active = true;
    if (user?.role !== 'guest') {
      setFavoriteIds([]);
      return () => {
        active = false;
      };
    }

    listFavoriteIds()
      .then((ids) => {
        if (active) setFavoriteIds(ids);
      })
      .catch((err) => {
        if (active) notify(err.message, 'error');
      });
    return () => {
      active = false;
    };
  }, [user, notify]);

  useEffect(() => {
    if (!authChecked || (page !== 'favorite-homestays' && page !== 'payment-history')) return;
    if (user?.role === 'guest') return;

    setPage('home');
    syncUrl('home', null, true);
    if (!user) setShowAuthModal(true);
    else notify('Mục này chỉ dành cho tài khoản khách.', 'error');
  }, [authChecked, page, user, notify, syncUrl]);

  const handleAuthSuccess = useCallback((loggedUser, token) => {
    setStoredToken(token);
    setUser(loggedUser);
    setShowAuthModal(false);
    notify(`Xin chào ${loggedUser.name}!`, 'success');
    if (loggedUser.role === 'host' && page === 'my-bookings') {
      setPage('host-dashboard');
      syncUrl('host-dashboard', null, true);
    } else if (loggedUser.role === 'admin') {
      setPage('admin-dashboard');
      syncUrl('admin-dashboard', null, true);
    } else if (loggedUser.role === 'guest' && page === 'host-dashboard') {
      setPage('my-bookings');
      syncUrl('my-bookings', null, true);
    }
  }, [notify, page, syncUrl]);

  useEffect(() => {
    if (resetToken) setShowAuthModal(true);
  }, [resetToken]);

  function handleLogout() {
    setStoredToken('');
    setUser(null);
    if (page === 'my-bookings' || page === 'host-dashboard' || page === 'admin-dashboard' || page === 'favorite-homestays' || page === 'payment-history') {
      setPage('home');
      syncUrl('home', null, true);
    }
    notify('Đã đăng xuất khỏi tài khoản.', 'info');
  }

  function handleSelectRoom(roomId, dates = {}) {
    setSelectedRoomId(roomId);
    setInitialDates(dates);
    setPage('room-detail');
    syncUrl('room-detail', roomId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleNavigate(nextPage) {
    if ((nextPage === 'my-bookings' || nextPage === 'favorite-homestays' || nextPage === 'payment-history') && (!user || user.role !== 'guest')) {
      if (user) {
        notify('Mục này chỉ dành cho tài khoản khách.', 'error');
        return;
      }
      setShowAuthModal(true);
      return;
    }
    if (nextPage === 'host-dashboard' && (!user || user.role !== 'host')) {
      setShowAuthModal(true);
      return;
    }
    if (nextPage === 'admin-dashboard' && (!user || user.role !== 'admin')) {
      if (user) notify('Mục này chỉ dành cho tài khoản quản trị.', 'error');
      else setShowAuthModal(true);
      return;
    }
    setPage(nextPage);
    syncUrl(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleToggleFavorite(roomId) {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (user.role !== 'guest') {
      notify('Chỉ tài khoản khách mới có thể lưu homestay yêu thích.', 'error');
      return;
    }

    const isFavorite = favoriteIds.includes(Number(roomId));
    try {
      await toggleFavorite(roomId, isFavorite);
      setFavoriteIds((current) => (
        isFavorite
          ? current.filter((id) => id !== Number(roomId))
          : [...new Set([...current, Number(roomId)])]
      ));
      notify(isFavorite ? 'Đã xóa khỏi homestay yêu thích.' : 'Đã lưu homestay yêu thích.', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        user={user}
        currentPage={page}
        onNavigate={handleNavigate}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpenProfile={() => setShowProfileModal(true)}
        onLogout={handleLogout}
      />

      <main style={{ flex: 1 }}>
        <Suspense
          fallback={(
            <div className="container" style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              Đang tải trang...
            </div>
          )}
        >
          {!authChecked ? (
            <div className="container" style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
              Đang khởi tạo ứng dụng...
            </div>
          ) : page === 'home' ? (
            <HomePage
              onSelectRoom={handleSelectRoom}
              notify={notify}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
            />
          ) : page === 'room-detail' && selectedRoomId ? (
            <RoomDetailPage
              roomId={selectedRoomId}
              initialDates={initialDates}
              user={user}
              onBack={() => handleNavigate('home')}
              onOpenAuth={() => setShowAuthModal(true)}
              onGoMyBookings={() => handleNavigate('my-bookings')}
              isFavorite={favoriteIds.includes(Number(selectedRoomId))}
              onToggleFavorite={handleToggleFavorite}
              notify={notify}
            />
          ) : page === 'my-bookings' && user?.role === 'guest' ? (
            <MyBookingsPage onSelectRoom={(id) => handleSelectRoom(id)} notify={notify} />
          ) : page === 'host-dashboard' && user?.role === 'host' ? (
            <HostDashboardPage onSelectRoom={(id) => handleSelectRoom(id)} notify={notify} />
          ) : page === 'admin-dashboard' && user?.role === 'admin' ? (
            <AdminDashboardPage notify={notify} />
          ) : page === 'favorite-homestays' && user?.role === 'guest' ? (
            <FavoriteHomestaysPage
              favoriteIds={favoriteIds}
              onSelectRoom={(id) => handleSelectRoom(id)}
              onToggleFavorite={handleToggleFavorite}
              notify={notify}
            />
          ) : page === 'payment-history' && user?.role === 'guest' ? (
            <PaymentHistoryPage notify={notify} />
          ) : (
            <HomePage
              onSelectRoom={handleSelectRoom}
              notify={notify}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
            />
          )}
        </Suspense>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <div>
            <strong style={{ color: '#ffffff' }}>NavyStay Homestay</strong> — Nền tảng đặt phòng homestay theo ngày minh bạch
          </div>
          <div>
            Đặt phòng trực tiếp · Trả phòng sớm hoàn tiền · Đánh giá xác thực
          </div>
        </div>
      </footer>

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={handleAuthSuccess}
          resetToken={resetToken}
        />
      )}

      {showProfileModal && user && (
        <AccountProfileModal
          user={user}
          onClose={() => setShowProfileModal(false)}
          onUpdated={(updatedUser, msg) => {
            setUser(updatedUser);
            setShowProfileModal(false);
            notify(msg, 'success');
          }}
          onOpenChangePassword={() => {
            setShowProfileModal(false);
            setShowChangePasswordModal(true);
          }}
        />
      )}

      {showChangePasswordModal && (
        <ChangePasswordModal
          onClose={() => setShowChangePasswordModal(false)}
          onSuccess={(message) => {
            setShowChangePasswordModal(false);
            notify(message, 'success');
          }}
        />
      )}

      {toasts.length > 0 && (
        <div className="toast-container">
          {toasts.map((t) => (
            <div key={t.id} className={`toast ${t.type}`}>
              {t.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
