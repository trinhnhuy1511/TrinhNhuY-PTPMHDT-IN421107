"use server";

import { revalidatePath } from "next/cache";
import { requireCurrentUser } from "../../auth/server/session.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import { ReviewRequestDtoSchema } from "../dto/my-bookings.dto.js";
import { cancelMyBooking, checkoutMyBooking, createReview } from "../api/my-bookings.api.js";

function validId(id) {
  const parsed = Number(id);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function cancelBookingAction(bookingId) {
  try {
    const { token } = await requireCurrentUser(["guest"]);
    const id = validId(bookingId);
    if (!id) return { error: "Mã đặt phòng không hợp lệ." };
    await cancelMyBooking(id, token);
    revalidatePath("/chuyen-di");
    revalidatePath("/lich-su-thanh-toan");
    return { success: true };
  } catch (error) {
    return { error: toApiError(error).message };
  }
}

export async function checkoutBookingAction(bookingId) {
  try {
    const { token } = await requireCurrentUser(["guest"]);
    const id = validId(bookingId);
    if (!id) return { error: "Mã đặt phòng không hợp lệ." };
    const result = await checkoutMyBooking(id, token);
    revalidatePath("/chuyen-di");
    revalidatePath("/lich-su-thanh-toan");
    return { result };
  } catch (error) {
    return { error: toApiError(error).message };
  }
}

export async function createReviewAction(input) {
  try {
    const { token } = await requireCurrentUser(["guest"]);
    const parsed = ReviewRequestDtoSchema.safeParse(input);
    if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Thông tin đánh giá không hợp lệ." };
    const review = await createReview(parsed.data, token);
    revalidatePath("/chuyen-di");
    revalidatePath("/homestay/[id]", "page");
    return { review };
  } catch (error) {
    return { error: toApiError(error).message };
  }
}
