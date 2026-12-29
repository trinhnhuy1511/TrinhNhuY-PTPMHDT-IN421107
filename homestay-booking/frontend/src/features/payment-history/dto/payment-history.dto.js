import { z } from 'zod';

export const PaymentHistoryResponseDtoSchema = z.object({
  bookings: z.array(z.object({
    id: z.coerce.number(),
    room_title: z.string(),
    created_at: z.string(),
  }).passthrough()).nullable().optional(),
});
