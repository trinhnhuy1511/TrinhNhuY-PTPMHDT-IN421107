import { apiRequest } from "../../shared/api/api-client.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import { HomeRoomsResponseDtoSchema } from "../dto/home.dto.js";
import { toHomeRoomsModel, toRoomSearchQuery } from "../model/home.model.js";

export async function searchRooms(filters) {
  try {
    const params = toRoomSearchQuery(filters);
    const payload = await apiRequest(`/api/rooms?${params.toString()}`);
    return toHomeRoomsModel(HomeRoomsResponseDtoSchema.parse(payload));
  } catch (error) {
    throw toApiError(error);
  }
}
