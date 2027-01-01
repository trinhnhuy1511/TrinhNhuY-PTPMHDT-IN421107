import { apiRequest } from "../../shared/api/api-client.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import {
  ChangePasswordRequestDtoSchema,
  ProfileMessageResponseDtoSchema,
  ProfileResponseDtoSchema,
  UpdateProfileRequestDtoSchema,
} from "../dto/profile.dto.js";
import { toProfileMessageModel, toProfileResponseModel } from "../model/profile.model.js";

export async function updateProfile(profile, token) {
  try {
    const body = UpdateProfileRequestDtoSchema.parse(profile);
    const response = await apiRequest("/api/auth/profile", {
      method: "PUT",
      body,
      token,
    });
    return toProfileResponseModel(ProfileResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}

export async function changePassword(passwords, token) {
  try {
    const body = ChangePasswordRequestDtoSchema.parse(passwords);
    const response = await apiRequest("/api/auth/change-password", {
      method: "POST",
      body,
      token,
    });
    return toProfileMessageModel(ProfileMessageResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}
