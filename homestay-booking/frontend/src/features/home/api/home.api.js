import { apiRequest } from '../../../api/client.js';
import { HomeRoomsResponseDtoSchema } from '../dto/home.dto.js';
import { toHomeRoomsModel, toRoomSearchQuery } from '../model/home.model.js';

export async function searchRooms(filters) {
  const params = toRoomSearchQuery(filters);
  const response = await apiRequest(`/api/rooms?${params.toString()}`);
  return toHomeRoomsModel(HomeRoomsResponseDtoSchema.parse(response));
}
