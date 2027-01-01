import { cookies } from "next/headers";
import { getCurrentUser } from "../../auth/api/auth.api.js";
import { AUTH_COOKIE_NAME } from "../../auth/model/auth-session.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import { getFavoriteRooms } from "../api/favorites.api.js";

export async function getCurrentFavoriteIds() {
  const token = (await cookies()).get(AUTH_COOKIE_NAME)?.value;
  if (!token) return [];

  let user;
  try {
    user = await getCurrentUser(token);
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.status === 401 || apiError.status === 403) return [];
    throw apiError;
  }
  if (user.role !== "guest") return [];
  const favorites = await getFavoriteRooms(token);
  return favorites.map((room) => Number(room.id));
}
