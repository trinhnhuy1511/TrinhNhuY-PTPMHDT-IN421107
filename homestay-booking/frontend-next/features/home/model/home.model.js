export function toHomeRoomsModel(dto) {
  return {
    rooms: dto.rooms.map((room) => ({
      ...room,
      images: room.images,
      amenities: room.amenities,
    })),
    pagination: dto.pagination,
  };
}

export function toRoomSearchQuery(filters) {
  const params = new URLSearchParams();
  const query = String(filters.query || "").trim();
  if (query) params.set("q", query);
  if (filters.locationFilter) params.set("location", filters.locationFilter);
  if (filters.checkIn && filters.checkOut) {
    params.set("check_in", filters.checkIn);
    params.set("check_out", filters.checkOut);
  }
  if (filters.guests) params.set("guests", String(filters.guests));
  if (filters.bedrooms) params.set("bedrooms", filters.bedrooms);
  if (filters.priceRange === "under_1m") {
    params.set("max_price", "1000000");
  } else if (filters.priceRange === "1m_1_5m") {
    params.set("min_price", "1000000");
    params.set("max_price", "1500000");
  } else if (filters.priceRange === "over_1_5m") {
    params.set("min_price", "1500000");
  }
  if (filters.selectedAmenity) params.set("amenity", filters.selectedAmenity);
  if (filters.sort) params.set("sort", filters.sort);
  params.set("page", String(filters.page || 1));
  params.set("limit", "9");
  return params;
}
