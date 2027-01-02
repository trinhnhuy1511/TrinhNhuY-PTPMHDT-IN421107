import { requireCurrentUser } from "../../features/auth/server/session.js";
import { getAdminDashboard } from "../../features/admin-dashboard/api/admin-dashboard.api.js";
import AdminDashboardPage from "../../features/admin-dashboard/components/AdminDashboardPage.jsx";
import { toApiError } from "../../features/shared/api/to-api-error.js";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  let initialData = null;
  let initialError = "";
  try {
    const { token } = await requireCurrentUser(["admin"]);
    initialData = await getAdminDashboard(token);
  } catch (error) {
    initialError = toApiError(error).message;
  }
  return <AdminDashboardPage initialData={initialData} initialError={initialError} />;
}
