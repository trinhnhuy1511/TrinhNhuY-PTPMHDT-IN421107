import { notFound } from "next/navigation";
import { getRoomDetail } from "../../../features/room-detail/api/room-detail.api.js";
import RoomDetailPage from "../../../features/room-detail/components/RoomDetailPage.jsx";
import { toApiError } from "../../../features/shared/api/to-api-error.js";
import { getCurrentFavoriteIds } from "../../../features/favorites/server/favorite-state.js";

export const dynamic = "force-dynamic";

function firstValue(value) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function RoomPage({ params, searchParams }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const roomId = Number(id);
  if (!Number.isInteger(roomId) || roomId <= 0) notFound();

  const checkIn = firstValue(query?.check_in);
  const checkOut = firstValue(query?.check_out);
  const guestsCount = String(Math.max(1, Number(firstValue(query?.guests)) || 2));
  const initialDates = { checkIn, checkOut, guestsCount };

  let detail;
  let favoriteIds;
  try {
    [detail, favoriteIds] = await Promise.all([
      getRoomDetail(roomId, initialDates),
      getCurrentFavoriteIds(),
    ]);
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.status === 404) notFound();
    return (
      <div className="container" style={{ padding: "48px 20px" }}>
        <div className="panel" role="alert" style={{ textAlign: "center" }}>
          <h1 className="page-title">Không tải được thông tin homestay</h1>
          <p>{apiError.message}</p>
          <a className="btn btn-primary" href="/">Quay lại trang chủ</a>
        </div>
      </div>
    );
  }

  return <RoomDetailPage detail={detail} initialDates={initialDates} isFavorite={favoriteIds.includes(roomId)} />;
}
