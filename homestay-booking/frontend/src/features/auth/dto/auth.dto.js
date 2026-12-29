import { z } from 'zod';

const userDtoSchema = z.object({
  id: z.coerce.number(),
  name: z.string(),
  email: z.string(),
  role: z.enum(['guest', 'host', 'admin']),
  phone: z.string().nullable().optional(),
  is_active: z.union([z.boolean(), z.number()]).optional(),
  created_at: z.string().optional(),
}).passthrough();

export const LoginRequestDtoSchema = z.object({
  email: z.string(),
  password: z.string(),
});

export const RegisterRequestDtoSchema = z.object({
  name: z.string(),
  email: z.string(),
  password: z.string(),
  role: z.enum(['guest', 'host']),
  phone: z.string(),
});

export const ForgotPasswordRequestDtoSchema = z.object({ email: z.string() });
export const ResetPasswordRequestDtoSchema = z.object({
  token: z.string(),
  password: z.string(),
  confirmPassword: z.string(),
});

export const AuthSessionResponseDtoSchema = z.object({
  user: userDtoSchema,
  token: z.string(),
});

export const AuthUserResponseDtoSchema = z.object({ user: userDtoSchema });

export const AuthMessageResponseDtoSchema = z.object({ message: z.string() });

export const ForgotPasswordResponseDtoSchema = AuthMessageResponseDtoSchema.extend({
  reset_url: z.string().nullable().optional(),
});

export class LoginRequestDto {
  constructor({ email, password }) {
    this.email = email;
    this.password = password;
  }
}

export class RegisterRequestDto {
  constructor({ name, email, password, role, phone }) {
    this.name = name;
    this.email = email;
    this.password = password;
    this.role = role;
    this.phone = phone;
  }
}

export class ForgotPasswordRequestDto {
  constructor({ email }) {
    this.email = email;
  }
}

export class ResetPasswordRequestDto {
  constructor({ token, password, confirmPassword }) {
    this.token = token;
    this.password = password;
    this.confirmPassword = confirmPassword;
  }
}

export class AuthUserDto {
  constructor(user) {
    this.id = user.id;
    this.name = user.name;
    this.email = user.email;
    this.role = user.role;
    this.phone = user.phone;
    this.is_active = user.is_active;
    this.created_at = user.created_at;
  }
}

export class AuthSessionResponseDto {
  constructor({ user, token }) {
    this.user = new AuthUserDto(user);
    this.token = token;
  }
}

export class AuthUserResponseDto {
  constructor({ user }) {
    this.user = new AuthUserDto(user);
  }
}

export class AuthMessageResponseDto {
  constructor({ message }) {
    this.message = message;
  }
}

export class ForgotPasswordResponseDto extends AuthMessageResponseDto {
  constructor({ message, reset_url }) {
    super({ message });
    this.reset_url = reset_url || '';
  }
}
