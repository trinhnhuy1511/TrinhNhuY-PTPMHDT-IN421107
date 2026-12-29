import { useCallback } from 'react';
import { createRoomBooking } from '../api/booking.api.js';

export default function useRoomBooking() {
  const submitBooking = useCallback(
    (bookingInput) => createRoomBooking(bookingInput),
    []
  );
  return { submitBooking };
}
