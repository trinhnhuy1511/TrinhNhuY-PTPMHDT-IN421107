import { apiRequest } from "../../shared/api/api-client.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import { RoomDetailResponseDtoSchema } from "../dto/room-detail.dto.js";
import { toRoomDetailModel } from "../model/room-detail.model.js";

export async function getRoomDetail(roomId, { checkIn = "", checkOut = "", guestsCount = "" } = {}) {
  try {
    const numericRoomId = Number(roomId);
    if (!Number.isInteger(numericRoomId) || numericRoomId <= 0) {
      throw new Error("ID phòng không hợp lệ.");
    }

    const params = new URLSearchParams();
    if (checkIn && checkOut && checkIn < checkOut) {
      params.set("check_in", checkIn);
      params.set("check_out", checkOut);
    }
    if (Number(guestsCount) > 0) params.set("guests", String(Number(guestsCount)));
    const query = params.toString();
    const payload = await apiRequest(
      `/api/rooms/${numericRoomId}${query ? `?${query}` : ""}`,
    );
    return toRoomDetailModel(RoomDetailResponseDtoSchema.parse(payload));
  } catch (error) {
    throw toApiError(error);
  }
}
