export function toPaymentHistoryModel(dto) {
  return (dto.bookings || [])
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
