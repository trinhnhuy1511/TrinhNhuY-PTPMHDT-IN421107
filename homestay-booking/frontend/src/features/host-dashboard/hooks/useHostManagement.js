import { useCallback } from 'react';
import {
  checkInHostBooking,
  saveHostRoom,
  saveHostUnit,
} from '../api/host-dashboard.api.js';

export default function useHostManagement() {
  return {
    checkIn: useCallback((bookingId) => checkInHostBooking(bookingId), []),
    saveRoom: useCallback((roomId, body) => saveHostRoom(roomId, body), []),
    saveUnit: useCallback((roomId, unitId, body) => saveHostUnit(roomId, unitId, body), []),
  };
}
