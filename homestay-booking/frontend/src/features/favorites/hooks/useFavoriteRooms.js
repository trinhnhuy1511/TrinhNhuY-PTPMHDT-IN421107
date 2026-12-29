import { useCallback, useEffect, useState } from 'react';
import {
  getFavoriteRooms,
  listFavoriteIds,
  toggleFavorite,
} from '../api/favorites.api.js';

export default function useFavoriteRooms({ favoriteIds, notify }) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getFavoriteRooms()
      .then((favorites) => {
        if (active) setRooms(favorites);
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
  }, [favoriteIds, notify]);

  return { rooms, loading };
}

export function useFavoriteActions() {
  return {
    listFavoriteIds: useCallback(() => listFavoriteIds(), []),
    toggleFavorite: useCallback((roomId, isFavorite) => toggleFavorite(roomId, isFavorite), []),
  };
}
