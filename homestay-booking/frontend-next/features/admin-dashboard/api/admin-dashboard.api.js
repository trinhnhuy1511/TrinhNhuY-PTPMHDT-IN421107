import { apiRequest } from "../../shared/api/api-client.js";
import {
  AdminReviewsResponseDtoSchema,
  AdminReviewVisibilityRequestDtoSchema,
  AdminRoomApprovalRequestDtoSchema,
  AdminRoomsResponseDtoSchema,
  AdminStatsResponseDtoSchema,
  AdminToggleUserResponseDtoSchema,
  AdminUsersResponseDtoSchema,
} from "../dto/admin-dashboard.dto.js";
import { toAdminDashboardModel } from "../model/admin-dashboard.model.js";

export async function getAdminDashboard(token) {
  const [statsResponse, usersResponse, roomsResponse, reviewsResponse] = await Promise.all([
    apiRequest("/api/admin/stats", { token }),
    apiRequest("/api/admin/users", { token }),
    apiRequest("/api/admin/rooms", { token }),
    apiRequest("/api/admin/reviews", { token }),
  ]);
  return toAdminDashboardModel(
    AdminStatsResponseDtoSchema.parse(statsResponse),
    AdminUsersResponseDtoSchema.parse(usersResponse),
    AdminRoomsResponseDtoSchema.parse(roomsResponse),
    AdminReviewsResponseDtoSchema.parse(reviewsResponse)
  );
}

export async function toggleAdminUser(userId, token) {
  return AdminToggleUserResponseDtoSchema.parse(await apiRequest(`/api/admin/users/${userId}/toggle`, { method: "PATCH", token }));
}

export async function setRoomApproval(roomId, status, token) {
  const body = AdminRoomApprovalRequestDtoSchema.parse({ status });
  await apiRequest(`/api/admin/rooms/${roomId}/approval`, { method: "PATCH", body, token });
}

export async function setReviewVisibility(reviewId, hidden, token) {
  const body = AdminReviewVisibilityRequestDtoSchema.parse({ hidden });
  await apiRequest(`/api/admin/reviews/${reviewId}/visibility`, { method: "PATCH", body, token });
}

export async function deleteAdminReview(reviewId, token) {
  await apiRequest(`/api/admin/reviews/${reviewId}`, { method: "DELETE", token });
}
