import { useCallback, useState } from 'react';
import {
  deleteAdminReview,
  getAdminDashboard,
  setReviewVisibility,
  setRoomApproval,
  toggleAdminUser,
} from '../api/admin-dashboard.api.js';

export default function useAdminDashboard(notify) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ users: 0, homestays: 0, bookings: 0 });
  const [revenue, setRevenue] = useState([]);
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [reviews, setReviews] = useState([]);

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const result = await getAdminDashboard();
      setStats(result.stats);
      setRevenue(result.revenue);
      setUsers(result.users);
      setRooms(result.rooms);
      setReviews(result.reviews);
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [notify]);

  return {
    loading,
    stats,
    revenue,
    users,
    rooms,
    reviews,
    loadAll,
    toggleUser: toggleAdminUser,
    approveRoom: setRoomApproval,
    toggleReview: setReviewVisibility,
    deleteReview: deleteAdminReview,
  };
}
