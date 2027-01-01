import { z } from "zod";

export const PaymentHistoryResponseDtoSchema = z.object({
  bookings: z.array(z.object({
    id: z.coerce.number().int().positive(),
    room_id: z.coerce.number().int().positive(),
    room_title: z.string(),
    room_location: z.string().nullable().optional(),
    unit_name: z.string().nullable().optional(),
    check_in: z.string(),
    check_out: z.string(),
    created_at: z.string(),
    status: z.string(),
    total_price: z.coerce.number(),
    payment_method: z.enum(["arrival", "deposit_30"]),
    deposit_amount: z.coerce.number().nullable().optional(),
    deposit_status: z.string().nullable().optional(),
    refund_amount: z.coerce.number().nullable().optional(),
  }).passthrough()).nullable().optional(),
});
