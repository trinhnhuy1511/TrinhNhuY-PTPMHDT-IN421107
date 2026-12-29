import { useCallback, useState } from 'react';
import {
  cancelHostBooking,
  checkoutHostBooking,
  deleteHostRoom,
  deleteHostUnit,
  getHostDashboard,
  markHostBookingNoShow,
  toggleHostRoom,
  toggleHostUnit,
} from '../api/host-dashboard.api.js';

export default function useHostDashboard(notify) {
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [today, setToday] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const result = await getHostDashboard();
      setRooms(result.rooms);
      setBookings(result.bookings);
      setToday(result.today);
    } catch (error) {
      if (!silent) notify(error.message, 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [notify]);

  return {
    rooms,
    bookings,
    today,
    loading,
    loadAll,
    toggleRoom: toggleHostRoom,
    toggleUnit: toggleHostUnit,
    deleteUnit: deleteHostUnit,
    deleteRoom: deleteHostRoom,
    checkoutBooking: checkoutHostBooking,
    cancelBooking: cancelHostBooking,
    markNoShow: markHostBookingNoShow,
  };
}
