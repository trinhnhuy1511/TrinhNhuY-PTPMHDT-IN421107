import { apiRequest } from '../../../api/client.js';
import {
  AuthMessageResponseDtoSchema,
  AuthSessionResponseDtoSchema,
  AuthUserResponseDtoSchema,
  ForgotPasswordRequestDtoSchema,
  ForgotPasswordResponseDtoSchema,
  LoginRequestDtoSchema,
  RegisterRequestDtoSchema,
  ResetPasswordRequestDtoSchema,
} from '../dto/auth.dto.js';
import {
  toAuthMessageModel,
  toAuthSessionModel,
  toAuthUserResponseModel,
  toForgotPasswordModel,
} from '../model/auth.model.js';

export async function login(credentials) {
  const body = LoginRequestDtoSchema.parse(credentials);
  const response = await apiRequest('/api/auth/login', { method: 'POST', body });
  return toAuthSessionModel(AuthSessionResponseDtoSchema.parse(response));
}

export async function register(details) {
  const body = RegisterRequestDtoSchema.parse(details);
  const response = await apiRequest('/api/auth/register', { method: 'POST', body });
  return toAuthSessionModel(AuthSessionResponseDtoSchema.parse(response));
}

export async function requestPasswordReset(details) {
  const body = ForgotPasswordRequestDtoSchema.parse(details);
  const response = await apiRequest('/api/auth/forgot-password', { method: 'POST', body });
  return toForgotPasswordModel(ForgotPasswordResponseDtoSchema.parse(response));
}

export async function resetPassword(details) {
  const body = ResetPasswordRequestDtoSchema.parse(details);
  const response = await apiRequest('/api/auth/reset-password', { method: 'POST', body });
  return toAuthMessageModel(AuthMessageResponseDtoSchema.parse(response));
}

export async function getCurrentUser() {
  const response = await apiRequest('/api/auth/me');
  return toAuthUserResponseModel(AuthUserResponseDtoSchema.parse(response)).user;
}
