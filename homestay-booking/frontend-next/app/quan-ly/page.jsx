import { requireCurrentUser } from "../../features/auth/server/session.js";
import { getHostDashboard } from "../../features/host-dashboard/api/host-dashboard.api.js";
import HostDashboardPage from "../../features/host-dashboard/components/HostDashboardPage.jsx";
import { toApiError } from "../../features/shared/api/to-api-error.js";

export const dynamic = "force-dynamic";

export default async function HostManagementPage() {
  let initialData = null;
  let initialError = "";
  try {
    const { token } = await requireCurrentUser(["host"]);
    initialData = await getHostDashboard(token);
  } catch (error) {
    initialError = toApiError(error).message;
  }
  return <HostDashboardPage initialData={initialData} initialError={initialError} />;
}
