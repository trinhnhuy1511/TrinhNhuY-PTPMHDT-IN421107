export function toCreateBookingRequestDto(input) {
  return {
    room_id: input.roomId,
    unit_id: input.unitId,
    check_in: input.checkIn,
    check_out: input.checkOut,
    guests_count: input.guestsCount,
    guest_note: input.guestNote,
    payment_method: input.paymentMethod,
  };
}

export function toBookingModel(dto) {
  return { ...dto.booking };
}
