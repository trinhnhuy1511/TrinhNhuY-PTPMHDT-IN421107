import { z } from "zod";

export const AuthUserDtoSchema = z.object({
  id: z.coerce.number().int().positive(),
  name: z.string(),
  email: z.string().email(),
  role: z.enum(["guest", "host", "admin"]),
  phone: z.string().nullable().optional(),
  is_active: z.union([z.boolean(), z.number()]).nullable().optional(),
  created_at: z.string().nullable().optional(),
}).passthrough();

export const PasswordSchema = z
  .string()
  .min(6, "Mật khẩu phải có ít nhất 6 ký tự.")
  .regex(/[A-Z]/, "Mật khẩu cần có chữ hoa, chữ số và ký tự đặc biệt.")
  .regex(/[0-9]/, "Mật khẩu cần có chữ hoa, chữ số và ký tự đặc biệt.")
  .regex(/[^a-zA-Z0-9]/, "Mật khẩu cần có chữ hoa, chữ số và ký tự đặc biệt.");

export const LoginRequestDtoSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
  password: z.string().min(1, "Vui lòng nhập đầy đủ email và mật khẩu."),
});

export const RegisterRequestDtoSchema = z.object({
  name: z.string().trim().min(2, "Họ tên phải có ít nhất 2 ký tự."),
  email: z.string().trim().email("Email không hợp lệ."),
  password: PasswordSchema,
  role: z.enum(["guest", "host"]),
  phone: z.string().trim(),
});

export const ForgotPasswordRequestDtoSchema = z.object({
  email: z.string().trim().email("Vui lòng nhập email hợp lệ."),
});

export const ResetPasswordRequestDtoSchema = z.object({
  token: z.string().min(1, "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn."),
  password: PasswordSchema,
  confirmPassword: z.string(),
}).superRefine((details, context) => {
  if (details.password !== details.confirmPassword) {
    context.addIssue({
      code: "custom",
      path: ["confirmPassword"],
      message: "Xác nhận mật khẩu mới không khớp.",
    });
  }
});

export const AuthSessionResponseDtoSchema = z.object({
  user: AuthUserDtoSchema,
  token: z.string().min(1),
});

export const AuthUserResponseDtoSchema = z.object({ user: AuthUserDtoSchema });

export const AuthMessageResponseDtoSchema = z.object({ message: z.string() });

export const ForgotPasswordResponseDtoSchema = AuthMessageResponseDtoSchema.extend({
  reset_url: z.string().nullable().optional(),
});
