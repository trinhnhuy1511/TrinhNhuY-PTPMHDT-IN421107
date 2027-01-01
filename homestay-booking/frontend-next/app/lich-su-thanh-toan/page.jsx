import { getPaymentHistory } from "../../features/payment-history/api/payment-history.api.js";
import PaymentHistoryPage from "../../features/payment-history/components/PaymentHistoryPage.jsx";
import { requireCurrentUser } from "../../features/auth/server/session.js";
import { toApiError } from "../../features/shared/api/to-api-error.js";
import { filterAndPaginate, listQueryParams, matchesDateRange } from "../../features/shared/model/list-query.js";

export const dynamic = "force-dynamic";

export default async function PaymentsPage({ searchParams }) {
  const query = listQueryParams(await searchParams, ["method", "date_from", "date_to"]);
  const { token } = await requireCurrentUser(["guest"]);
  let bookings;
  try {
    bookings = await getPaymentHistory(token);
  } catch (error) {
    throw toApiError(error);
  }
  const pagination = filterAndPaginate(
    bookings,
    query,
    [],
    (booking, filters) => (!filters.method || booking.payment_method === filters.method)
      && matchesDateRange(booking.created_at, filters),
  );
  return <PaymentHistoryPage bookings={pagination.items} query={query} pagination={pagination} />;
}
