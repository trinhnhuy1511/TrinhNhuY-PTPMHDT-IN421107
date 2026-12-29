import { apiRequest } from '../../../api/client.js';
import { FavoritesResponseDtoSchema } from '../dto/favorites.dto.js';
import { toFavoriteIdsModel, toFavoriteRoomsModel } from '../model/favorites.model.js';

export async function getFavoriteRooms() {
  const response = await apiRequest('/api/favorites');
  return toFavoriteRoomsModel(FavoritesResponseDtoSchema.parse(response));
}

export async function listFavoriteIds() {
  const response = await apiRequest('/api/favorites');
  return toFavoriteIdsModel(FavoritesResponseDtoSchema.parse(response));
}

export async function toggleFavorite(roomId, isFavorite) {
  await apiRequest(`/api/favorites/${roomId}`, { method: isFavorite ? 'DELETE' : 'POST' });
}
