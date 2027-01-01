import { apiRequest } from "../../shared/api/api-client.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import { PaymentHistoryResponseDtoSchema } from "../dto/payment-history.dto.js";
import { toPaymentHistoryModel } from "../model/payment-history.model.js";

export async function getPaymentHistory(token) {
  try {
    const response = await apiRequest("/api/bookings/mine", { token });
    return toPaymentHistoryModel(PaymentHistoryResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}
