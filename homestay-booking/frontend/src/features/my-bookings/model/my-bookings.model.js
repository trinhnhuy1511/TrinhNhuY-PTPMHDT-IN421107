export function toMyBookingsModel(dto) {
  return {
    bookings: dto.bookings || [],
    today: dto.today || '',
  };
}

export function toCheckoutModel(dto) {
  return {
    ...dto,
    booking: dto.booking ? { ...dto.booking } : undefined,
  };
}

export function toReviewModel(dto) {
  return { ...dto.review };
}
