import { useEffect, useState } from 'react';
import { getRoomDetail } from '../api/room-detail.api.js';

export default function useRoomDetailData({
  roomId,
  checkIn,
  checkOut,
  guestsCount,
  notify,
  onUnavailableSelection,
}) {
  const [room, setRoom] = useState(null);
  const [units, setUnits] = useState([]);
  const [selectedUnitId, setSelectedUnitId] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadDetail({ silent = false } = {}) {
    if (!silent) setLoading(true);
    try {
      const detail = await getRoomDetail(roomId, { checkIn, checkOut, guestsCount });
      setRoom(detail.room);
      setUnits(detail.units);
      setReviews(detail.reviews);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
  }, [roomId]);

  useEffect(() => {
    if (!room) return undefined;
    const timer = setTimeout(() => loadDetail({ silent: true }), 250);
    return () => clearTimeout(timer);
  }, [checkIn, checkOut, guestsCount]);

  useEffect(() => {
    if (units.length === 0) return;
    const current = units.find((unit) => unit.id === selectedUnitId);
    if (current && !current.available) {
      setSelectedUnitId(null);
      onUnavailableSelection();
    } else if (!current && units.filter((unit) => unit.available).length === 1 && units.length === 1) {
      setSelectedUnitId(units[0].id);
    }
  }, [units]);

  return {
    room,
    units,
    selectedUnitId,
    setSelectedUnitId,
    reviews,
    loading,
    loadDetail,
  };
}
