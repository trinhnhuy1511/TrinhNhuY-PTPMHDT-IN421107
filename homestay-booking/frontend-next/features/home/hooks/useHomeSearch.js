"use client";

import { useState } from "react";
import { toApiError } from "../../shared/api/to-api-error.js";
import { searchRooms as searchRoomsApi } from "../api/home.api.js";

export default function useHomeSearch({ initialData, initialError }) {
  const [rooms, setRooms] = useState(initialData?.rooms || []);
  const [pagination, setPagination] = useState(
    initialData?.pagination || { page: 1, limit: 9, total: 0, total_pages: 1 },
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(initialError || "");

  async function searchRooms(filters) {
    setLoading(true);
    setError("");
    try {
      const result = await searchRoomsApi(filters);
      setRooms(result.rooms);
      setPagination(result.pagination);
    } catch (requestError) {
      const apiError = toApiError(requestError);
      setError(apiError.message);
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }

  return { rooms, loading, pagination, error, searchRooms };
}
