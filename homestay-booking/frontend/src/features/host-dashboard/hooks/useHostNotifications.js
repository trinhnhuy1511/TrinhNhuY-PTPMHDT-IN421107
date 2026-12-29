import { useEffect, useState } from 'react';
import { getHostBookings } from '../api/host-dashboard.api.js';
import { toHostNotificationsModel } from '../model/host-dashboard.model.js';

export default function useHostNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadNotifications() {
      try {
        const bookings = await getHostBookings();
        if (!active) return;
        const items = toHostNotificationsModel(bookings);
        setNotifications(items.slice(0, 6));
        setPendingCount(items.length);
        setError('');
      } catch (requestError) {
        if (active) setError(requestError.message || 'Không thể tải thông báo.');
      }
    }

    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return { notifications, pendingCount, error };
}
