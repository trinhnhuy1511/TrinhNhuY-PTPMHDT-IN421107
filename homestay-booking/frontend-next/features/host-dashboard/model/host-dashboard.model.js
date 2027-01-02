function amount(value) {
  const parsed = Number(value || 0);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function getBookingRevenue(booking) {
  if (booking.status === "cancelled") return 0;
  if (booking.no_show_at) {
    return booking.deposit_status === "forfeited" ? amount(booking.deposit_amount) : 0;
  }
  return amount(booking.final_price ?? booking.total_price);
}

function getBookingNights(booking) {
  if (booking.status === "cancelled" || booking.no_show_at) return 0;
  const previewNights = booking.status === "checked_in"
    ? booking.early_checkout_preview?.actual_nights
    : undefined;
  const nights = previewNights ?? booking.actual_nights ?? booking.nights;
  return amount(nights);
}

function getRecentMonthKeys(today) {
  const currentMonth = String(today || new Date().toISOString().slice(0, 10)).slice(0, 7);
  const currentDate = new Date(`${currentMonth}-01T12:00:00`);
  if (Number.isNaN(currentDate.getTime())) return [];
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(currentDate);
    date.setMonth(currentDate.getMonth() - 5 + index);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  });
}

export function toHostRevenueModel({ rooms = [], bookings = [], today, homestayId, month } = {}) {
  const recentMonths = getRecentMonthKeys(today);
  const roomIds = new Set(rooms.map((room) => Number(room.id)));
  const requestedHomestayId = homestayId && homestayId !== "all" ? Number(homestayId) : null;
  const selectedHomestayId = requestedHomestayId !== null && roomIds.has(requestedHomestayId)
    ? requestedHomestayId
    : null;
  const selectedMonth = recentMonths.includes(month) ? month : "all";
  const selectedRooms = rooms.filter((room) =>
    selectedHomestayId === null || Number(room.id) === selectedHomestayId
  );
  const roomNames = new Map(rooms.map((room) => [Number(room.id), room.title || "Homestay"]));
  const currentMonthKey = recentMonths.at(-1) || "";
  const ownedBookings = bookings.filter((booking) => {
    const roomId = Number(booking.room_id);
    return roomIds.has(roomId) &&
      (selectedHomestayId === null || roomId === selectedHomestayId) &&
      recentMonths.includes(String(booking.check_in || "").slice(0, 7));
  });

  const months = recentMonths.map((key) => {
    const monthBookings = ownedBookings.filter((booking) => String(booking.check_in || "").startsWith(key));
    const date = new Date(`${key}-01T12:00:00`);
    return {
      key,
      label: `T${String(date.getMonth() + 1).padStart(2, "0")}`,
      revenue: monthBookings.reduce((total, booking) => total + getBookingRevenue(booking), 0),
      isCurrent: key === currentMonthKey,
    };
  });

  const sixMonthRevenue = ownedBookings.reduce((total, booking) => total + getBookingRevenue(booking), 0);
  const revenueBookings = ownedBookings.filter((booking) => getBookingRevenue(booking) > 0);
  const currentMonthRevenue = ownedBookings
    .filter((booking) => String(booking.check_in || "").startsWith(currentMonthKey))
    .reduce((total, booking) => total + getBookingRevenue(booking), 0);
  const earlyRefunds = ownedBookings.reduce((total, booking) =>
    total + (booking.status === "checked_out" ? amount(booking.refund_amount) : 0), 0);
  const retainedDeposits = ownedBookings.reduce((total, booking) =>
    total + (booking.no_show_at && booking.deposit_status === "forfeited" ? amount(booking.deposit_amount) : 0), 0);

  const periodBookings = selectedMonth === "all"
    ? ownedBookings
    : ownedBookings.filter((booking) => String(booking.check_in || "").startsWith(selectedMonth));
  const periodRevenue = periodBookings.reduce((total, booking) => total + getBookingRevenue(booking), 0);
  const byHomestay = selectedRooms.map((room) => {
    const roomBookings = periodBookings.filter((booking) => Number(booking.room_id) === Number(room.id));
    const roomRevenue = roomBookings.reduce((total, booking) => total + getBookingRevenue(booking), 0);
    return {
      id: room.id,
      name: room.title,
      orderCount: roomBookings.filter((booking) => getBookingRevenue(booking) > 0).length,
      nights: roomBookings.reduce((total, booking) => total + getBookingNights(booking), 0),
      revenue: roomRevenue,
      percentage: periodRevenue > 0 ? (roomRevenue / periodRevenue) * 100 : 0,
    };
  });

  const orders = periodBookings
    .map((booking) => ({
      id: booking.id,
      guest: booking.guest_name || "—",
      room: [roomNames.get(Number(booking.room_id)), booking.unit_name].filter(Boolean).join(" · "),
      checkIn: booking.check_in,
      checkOut: booking.check_out,
      status: booking.no_show_at ? "no_show" : booking.status,
      amount: getBookingRevenue(booking),
    }))
    .sort((a, b) => String(b.checkIn).localeCompare(String(a.checkIn)) || Number(b.id) - Number(a.id));

  return {
    months,
    selectedMonth,
    recentMonths,
    byHomestay,
    orders,
    summary: {
      currentMonth: currentMonthRevenue,
      sixMonths: sixMonthRevenue,
      orderCount: revenueBookings.length,
      averageOrder: revenueBookings.length ? sixMonthRevenue / revenueBookings.length : 0,
      earlyRefunds,
      retainedDeposits,
    },
  };
}

export function toHostDashboardModel(roomsDto, bookingsDto) {
  return {
    rooms: roomsDto.rooms || [],
    bookings: bookingsDto.bookings || [],
    today: bookingsDto.today || "",
  };
}

export function toHostNotificationsModel(bookings) {
  return bookings
    .filter((booking) =>
      (booking.status === "confirmed" && !booking.no_show_at) ||
      (booking.status === "checked_in" && booking.checkout_requested)
    )
    .map((booking) => ({
      id: booking.id,
      bookingId: booking.id,
      title: booking.checkout_requested ? "Khách yêu cầu trả phòng" : "Đơn chờ nhận phòng",
      description: `${booking.guest_name || "Khách"} · ${booking.room_title || "Homestay"}`,
      date: booking.checkout_requested_at || booking.check_in || "",
      icon: booking.checkout_requested ? "checkout" : "checkin",
    }))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
