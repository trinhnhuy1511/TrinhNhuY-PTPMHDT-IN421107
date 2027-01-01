import { toAuthUserModel } from "../../auth/model/auth.model.js";

export function toProfileResponseModel(dto) {
  return { user: toAuthUserModel(dto.user), message: dto.message };
}

export function toProfileMessageModel(dto) {
  return { message: dto.message };
}
