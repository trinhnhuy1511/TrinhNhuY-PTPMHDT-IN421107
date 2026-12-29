import { apiRequest } from '../../../api/client.js';
import {
  HostBookingsResponseDtoSchema,
  HostCheckInResponseDtoSchema,
  HostMessageResponseDtoSchema,
  HostRoomResponseDtoSchema,
  HostRoomRequestDtoSchema,
  HostRoomsResponseDtoSchema,
  HostToggleResponseDtoSchema,
  HostUnitRequestDtoSchema,
  HostUnitResponseDtoSchema,
} from '../dto/host-dashboard.dto.js';
import {
  toHostCheckInModel,
  toHostDashboardModel,
  toHostRoomModel,
  toHostUnitModel,
} from '../model/host-dashboard.model.js';

export async function getHostDashboard() {
  const [roomsResponse, bookingsResponse] = await Promise.all([
    apiRequest('/api/rooms/host/mine'),
    apiRequest('/api/bookings/host'),
  ]);
  const roomsDto = HostRoomsResponseDtoSchema.parse(roomsResponse);
  const bookingsDto = HostBookingsResponseDtoSchema.parse(bookingsResponse);
  return toHostDashboardModel(roomsDto, bookingsDto);
}

export async function getHostBookings() {
  const response = await apiRequest('/api/bookings/host');
  return HostBookingsResponseDtoSchema.parse(response).bookings || [];
}

export async function toggleHostRoom(roomId) {
  return HostToggleResponseDtoSchema.parse(
    await apiRequest(`/api/rooms/${roomId}/toggle`, { method: 'PATCH' })
  );
}

export async function toggleHostUnit(roomId, unitId) {
  return HostToggleResponseDtoSchema.parse(
    await apiRequest(`/api/rooms/${roomId}/units/${unitId}/toggle`, { method: 'PATCH' })
  );
}

export async function deleteHostUnit(roomId, unitId) {
  await apiRequest(`/api/rooms/${roomId}/units/${unitId}`, { method: 'DELETE' });
}

export async function deleteHostRoom(roomId) {
  await apiRequest(`/api/rooms/${roomId}`, { method: 'DELETE' });
}

export async function checkoutHostBooking(bookingId) {
  return HostMessageResponseDtoSchema.parse(
    await apiRequest(`/api/bookings/${bookingId}/checkout`, { method: 'POST' })
  );
}

export async function cancelHostBooking(bookingId) {
  await apiRequest(`/api/bookings/${bookingId}/cancel`, { method: 'POST' });
}

export async function markHostBookingNoShow(bookingId) {
  return HostMessageResponseDtoSchema.parse(
    await apiRequest(`/api/bookings/${bookingId}/no-show`, { method: 'POST' })
  );
}

export async function checkInHostBooking(bookingId) {
  const response = await apiRequest(`/api/bookings/${bookingId}/checkin`, { method: 'POST' });
  return toHostCheckInModel(HostCheckInResponseDtoSchema.parse(response));
}

export async function saveHostRoom(roomId, body) {
  const requestDto = HostRoomRequestDtoSchema.parse(body);
  const response = roomId
    ? await apiRequest(`/api/rooms/${roomId}`, { method: 'PUT', body: requestDto })
    : await apiRequest('/api/rooms', { method: 'POST', body: requestDto });
  return toHostRoomModel(HostRoomResponseDtoSchema.parse(response));
}

export async function saveHostUnit(roomId, unitId, body) {
  const requestDto = HostUnitRequestDtoSchema.parse(body);
  const response = unitId
    ? await apiRequest(`/api/rooms/${roomId}/units/${unitId}`, { method: 'PUT', body: requestDto })
    : await apiRequest(`/api/rooms/${roomId}/units`, { method: 'POST', body: requestDto });
  return toHostUnitModel(HostUnitResponseDtoSchema.parse(response));
}
