import { formatDateVN } from '../../../utils/format.js';

export function toHostDashboardModel(roomsDto, bookingsDto) {
  return {
    rooms: roomsDto.rooms || [],
    bookings: bookingsDto.bookings || [],
    today: bookingsDto.today || '',
  };
}

export function toHostRoomModel(dto) {
  return { ...dto.room };
}

export function toHostUnitModel(dto) {
  return { ...dto.unit };
}

export function toHostCheckInModel(dto) {
  return { booking: { ...dto.booking }, message: dto.message };
}

export function toHostNotificationsModel(bookings) {
  return bookings
    .filter((booking) => (
      (booking.status === 'confirmed' && !booking.no_show_at) ||
      (booking.status === 'checked_in' && booking.checkout_requested)
    ))
    .map((booking) => {
      const checkoutRequested = booking.status === 'checked_in' && booking.checkout_requested;
      return {
        id: booking.id,
        title: checkoutRequested ? 'Khách yêu cầu trả phòng' : 'Đơn chờ nhận phòng',
        description: `${booking.guest_name} · ${booking.room_title}`,
        date: checkoutRequested ? booking.checkout_requested_at : booking.check_in,
        dateLabel: checkoutRequested
          ? `Yêu cầu lúc ${booking.checkout_requested_at || ''}`
          : `Nhận phòng ${formatDateVN(booking.check_in)}`,
        icon: checkoutRequested ? 'checkout' : 'checkin',
      };
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
