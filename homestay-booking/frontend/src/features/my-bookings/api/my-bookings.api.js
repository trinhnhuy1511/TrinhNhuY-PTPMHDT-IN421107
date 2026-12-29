import { apiRequest } from '../../../api/client.js';
import {
  CheckoutResponseDtoSchema,
  MyBookingsResponseDtoSchema,
  ReviewRequestDtoSchema,
  ReviewResponseDtoSchema,
} from '../dto/my-bookings.dto.js';
import {
  toCheckoutModel,
  toMyBookingsModel,
  toReviewModel,
} from '../model/my-bookings.model.js';

export async function getMyBookings() {
  const response = await apiRequest('/api/bookings/mine');
  return toMyBookingsModel(MyBookingsResponseDtoSchema.parse(response));
}

export async function cancelMyBooking(bookingId) {
  return apiRequest(`/api/bookings/${bookingId}/cancel`, { method: 'POST' });
}

export async function checkoutMyBooking(bookingId) {
  const response = await apiRequest(`/api/bookings/${bookingId}/checkout`, { method: 'POST' });
  return toCheckoutModel(CheckoutResponseDtoSchema.parse(response));
}

export async function createReview(reviewInput) {
  const body = ReviewRequestDtoSchema.parse(reviewInput);
  const response = await apiRequest('/api/reviews', { method: 'POST', body });
  return toReviewModel(ReviewResponseDtoSchema.parse(response));
}
