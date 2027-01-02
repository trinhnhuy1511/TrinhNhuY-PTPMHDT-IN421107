"use server";

import { revalidatePath } from "next/cache";
import { requireCurrentUser } from "../../auth/server/session.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import {
  deleteAdminReview,
  getAdminDashboard,
  setReviewVisibility,
  setRoomApproval,
  toggleAdminUser,
} from "../api/admin-dashboard.api.js";
import {
  AdminIdRequestDtoSchema,
  AdminReviewVisibilityRequestDtoSchema,
  AdminRoomApprovalRequestDtoSchema,
} from "../dto/admin-dashboard.dto.js";

async function adminAction(callback) {
  try {
    const { token } = await requireCurrentUser(["admin"]);
    const data = await callback(token);
    revalidatePath("/admin");
    revalidatePath("/");
    return { data };
  } catch (error) {
    return { error: toApiError(error).message };
  }
}

export async function getAdminDashboardAction() {
  return adminAction((token) => getAdminDashboard(token));
}

export async function toggleAdminUserAction(id) {
  const parsed = AdminIdRequestDtoSchema.safeParse({ id });
  if (!parsed.success) return { error: "Tài khoản không hợp lệ." };
  return adminAction((token) => toggleAdminUser(parsed.data.id, token));
}

export async function setRoomApprovalAction(id, status) {
  const parsedId = AdminIdRequestDtoSchema.safeParse({ id });
  const parsedStatus = AdminRoomApprovalRequestDtoSchema.safeParse({ status });
  if (!parsedId.success || !parsedStatus.success) return { error: "Trạng thái duyệt homestay không hợp lệ." };
  return adminAction(async (token) => {
    await setRoomApproval(parsedId.data.id, parsedStatus.data.status, token);
    return true;
  });
}

export async function setReviewVisibilityAction(id, hidden) {
  const parsedId = AdminIdRequestDtoSchema.safeParse({ id });
  const parsedVisibility = AdminReviewVisibilityRequestDtoSchema.safeParse({ hidden });
  if (!parsedId.success || !parsedVisibility.success) return { error: "Đánh giá không hợp lệ." };
  return adminAction(async (token) => {
    await setReviewVisibility(parsedId.data.id, parsedVisibility.data.hidden, token);
    return true;
  });
}

export async function deleteAdminReviewAction(id) {
  const parsed = AdminIdRequestDtoSchema.safeParse({ id });
  if (!parsed.success) return { error: "Đánh giá không hợp lệ." };
  return adminAction(async (token) => {
    await deleteAdminReview(parsed.data.id, token);
    return true;
  });
}
