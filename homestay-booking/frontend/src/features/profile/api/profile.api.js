import { z } from 'zod';
import { apiRequest } from '../../../api/client.js';
import { AuthUserResponseDtoSchema } from '../../auth/dto/auth.dto.js';
import {
  ChangePasswordRequestDtoSchema,
  UpdateProfileRequestDtoSchema,
} from '../dto/profile.dto.js';
import { toProfileMessageModel, toProfileResponseModel } from '../model/profile.model.js';

const messageResponseDtoSchema = z.object({ message: z.string() });
const profileResponseDtoSchema = AuthUserResponseDtoSchema.extend({ message: z.string() });

export async function updateProfile(profile) {
  const body = UpdateProfileRequestDtoSchema.parse(profile);
  const response = await apiRequest('/api/auth/profile', { method: 'PUT', body });
  return toProfileResponseModel(profileResponseDtoSchema.parse(response));
}

export async function changePassword(passwords) {
  const body = ChangePasswordRequestDtoSchema.parse(passwords);
  const response = await apiRequest('/api/auth/change-password', { method: 'POST', body });
  return toProfileMessageModel(messageResponseDtoSchema.parse(response));
}
