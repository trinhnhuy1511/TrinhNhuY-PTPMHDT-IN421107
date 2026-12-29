export function toRoomDetailModel(dto) {
  return {
    room: {
      ...dto.room,
      amenities: dto.room.amenities || [],
      images: dto.room.images || [],
    },
    units: dto.units || [],
    reviews: dto.reviews || [],
  };
}
