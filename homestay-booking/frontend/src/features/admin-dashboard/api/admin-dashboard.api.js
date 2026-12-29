import { apiRequest } from '../../../api/client.js';
import {
  AdminReviewsResponseDtoSchema,
  AdminReviewVisibilityRequestDtoSchema,
  AdminRoomApprovalRequestDtoSchema,
  AdminRoomsResponseDtoSchema,
  AdminStatsResponseDtoSchema,
  AdminToggleUserResponseDtoSchema,
  AdminUsersResponseDtoSchema,
} from '../dto/admin-dashboard.dto.js';
import { toAdminDashboardModel } from '../model/admin-dashboard.model.js';

export async function getAdminDashboard() {
  const [statsResponse, usersResponse, roomsResponse, reviewsResponse] = await Promise.all([
    apiRequest('/api/admin/stats'),
    apiRequest('/api/admin/users'),
    apiRequest('/api/admin/rooms'),
    apiRequest('/api/admin/reviews'),
  ]);
  return toAdminDashboardModel(
    AdminStatsResponseDtoSchema.parse(statsResponse),
    AdminUsersResponseDtoSchema.parse(usersResponse),
    AdminRoomsResponseDtoSchema.parse(roomsResponse),
    AdminReviewsResponseDtoSchema.parse(reviewsResponse)
  );
}

export async function toggleAdminUser(userId) {
  return AdminToggleUserResponseDtoSchema.parse(
    await apiRequest(`/api/admin/users/${userId}/toggle`, { method: 'PATCH' })
  );
}

export async function setRoomApproval(roomId, status) {
  const body = AdminRoomApprovalRequestDtoSchema.parse({ status });
  await apiRequest(`/api/admin/rooms/${roomId}/approval`, {
    method: 'PATCH',
    body,
  });
}

export async function setReviewVisibility(reviewId, hidden) {
  const body = AdminReviewVisibilityRequestDtoSchema.parse({ hidden });
  await apiRequest(`/api/admin/reviews/${reviewId}/visibility`, {
    method: 'PATCH',
    body,
  });
}

export async function deleteAdminReview(reviewId) {
  await apiRequest(`/api/admin/reviews/${reviewId}`, { method: 'DELETE' });
}
