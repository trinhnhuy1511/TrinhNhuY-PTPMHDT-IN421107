import { useEffect, useState } from 'react';
import { getPaymentHistory } from '../api/payment-history.api.js';

export default function usePaymentHistory(notify) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getPaymentHistory()
      .then((items) => {
        if (active) setBookings(items);
      })
      .catch((error) => {
        if (active) notify(error.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify]);

  return { bookings, loading };
}
