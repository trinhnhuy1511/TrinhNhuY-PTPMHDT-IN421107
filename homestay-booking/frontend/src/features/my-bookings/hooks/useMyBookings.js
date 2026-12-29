import { useState } from 'react';
import {
  cancelMyBooking,
  checkoutMyBooking,
  getMyBookings,
} from '../api/my-bookings.api.js';

export default function useMyBookings(notify) {
  const [bookings, setBookings] = useState([]);
  const [today, setToday] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadBookings(silent = false) {
    if (!silent) setLoading(true);
    try {
      const result = await getMyBookings();
      setBookings(result.bookings);
      setToday(result.today);
    } catch (error) {
      if (!silent) notify(error.message, 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  }

  return {
    bookings,
    today,
    loading,
    loadBookings,
    cancelBooking: cancelMyBooking,
    checkoutBooking: checkoutMyBooking,
  };
}
