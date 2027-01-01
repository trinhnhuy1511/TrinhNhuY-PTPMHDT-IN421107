import { apiRequest } from "../../shared/api/api-client.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import { CreateBookingRequestDtoSchema, CreateBookingResponseDtoSchema } from "../dto/booking.dto.js";
import { toBookingModel, toCreateBookingRequestDto } from "../model/booking.model.js";

export async function createRoomBooking(input, token) {
  try {
    const body = CreateBookingRequestDtoSchema.parse(toCreateBookingRequestDto(input));
    const response = await apiRequest("/api/bookings", { method: "POST", body, token });
    return toBookingModel(CreateBookingResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}
