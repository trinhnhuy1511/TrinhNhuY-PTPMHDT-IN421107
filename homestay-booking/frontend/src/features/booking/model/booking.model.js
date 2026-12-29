export function toCreateBookingRequestDto({
  roomId,
  unitId,
  checkIn,
  checkOut,
  guestsCount,
  guestNote,
  paymentMethod,
}) {
  return {
    room_id: roomId,
    unit_id: unitId,
    check_in: checkIn,
    check_out: checkOut,
    guests_count: guestsCount,
    guest_note: guestNote,
    payment_method: paymentMethod,
  };
}

export function toBookingModel(dto) {
  return { ...dto.booking };
}
