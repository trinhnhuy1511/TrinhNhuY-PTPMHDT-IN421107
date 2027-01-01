export function toRoomDetailModel(dto) {
  return {
    room: {
      ...dto.room,
      amenities: dto.room.amenities,
      images: dto.room.images,
    },
    units: dto.units.map((unit) => ({
      ...unit,
      amenities: unit.amenities,
      images: unit.images,
      booked_ranges: unit.booked_ranges,
    })),
    reviews: dto.reviews,
  };
}
