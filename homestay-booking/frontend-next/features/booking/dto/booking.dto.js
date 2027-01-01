import { z } from "zod";

export const CreateBookingRequestDtoSchema = z.object({
  room_id: z.coerce.number().int().positive(),
  unit_id: z.coerce.number().int().positive(),
  check_in: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  check_out: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests_count: z.coerce.number().int().min(1),
  guest_note: z.string().max(1000),
  payment_method: z.enum(["arrival", "deposit_30"]),
});

export const CreateBookingResponseDtoSchema = z.object({
  booking: z.object({
    id: z.coerce.number().int().positive(),
    room_id: z.coerce.number().int().positive(),
    check_in: z.string(),
    check_out: z.string(),
    total_price: z.coerce.number().nonnegative(),
    deposit_amount: z.coerce.number().nonnegative(),
    payment_method: z.enum(["arrival", "deposit_30"]),
    room_title: z.string(),
  }).passthrough(),
});
