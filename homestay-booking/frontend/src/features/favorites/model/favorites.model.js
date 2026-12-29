export function toFavoriteRoomsModel(dto) {
  return dto.favorites || [];
}

export function toFavoriteIdsModel(dto) {
  return toFavoriteRoomsModel(dto).map((room) => Number(room.id));
}
