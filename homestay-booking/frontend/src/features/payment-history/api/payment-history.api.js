import { apiRequest } from '../../../api/client.js';
import { PaymentHistoryResponseDtoSchema } from '../dto/payment-history.dto.js';
import { toPaymentHistoryModel } from '../model/payment-history.model.js';

export async function getPaymentHistory() {
  const response = await apiRequest('/api/bookings/mine');
  return toPaymentHistoryModel(PaymentHistoryResponseDtoSchema.parse(response));
}
