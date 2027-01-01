import { z } from "zod";

const bookingSchema = z.object({
  id: z.coerce.number().int().positive(),
  room_id: z.coerce.number().int().positive(),
  room_title: z.string(),
  room_location: z.string().nullable().optional(),
  room_images: z.array(z.string()).nullable().optional(),
  unit_name: z.string().nullable().optional(),
  check_in: z.string(),
  check_out: z.string(),
  status: z.string(),
  total_price: z.coerce.number(),
  payment_method: z.enum(["arrival", "deposit_30"]),
  deposit_amount: z.coerce.number().nullable().optional(),
  deposit_status: z.string().nullable().optional(),
  refund_amount: z.coerce.number().nullable().optional(),
  created_at: z.string(),
}).passthrough();

export const MyBookingsResponseDtoSchema = z.object({
  today: z.string().nullable().optional(),
  bookings: z.array(bookingSchema).nullable().optional(),
});

export const CheckoutResponseDtoSchema = z.object({
  booking: bookingSchema.optional(),
  pending: z.boolean().optional(),
  early_checkout: z.boolean().optional(),
  refund_amount: z.coerce.number().optional(),
  unused_nights: z.coerce.number().optional(),
  message: z.string().optional(),
}).passthrough();

export const ReviewRequestDtoSchema = z.object({
  booking_id: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(2000),
});

export const ReviewResponseDtoSchema = z.object({
  review: z.object({ id: z.coerce.number().int().positive() }).passthrough(),
});
