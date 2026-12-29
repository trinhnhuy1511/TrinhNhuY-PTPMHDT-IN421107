import { z } from 'zod';

const numericValue = z.coerce.number();

export const CreateBookingRequestDtoSchema = z.object({
  room_id: numericValue,
  unit_id: numericValue,
  check_in: z.string(),
  check_out: z.string(),
  guests_count: numericValue,
  guest_note: z.string(),
  payment_method: z.enum(['arrival', 'deposit_30']),
});

export const CreateBookingResponseDtoSchema = z.object({
  booking: z.object({
    id: numericValue,
    check_in: z.string(),
    check_out: z.string(),
    total_price: numericValue,
    deposit_amount: numericValue,
    payment_method: z.enum(['arrival', 'deposit_30']),
    unit_name: z.string().nullable().optional(),
    guest_name: z.string(),
    guest_phone: z.string().nullable().optional(),
  }).passthrough(),
});
