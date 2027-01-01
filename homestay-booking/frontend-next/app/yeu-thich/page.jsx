import { getFavoriteRooms } from "../../features/favorites/api/favorites.api.js";
import FavoritesPage from "../../features/favorites/components/FavoritesPage.jsx";
import { requireCurrentUser } from "../../features/auth/server/session.js";
import { toApiError } from "../../features/shared/api/to-api-error.js";
import { filterAndPaginate, listQueryParams, matchesDateRange } from "../../features/shared/model/list-query.js";

export const dynamic = "force-dynamic";

export default async function FavoriteRoomsPage({ searchParams }) {
  const query = listQueryParams(await searchParams, ["location", "date_from", "date_to"]);
  const { token } = await requireCurrentUser(["guest"]);
  let rooms;
  try {
    rooms = await getFavoriteRooms(token);
  } catch (error) {
    throw toApiError(error);
  }
  const locations = [...new Set(rooms.map((room) => room.location).filter(Boolean))].sort();
  const pagination = filterAndPaginate(
    rooms,
    query,
    [],
    (room, filters) => (!filters.location || room.location === filters.location)
      && matchesDateRange(room.favorited_at, filters),
  );
  return <FavoritesPage rooms={pagination.items} locations={locations} query={query} pagination={pagination} />;
}
