import { z } from 'zod';

const bookingDtoSchema = z.object({
  id: z.coerce.number(),
  room_id: z.coerce.number(),
  room_title: z.string(),
}).passthrough();

export const MyBookingsResponseDtoSchema = z.object({
  today: z.string().nullable().optional(),
  bookings: z.array(bookingDtoSchema).nullable().optional(),
});

export const CheckoutResponseDtoSchema = z.object({
  booking: bookingDtoSchema.optional(),
  pending: z.boolean().optional(),
  message: z.string().optional(),
  early_checkout: z.boolean().optional(),
  refund_amount: z.coerce.number().optional(),
  unused_nights: z.coerce.number().optional(),
}).passthrough();

export const ReviewRequestDtoSchema = z.object({
  booking_id: z.coerce.number(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string(),
});

export const ReviewResponseDtoSchema = z.object({
  review: z.object({ id: z.coerce.number() }).passthrough(),
});
