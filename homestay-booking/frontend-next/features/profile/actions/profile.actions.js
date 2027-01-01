"use server";

import { revalidatePath } from "next/cache";
import { toApiError } from "../../shared/api/to-api-error.js";
import { requireCurrentUser } from "../../auth/server/session.js";
import {
  ChangePasswordRequestDtoSchema,
  UpdateProfileRequestDtoSchema,
} from "../dto/profile.dto.js";
import { changePassword, updateProfile } from "../api/profile.api.js";

function formString(formData, name) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function validationError(result) {
  return { error: result.error.issues[0]?.message || "Vui lòng kiểm tra lại thông tin." };
}

export async function updateProfileAction(_previousState, formData) {
  try {
    const parsed = UpdateProfileRequestDtoSchema.safeParse({
      name: formString(formData, "name"),
      phone: formString(formData, "phone"),
    });
    if (!parsed.success) return validationError(parsed);

    const { token } = await requireCurrentUser();
    const result = await updateProfile(parsed.data, token);
    revalidatePath("/");
    return { user: result.user, message: result.message };
  } catch (error) {
    return { error: toApiError(error).message };
  }
}

export async function changePasswordAction(_previousState, formData) {
  try {
    const parsed = ChangePasswordRequestDtoSchema.safeParse({
      current_password: formString(formData, "current_password"),
      new_password: formString(formData, "new_password"),
      confirm_password: formString(formData, "confirm_password"),
    });
    if (!parsed.success) return validationError(parsed);

    const { token } = await requireCurrentUser();
    const result = await changePassword(parsed.data, token);
    revalidatePath("/");
    return { message: result.message };
  } catch (error) {
    return { error: toApiError(error).message };
  }
}
