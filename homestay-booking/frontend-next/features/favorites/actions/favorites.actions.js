"use server";

import { revalidatePath } from "next/cache";
import { requireCurrentUser } from "../../auth/server/session.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import { toggleFavorite } from "../api/favorites.api.js";
import { FavoriteToggleRequestDtoSchema } from "../dto/favorites.dto.js";

export async function toggleFavoriteAction(roomId, isFavorite) {
  try {
    const { token } = await requireCurrentUser(["guest"]);
    const parsed = FavoriteToggleRequestDtoSchema.safeParse({
      room_id: roomId,
      is_favorite: isFavorite,
    });
    if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Yêu cầu không hợp lệ." };
    await toggleFavorite(parsed.data.room_id, parsed.data.is_favorite, token);
    revalidatePath("/yeu-thich");
    revalidatePath("/");
    revalidatePath(`/homestay/${parsed.data.room_id}`);
    return { isFavorite: !parsed.data.is_favorite };
  } catch (error) {
    const apiError = toApiError(error);
    return { error: apiError.message, loginRequired: apiError.status === 401 };
  }
}
