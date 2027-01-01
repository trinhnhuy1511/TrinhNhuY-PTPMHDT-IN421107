"use client";

import { useEffect, useRef, useState } from "react";
import { toApiError } from "../../shared/api/to-api-error.js";
import { getRoomDetail } from "../api/room-detail.api.js";

export default function useRoomDetailData({ roomId, initialDetail, initialDates }) {
  const [detail, setDetail] = useState(initialDetail);
  const [checkIn, setCheckIn] = useState(initialDates.checkIn);
  const [checkOut, setCheckOut] = useState(initialDates.checkOut);
  const [guestsCount, setGuestsCount] = useState(initialDates.guestsCount);
  const [selectedUnitId, setSelectedUnitId] = useState(() => {
    const availableUnits = initialDetail.units.filter((unit) => unit.available);
    return initialDetail.units.length === 1 && availableUnits.length === 1
      ? initialDetail.units[0].id
      : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestSequence = useRef(0);
  const initialQuery = useRef(`${initialDates.checkIn}|${initialDates.checkOut}|${initialDates.guestsCount}`);

  useEffect(() => {
    setDetail(initialDetail);
  }, [initialDetail]);

  useEffect(() => {
    const queryKey = `${checkIn}|${checkOut}|${guestsCount}`;
    if (queryKey === initialQuery.current) return undefined;

    const requestId = ++requestSequence.current;
    if (checkIn && checkOut && checkIn >= checkOut) {
      setError("Ngày trả phòng phải sau ngày nhận phòng.");
      return undefined;
    }

    setError("");
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const nextDetail = await getRoomDetail(roomId, { checkIn, checkOut, guestsCount });
        if (requestId === requestSequence.current) setDetail(nextDetail);
      } catch (requestError) {
        if (requestId === requestSequence.current) {
          setError(toApiError(requestError).message);
        }
      } finally {
        if (requestId === requestSequence.current) setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [roomId, checkIn, checkOut, guestsCount]);

  useEffect(() => {
    const selectedUnit = detail.units.find((unit) => unit.id === selectedUnitId);
    if (selectedUnit && !selectedUnit.available) setSelectedUnitId(null);
  }, [detail.units, selectedUnitId]);

  return {
    ...detail,
    checkIn,
    checkOut,
    guestsCount,
    setCheckIn,
    setCheckOut,
    setGuestsCount,
    selectedUnitId,
    setSelectedUnitId,
    selectedUnit: detail.units.find((unit) => unit.id === selectedUnitId) || null,
    loading,
    error,
    setError,
  };
}
