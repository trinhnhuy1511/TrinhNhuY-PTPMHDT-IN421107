import { apiRequest } from '../../../api/client.js';
import { RoomDetailResponseDtoSchema } from '../dto/room-detail.dto.js';
import { toRoomDetailModel } from '../model/room-detail.model.js';

export async function getRoomDetail(roomId, { checkIn, checkOut, guestsCount }) {
  const params = new URLSearchParams();
  if (checkIn && checkOut && checkIn < checkOut) {
    params.set('check_in', checkIn);
    params.set('check_out', checkOut);
  }
  if (Number(guestsCount) > 0) params.set('guests', String(Number(guestsCount)));
  const query = params.toString();
  const payload = await apiRequest(`/api/rooms/${roomId}${query ? `?${query}` : ''}`);
  return toRoomDetailModel(RoomDetailResponseDtoSchema.parse(payload));
}
