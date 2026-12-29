export function toAdminDashboardModel(statsDto, usersDto, roomsDto, reviewsDto) {
  return {
    stats: statsDto.stats || { users: 0, homestays: 0, bookings: 0 },
    revenue: statsDto.revenue_by_month || [],
    users: usersDto.users || [],
    rooms: roomsDto.rooms || [],
    reviews: reviewsDto.reviews || [],
  };
}
