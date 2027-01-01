"use server";

import { revalidatePath } from "next/cache";
import { toApiError } from "../../shared/api/to-api-error.js";
import { requireCurrentUser } from "../../auth/server/session.js";
import { CreateBookingRequestDtoSchema } from "../dto/booking.dto.js";
import { createRoomBooking } from "../api/booking.api.js";

export async function createBookingAction(input) {
  try {
    const { token } = await requireCurrentUser(["guest"]);
    const parsed = CreateBookingRequestDtoSchema.safeParse({
      room_id: input?.roomId,
      unit_id: input?.unitId,
      check_in: input?.checkIn,
      check_out: input?.checkOut,
      guests_count: input?.guestsCount,
      guest_note: input?.guestNote || "",
      payment_method: input?.paymentMethod,
    });
    if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Thông tin đặt phòng không hợp lệ." };

    const booking = await createRoomBooking({
      roomId: parsed.data.room_id,
      unitId: parsed.data.unit_id,
      checkIn: parsed.data.check_in,
      checkOut: parsed.data.check_out,
      guestsCount: parsed.data.guests_count,
      guestNote: parsed.data.guest_note,
      paymentMethod: parsed.data.payment_method,
    }, token);
    revalidatePath("/chuyen-di");
    revalidatePath("/lich-su-thanh-toan");
    return { booking };
  } catch (error) {
    const apiError = toApiError(error);
    return { error: apiError.message, loginRequired: apiError.status === 401 };
  }
}
