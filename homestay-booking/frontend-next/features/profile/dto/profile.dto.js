import { z } from "zod";
import {
  AuthMessageResponseDtoSchema,
  AuthUserResponseDtoSchema,
  PasswordSchema,
} from "../../auth/dto/auth.dto.js";

export const UpdateProfileRequestDtoSchema = z.object({
  name: z.string().trim().min(2, "Họ tên phải có ít nhất 2 ký tự."),
  phone: z.string().trim(),
});

export const ChangePasswordRequestDtoSchema = z.object({
  current_password: z.string().min(1, "Vui lòng nhập đầy đủ mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu."),
  new_password: PasswordSchema,
  confirm_password: z.string(),
}).superRefine((passwords, context) => {
  if (passwords.new_password !== passwords.confirm_password) {
    context.addIssue({
      code: "custom",
      path: ["confirm_password"],
      message: "Xác nhận mật khẩu mới không khớp.",
    });
  }
  if (passwords.current_password && passwords.new_password === passwords.current_password) {
    context.addIssue({
      code: "custom",
      path: ["new_password"],
      message: "Mật khẩu mới phải khác mật khẩu hiện tại.",
    });
  }
});

export const ProfileResponseDtoSchema = AuthUserResponseDtoSchema.extend({
  message: z.string(),
});

export const ProfileMessageResponseDtoSchema = AuthMessageResponseDtoSchema;
