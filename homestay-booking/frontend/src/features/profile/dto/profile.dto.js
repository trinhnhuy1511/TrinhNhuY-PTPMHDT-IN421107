import { z } from 'zod';
import { AuthMessageResponseDto, AuthUserDto } from '../../auth/dto/auth.dto.js';

export const UpdateProfileRequestDtoSchema = z.object({
  name: z.string(),
  phone: z.string(),
});

export const ChangePasswordRequestDtoSchema = z.object({
  current_password: z.string(),
  new_password: z.string(),
  confirm_password: z.string(),
});

export class UpdateProfileRequestDto {
  constructor({ name, phone }) {
    this.name = name;
    this.phone = phone;
  }
}

export class ChangePasswordRequestDto {
  constructor({ currentPassword, newPassword, confirmPassword }) {
    this.current_password = currentPassword;
    this.new_password = newPassword;
    this.confirm_password = confirmPassword;
  }
}

export class AuthProfileResponseDto extends AuthMessageResponseDto {
  constructor({ user, message }) {
    super({ message });
    this.user = new AuthUserDto(user);
  }
}
