"use server";

import { revalidatePath } from "next/cache";
import { requireCurrentUser } from "../../auth/server/session.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import {
  cancelHostBooking,
  checkInHostBooking,
  checkoutHostBooking,
  deleteHostRoom,
  deleteHostUnit,
  getHostDashboard,
  getHostBookings,
  markHostBookingNoShow,
  saveHostRoom,
  saveHostUnit,
  toggleHostRoom,
  toggleHostUnit,
} from "../api/host-dashboard.api.js";
import {
  HostIdRequestDtoSchema,
  HostRoomIdRequestDtoSchema,
  HostRoomRequestDtoSchema,
  HostUnitIdRequestDtoSchema,
  HostUnitRequestDtoSchema,
} from "../dto/host-dashboard.dto.js";
import { toHostNotificationsModel } from "../model/host-dashboard.model.js";

async function hostAction(callback) {
  try {
    const { token } = await requireCurrentUser(["host"]);
    const data = await callback(token);
    revalidatePath("/quan-ly");
    revalidatePath("/host");
    revalidatePath("/");
    return { data };
  } catch (error) {
    return { error: toApiError(error).message };
  }
}

export async function getHostDashboardAction() {
  return hostAction((token) => getHostDashboard(token));
}

export async function getHostNotificationsAction() {
  try {
    const { token } = await requireCurrentUser(["host"]);
    const bookings = await getHostBookings(token);
    return { notifications: toHostNotificationsModel(bookings).slice(0, 6) };
  } catch (error) {
    return { error: toApiError(error).message };
  }
}

export async function toggleHostRoomAction(id) {
  const parsed = HostIdRequestDtoSchema.safeParse({ id });
  if (!parsed.success) return { error: "Homestay không hợp lệ." };
  return hostAction((token) => toggleHostRoom(parsed.data.id, token));
}

export async function toggleHostUnitAction(roomId, unitId) {
  const parsed = HostUnitIdRequestDtoSchema.safeParse({ roomId, unitId });
  if (!parsed.success) return { error: "Phòng không hợp lệ." };
  return hostAction((token) => toggleHostUnit(parsed.data.roomId, parsed.data.unitId, token));
}

export async function deleteHostRoomAction(id) {
  const parsed = HostIdRequestDtoSchema.safeParse({ id });
  if (!parsed.success) return { error: "Homestay không hợp lệ." };
  return hostAction(async (token) => {
    await deleteHostRoom(parsed.data.id, token);
    return true;
  });
}

export async function deleteHostUnitAction(roomId, unitId) {
  const parsed = HostUnitIdRequestDtoSchema.safeParse({ roomId, unitId });
  if (!parsed.success) return { error: "Phòng không hợp lệ." };
  return hostAction(async (token) => {
    await deleteHostUnit(parsed.data.roomId, parsed.data.unitId, token);
    return true;
  });
}

export async function saveHostRoomAction(roomId, input) {
  const parsedId = roomId == null ? null : HostIdRequestDtoSchema.safeParse({ id: roomId });
  const body = HostRoomRequestDtoSchema.safeParse(input);
  if ((roomId != null && !parsedId.success) || !body.success) {
    return { error: body.success ? "Homestay không hợp lệ." : body.error.issues[0]?.message || "Thông tin homestay không hợp lệ." };
  }
  return hostAction((token) => saveHostRoom(parsedId?.data.id || null, body.data, token));
}

export async function saveHostUnitAction(roomId, unitId, input) {
  const parsedRoomId = HostRoomIdRequestDtoSchema.safeParse({ roomId });
  const parsedUnitId = unitId == null ? null : HostIdRequestDtoSchema.safeParse({ id: unitId });
  const body = HostUnitRequestDtoSchema.safeParse(input);
  if (!parsedRoomId.success || (unitId != null && !parsedUnitId.success) || !body.success) {
    return { error: body.success ? "Phòng không hợp lệ." : body.error.issues[0]?.message || "Thông tin phòng không hợp lệ." };
  }
  return hostAction((token) => saveHostUnit(parsedRoomId.data.roomId, parsedUnitId?.data.id || null, body.data, token));
}

export async function checkInHostBookingAction(id) {
  const parsed = HostIdRequestDtoSchema.safeParse({ id });
  if (!parsed.success) return { error: "Đơn đặt phòng không hợp lệ." };
  return hostAction((token) => checkInHostBooking(parsed.data.id, token));
}

export async function checkoutHostBookingAction(id) {
  const parsed = HostIdRequestDtoSchema.safeParse({ id });
  if (!parsed.success) return { error: "Đơn đặt phòng không hợp lệ." };
  return hostAction((token) => checkoutHostBooking(parsed.data.id, token));
}

export async function cancelHostBookingAction(id) {
  const parsed = HostIdRequestDtoSchema.safeParse({ id });
  if (!parsed.success) return { error: "Đơn đặt phòng không hợp lệ." };
  return hostAction(async (token) => {
    await cancelHostBooking(parsed.data.id, token);
    return true;
  });
}

export async function markHostBookingNoShowAction(id) {
  const parsed = HostIdRequestDtoSchema.safeParse({ id });
  if (!parsed.success) return { error: "Đơn đặt phòng không hợp lệ." };
  return hostAction((token) => markHostBookingNoShow(parsed.data.id, token));
}
