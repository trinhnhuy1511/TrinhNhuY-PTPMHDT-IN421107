"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  ForgotPasswordRequestDtoSchema,
  LoginRequestDtoSchema,
  RegisterRequestDtoSchema,
  ResetPasswordRequestDtoSchema,
} from "../dto/auth.dto.js";
import {
  login,
  register,
  requestPasswordReset,
  resetPassword,
} from "../api/auth.api.js";
import { AUTH_COOKIE_MAX_AGE, AUTH_COOKIE_NAME } from "../model/auth-session.js";
import { toApiError } from "../../shared/api/to-api-error.js";

function formString(formData, name) {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function validationError(mode, result) {
  return {
    mode,
    error: result.error.issues[0]?.message || "Vui lòng kiểm tra lại thông tin.",
  };
}

async function setSessionCookie(token) {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: AUTH_COOKIE_MAX_AGE,
  });
  revalidatePath("/");
}

function getResetUrlForFrontend(resetUrl) {
  if (!resetUrl) return "";
  const source = new URL(resetUrl);
  if (process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_APP_URL) {
    throw new Error("Thiếu NEXT_PUBLIC_APP_URL để tạo liên kết đặt lại mật khẩu.");
  }
  const appOrigin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return new URL(`${source.pathname}${source.search}${source.hash}`, appOrigin).toString();
}

export async function authAction(_previousState, formData) {
  const mode = formString(formData, "mode");

  try {
    if (mode === "login") {
      const parsed = LoginRequestDtoSchema.safeParse({
        email: formString(formData, "email"),
        password: formString(formData, "password"),
      });
      if (!parsed.success) return validationError(mode, parsed);
      const session = await login(parsed.data);
      await setSessionCookie(session.token);
      return { mode, authenticated: true, user: session.user };
    }

    if (mode === "register") {
      const parsed = RegisterRequestDtoSchema.safeParse({
        name: formString(formData, "name"),
        email: formString(formData, "email"),
        password: formString(formData, "password"),
        role: formString(formData, "role"),
        phone: formString(formData, "phone"),
      });
      if (!parsed.success) return validationError(mode, parsed);
      const session = await register(parsed.data);
      await setSessionCookie(session.token);
      return { mode, authenticated: true, user: session.user };
    }

    if (mode === "forgot") {
      const parsed = ForgotPasswordRequestDtoSchema.safeParse({
        email: formString(formData, "email"),
      });
      if (!parsed.success) return validationError(mode, parsed);
      const result = await requestPasswordReset(parsed.data);
      return {
        mode,
        success: result.message,
        resetUrl: getResetUrlForFrontend(result.reset_url),
      };
    }

    if (mode === "reset") {
      const parsed = ResetPasswordRequestDtoSchema.safeParse({
        token: formString(formData, "token"),
        password: formString(formData, "password"),
        confirmPassword: formString(formData, "confirmPassword"),
      });
      if (!parsed.success) return validationError(mode, parsed);
      const result = await resetPassword(parsed.data);
      return { mode, success: result.message, resetComplete: true };
    }

    return { mode, error: "Thao tác xác thực không hợp lệ." };
  } catch (error) {
    return { mode, error: toApiError(error).message };
  }
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete(AUTH_COOKIE_NAME);
  revalidatePath("/");
  redirect("/");
}
