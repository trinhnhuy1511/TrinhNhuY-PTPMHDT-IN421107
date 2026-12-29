import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CreateBookingRequestDtoSchema,
  CreateBookingResponseDtoSchema,
} from '../src/features/booking/dto/booking.dto.js';
import {
  toBookingModel,
  toCreateBookingRequestDto,
} from '../src/features/booking/model/booking.model.js';

test('booking DTO mapping preserves the backend payload contract and response fields', () => {
  const request = CreateBookingRequestDtoSchema.parse(toCreateBookingRequestDto({
    roomId: 8,
    unitId: 11,
    checkIn: '2026-07-10',
    checkOut: '2026-07-12',
    guestsCount: 2,
    guestNote: 'Arrive at 4pm',
    paymentMethod: 'deposit_30',
  }));
  assert.deepEqual(request, {
    room_id: 8,
    unit_id: 11,
    check_in: '2026-07-10',
    check_out: '2026-07-12',
    guests_count: 2,
    guest_note: 'Arrive at 4pm',
    payment_method: 'deposit_30',
  });

  const response = CreateBookingResponseDtoSchema.parse({
    booking: {
      id: 5,
      check_in: '2026-07-10',
      check_out: '2026-07-12',
      total_price: 2000000,
      deposit_amount: 600000,
      payment_method: 'deposit_30',
      unit_name: 'Room 1',
      guest_name: 'Guest',
      guest_phone: null,
    },
  });
  assert.equal(toBookingModel(response).deposit_amount, 600000);
  assert.throws(() => CreateBookingRequestDtoSchema.parse({ ...request, payment_method: 'wire' }));
});
