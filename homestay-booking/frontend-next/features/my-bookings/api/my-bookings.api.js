import { apiRequest } from "../../shared/api/api-client.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import {
  CheckoutResponseDtoSchema,
  MyBookingsResponseDtoSchema,
  ReviewRequestDtoSchema,
  ReviewResponseDtoSchema,
} from "../dto/my-bookings.dto.js";
import { toCheckoutModel, toMyBookingsModel, toReviewModel } from "../model/my-bookings.model.js";

export async function getMyBookings(token) {
  try {
    const response = await apiRequest("/api/bookings/mine", { token });
    return toMyBookingsModel(MyBookingsResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}

export async function cancelMyBooking(bookingId, token) {
  try {
    return await apiRequest(`/api/bookings/${bookingId}/cancel`, { method: "POST", token });
  } catch (error) {
    throw toApiError(error);
  }
}

export async function checkoutMyBooking(bookingId, token) {
  try {
    const response = await apiRequest(`/api/bookings/${bookingId}/checkout`, { method: "POST", token });
    return toCheckoutModel(CheckoutResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}

export async function createReview(input, token) {
  try {
    const body = ReviewRequestDtoSchema.parse(input);
    const response = await apiRequest("/api/reviews", { method: "POST", body, token });
    return toReviewModel(ReviewResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}
