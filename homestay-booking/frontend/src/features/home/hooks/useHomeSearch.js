import { useState } from 'react';
import { searchRooms as searchRoomsApi } from '../api/home.api.js';

export default function useHomeSearch(notify) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 9, total: 0, total_pages: 1 });

  async function searchRooms(filters) {
    setLoading(true);
    try {
      const result = await searchRoomsApi(filters);
      setRooms(result.rooms);
      setPagination(result.pagination);
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return { rooms, loading, pagination, searchRooms };
}
