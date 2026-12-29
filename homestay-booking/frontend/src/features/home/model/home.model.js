export function toHomeRoomsModel(dto) {
  const rooms = dto.rooms || [];
  return {
    rooms,
    pagination: dto.pagination || {
      page: 1,
      limit: 9,
      total: rooms.length,
      total_pages: 1,
    },
  };
}

export function toRoomSearchQuery(filters) {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.locationFilter) params.set('location', filters.locationFilter);
  if (filters.checkIn && filters.checkOut) {
    params.set('check_in', filters.checkIn);
    params.set('check_out', filters.checkOut);
  }
  if (filters.guests) params.set('guests', filters.guests);
  if (filters.bedrooms) params.set('bedrooms', filters.bedrooms);
  if (filters.priceRange === 'under_1m') {
    params.set('max_price', '1000000');
  } else if (filters.priceRange === '1m_1_5m') {
    params.set('min_price', '1000000');
    params.set('max_price', '1500000');
  } else if (filters.priceRange === 'over_1_5m') {
    params.set('min_price', '1500000');
  }
  if (filters.selectedAmenity) params.set('amenity', filters.selectedAmenity);
  if (filters.sort) params.set('sort', filters.sort);
  params.set('page', String(filters.page || 1));
  params.set('limit', '9');
  return params;
}
