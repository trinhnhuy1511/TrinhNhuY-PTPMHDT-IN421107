import { apiRequest } from "../../shared/api/api-client.js";
import {
  HostBookingsResponseDtoSchema,
  HostCheckInResponseDtoSchema,
  HostDashboardResponseDtoSchema,
  HostMessageResponseDtoSchema,
  HostRoomRequestDtoSchema,
  HostRoomResponseDtoSchema,
  HostToggleResponseDtoSchema,
  HostUnitRequestDtoSchema,
  HostUnitResponseDtoSchema,
} from "../dto/host-dashboard.dto.js";
import { toHostDashboardModel } from "../model/host-dashboard.model.js";

export async function getHostDashboard(token) {
  const [roomsResponse, bookingsResponse] = await Promise.all([
    apiRequest("/api/rooms/host/mine", { token }),
    apiRequest("/api/bookings/host", { token }),
  ]);
  const rooms = HostDashboardResponseDtoSchema.pick({ rooms: true }).parse(roomsResponse);
  const bookings = HostBookingsResponseDtoSchema.parse(bookingsResponse);
  return toHostDashboardModel(rooms, bookings);
}

export async function getHostBookings(token) {
  return HostBookingsResponseDtoSchema.parse(await apiRequest("/api/bookings/host", { token })).bookings || [];
}

export async function toggleHostRoom(roomId, token) {
  return HostToggleResponseDtoSchema.parse(await apiRequest(`/api/rooms/${roomId}/toggle`, { method: "PATCH", token }));
}

export async function toggleHostUnit(roomId, unitId, token) {
  return HostToggleResponseDtoSchema.parse(await apiRequest(`/api/rooms/${roomId}/units/${unitId}/toggle`, { method: "PATCH", token }));
}

export async function deleteHostUnit(roomId, unitId, token) {
  await apiRequest(`/api/rooms/${roomId}/units/${unitId}`, { method: "DELETE", token });
}

export async function deleteHostRoom(roomId, token) {
  await apiRequest(`/api/rooms/${roomId}`, { method: "DELETE", token });
}

export async function checkoutHostBooking(bookingId, token) {
  return HostMessageResponseDtoSchema.parse(await apiRequest(`/api/bookings/${bookingId}/checkout`, { method: "POST", token }));
}

export async function cancelHostBooking(bookingId, token) {
  await apiRequest(`/api/bookings/${bookingId}/cancel`, { method: "POST", token });
}

export async function markHostBookingNoShow(bookingId, token) {
  return HostMessageResponseDtoSchema.parse(await apiRequest(`/api/bookings/${bookingId}/no-show`, { method: "POST", token }));
}

export async function checkInHostBooking(bookingId, token) {
  return HostCheckInResponseDtoSchema.parse(await apiRequest(`/api/bookings/${bookingId}/checkin`, { method: "POST", token }));
}

export async function saveHostRoom(roomId, input, token) {
  const body = HostRoomRequestDtoSchema.parse(input);
  const response = roomId
    ? await apiRequest(`/api/rooms/${roomId}`, { method: "PUT", body, token })
    : await apiRequest("/api/rooms", { method: "POST", body, token });
  return HostRoomResponseDtoSchema.parse(response).room;
}

export async function saveHostUnit(roomId, unitId, input, token) {
  const body = HostUnitRequestDtoSchema.parse(input);
  const response = unitId
    ? await apiRequest(`/api/rooms/${roomId}/units/${unitId}`, { method: "PUT", body, token })
    : await apiRequest(`/api/rooms/${roomId}/units`, { method: "POST", body, token });
  return HostUnitResponseDtoSchema.parse(response).unit;
}
