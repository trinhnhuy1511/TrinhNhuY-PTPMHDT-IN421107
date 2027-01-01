import { getMyBookings } from "../../features/my-bookings/api/my-bookings.api.js";
import TripsListClient from "../../features/my-bookings/components/TripsListClient.jsx";
import { ListPagination, ListPageFilters } from "../../features/shared/components/ListPageControls.jsx";
import { filterAndPaginate, listQueryParams, matchesDateRange } from "../../features/shared/model/list-query.js";
import { requireCurrentUser } from "../../features/auth/server/session.js";
import { toApiError } from "../../features/shared/api/to-api-error.js";
import { Clock } from "lucide-react";
import { formatDateVN } from "../../features/shared/model/format.js";

export const dynamic = "force-dynamic";

export default async function TripsPage({ searchParams }) {
  const search = await searchParams;
  const query = listQueryParams(search, ["status", "date_from", "date_to"]);
  const { token } = await requireCurrentUser(["guest"]);
  let data;
  try {
    data = await getMyBookings(token);
  } catch (error) {
    throw toApiError(error);
  }
  const pagination = filterAndPaginate(
    data.bookings,
    query,
    [],
    (booking, filters) => (!filters.status
      || (filters.status === "no_show" ? Boolean(booking.no_show_at) : booking.status === filters.status))
      && matchesDateRange(booking.check_in, filters),
  );
  const path = "/chuyen-di";

  return (
    <div className="container" style={{ padding: "32px 0 48px" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Chuyến đi của tôi</h1>
          <p className="page-subtitle">
            Theo dõi lịch đặt phòng, nhận phòng, trả phòng (hoàn tiền nếu trả sớm) và đánh giá homestay.
          </p>
        </div>
        {data.today && (
          <span className="badge badge-navy">
            <Clock size={14} /> Hôm nay: {formatDateVN(data.today)}
          </span>
        )}
      </div>
      <ListPageFilters
        path={path}
        query={query}
        filterName="status"
        filterLabel="trạng thái"
        options={[
          { value: "confirmed", label: "Chờ nhận phòng" },
          { value: "checked_in", label: "Đã nhận phòng" },
          { value: "checked_out", label: "Đã trả phòng" },
          { value: "cancelled", label: "Đã hủy" },
          { value: "no_show", label: "Khách không đến" },
        ]}
      />
      {pagination.total === 0 ? (
        <div className="panel" style={{ textAlign: "center", padding: 48 }}>
          <h2 style={{ marginTop: 0, color: "var(--navy-900)" }}>
            {query.status || query.date_from || query.date_to ? "Không tìm thấy chuyến đi phù hợp" : "Bạn chưa có chuyến đi nào"}
          </h2>
          <p style={{ color: "var(--text-muted)" }}>Hãy khám phá homestay và chọn ngày phù hợp cho kỳ nghỉ của bạn.</p>
        </div>
      ) : (
        <>
          <TripsListClient bookings={pagination.items} />
          <ListPagination path={path} params={query} pagination={pagination} label="chuyến đi" />
        </>
      )}
    </div>
  );
}
