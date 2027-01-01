import { apiRequest } from "../../shared/api/api-client.js";
import { toApiError } from "../../shared/api/to-api-error.js";
import {
  AuthMessageResponseDtoSchema,
  AuthSessionResponseDtoSchema,
  AuthUserResponseDtoSchema,
  ForgotPasswordRequestDtoSchema,
  ForgotPasswordResponseDtoSchema,
  LoginRequestDtoSchema,
  RegisterRequestDtoSchema,
  ResetPasswordRequestDtoSchema,
} from "../dto/auth.dto.js";
import {
  toAuthMessageModel,
  toAuthSessionModel,
  toAuthUserResponseModel,
  toForgotPasswordModel,
} from "../model/auth.model.js";

export async function login(credentials) {
  try {
    const body = LoginRequestDtoSchema.parse(credentials);
    const response = await apiRequest("/api/auth/login", { method: "POST", body });
    return toAuthSessionModel(AuthSessionResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}

export async function register(details) {
  try {
    const body = RegisterRequestDtoSchema.parse(details);
    const response = await apiRequest("/api/auth/register", { method: "POST", body });
    return toAuthSessionModel(AuthSessionResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}

export async function requestPasswordReset(details) {
  try {
    const body = ForgotPasswordRequestDtoSchema.parse(details);
    const response = await apiRequest("/api/auth/forgot-password", { method: "POST", body });
    return toForgotPasswordModel(ForgotPasswordResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}

export async function resetPassword(details) {
  try {
    const body = ResetPasswordRequestDtoSchema.parse(details);
    const response = await apiRequest("/api/auth/reset-password", { method: "POST", body });
    return toAuthMessageModel(AuthMessageResponseDtoSchema.parse(response));
  } catch (error) {
    throw toApiError(error);
  }
}

export async function getCurrentUser(token) {
  try {
    if (!token) throw new Error("Vui lòng đăng nhập để tiếp tục.");
    const response = await apiRequest("/api/auth/me", { token });
    return toAuthUserResponseModel(AuthUserResponseDtoSchema.parse(response)).user;
  } catch (error) {
    throw toApiError(error);
  }
}
