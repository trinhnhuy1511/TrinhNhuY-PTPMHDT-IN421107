import { apiRequest } from "../../shared/api/api-client.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import { FavoritesResponseDtoSchema } from "../dto/favorites.dto.js";
import { toFavoriteRoomsModel } from "../model/favorites.model.js";

export async function getFavoriteRooms(token) {
  try {
    const response = await apiRequest("/api/favorites", { token });
    return toFavoriteRoomsModel(FavoritesResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}

export async function toggleFavorite(roomId, isFavorite, token) {
  try {
    const id = Number(roomId);
    if (!Number.isInteger(id) || id <= 0) throw new Error("ID homestay không hợp lệ.");
    return await apiRequest(`/api/favorites/${id}`, {
      method: isFavorite ? "DELETE" : "POST",
      token,
    });
  } catch (error) {
    throw toApiError(error);
  }
}
