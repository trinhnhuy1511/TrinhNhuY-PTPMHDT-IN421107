import { apiRequest } from '../../../api/client.js';
import {
  CreateBookingRequestDtoSchema,
  CreateBookingResponseDtoSchema,
} from '../dto/booking.dto.js';
import {
  toBookingModel,
  toCreateBookingRequestDto,
} from '../model/booking.model.js';

export async function createRoomBooking(bookingInput) {
  const requestDto = CreateBookingRequestDtoSchema.parse(
    toCreateBookingRequestDto(bookingInput)
  );
  const payload = await apiRequest('/api/bookings', {
    method: 'POST',
    body: requestDto,
  });
  return toBookingModel(CreateBookingResponseDtoSchema.parse(payload));
}
