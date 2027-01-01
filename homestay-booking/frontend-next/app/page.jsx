import { searchRooms } from "../features/home/api/home.api.js";
import HomeSearchClient from "../features/home/components/HomeSearchClient.jsx";
import { getCurrentFavoriteIds } from "../features/favorites/server/favorite-state.js";

export const dynamic = "force-dynamic";

function firstValue(value) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function HomePage({ searchParams }) {
  const params = await searchParams;
  const initialFilters = {
    query: firstValue(params?.query),
    locationFilter: firstValue(params?.locationFilter),
    checkIn: firstValue(params?.checkIn),
    checkOut: firstValue(params?.checkOut),
    guests: firstValue(params?.guests),
    bedrooms: firstValue(params?.bedrooms),
    priceRange: firstValue(params?.priceRange),
    selectedAmenity: firstValue(params?.selectedAmenity),
    sort: firstValue(params?.sort) || "newest",
    page: Math.max(1, Number(firstValue(params?.page)) || 1),
  };

  let initialData = null;
  let initialError = "";
  let favoriteIds = [];
  try {
    [initialData, favoriteIds] = await Promise.all([
      searchRooms(initialFilters),
      getCurrentFavoriteIds(),
    ]);
  } catch (error) {
    initialError = error.message;
  }

  return (
    <HomeSearchClient
      key={JSON.stringify(initialFilters)}
      initialData={initialData}
      initialError={initialError}
      initialFilters={initialFilters}
      favoriteIds={favoriteIds}
    />
  );
}
