export function toAuthUserModel(dto) {
  return {
    id: dto.id,
    name: dto.name,
    email: dto.email,
    role: dto.role,
    phone: dto.phone || "",
    is_active: dto.is_active,
    created_at: dto.created_at,
  };
}

export function toAuthSessionModel(dto) {
  return { user: toAuthUserModel(dto.user), token: dto.token };
}

export function toAuthUserResponseModel(dto) {
  return { user: toAuthUserModel(dto.user) };
}

export function toAuthMessageModel(dto) {
  return { message: dto.message };
}

export function toForgotPasswordModel(dto) {
  return { message: dto.message, reset_url: dto.reset_url || "" };
}
