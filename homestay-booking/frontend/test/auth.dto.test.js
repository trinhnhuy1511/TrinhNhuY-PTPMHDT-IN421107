import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AuthSessionResponseDto,
  AuthUserResponseDto,
  ForgotPasswordRequestDto,
  ForgotPasswordResponseDto,
  LoginRequestDto,
  RegisterRequestDto,
  ResetPasswordRequestDto,
} from '../src/features/auth/dto/auth.dto.js';
import {
  AuthProfileResponseDto,
  ChangePasswordRequestDto,
  UpdateProfileRequestDto,
} from '../src/features/profile/dto/profile.dto.js';
import {
  AuthSessionResponseDtoSchema,
  LoginRequestDtoSchema,
} from '../src/features/auth/dto/auth.dto.js';

test('auth feature validates login and session DTOs before mapping', () => {
  assert.deepEqual(LoginRequestDtoSchema.parse({
    email: 'guest@test.local',
    password: 'Strong-Pass9!',
  }), {
    email: 'guest@test.local',
    password: 'Strong-Pass9!',
  });
  assert.throws(() => LoginRequestDtoSchema.parse({ email: 'guest@test.local' }));

  const session = AuthSessionResponseDtoSchema.parse({
    user: {
      id: 7,
      name: 'Guest',
      email: 'guest@test.local',
      role: 'guest',
      phone: null,
    },
    token: 'jwt',
  });
  assert.equal(session.user.id, 7);
});

test('auth request DTOs preserve API payload field names and values', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(new LoginRequestDto({
    email: 'guest@test.local',
    password: 'Strong-Pass9!',
  }))), {
    email: 'guest@test.local',
    password: 'Strong-Pass9!',
  });
  assert.deepEqual(JSON.parse(JSON.stringify(new RegisterRequestDto({
    name: 'Guest',
    email: 'guest@test.local',
    password: 'Strong-Pass9!',
    role: 'guest',
    phone: '0900000000',
  }))), {
    name: 'Guest',
    email: 'guest@test.local',
    password: 'Strong-Pass9!',
    role: 'guest',
    phone: '0900000000',
  });
  assert.deepEqual(JSON.parse(JSON.stringify(new ForgotPasswordRequestDto({ email: 'guest@test.local' }))), {
    email: 'guest@test.local',
  });
  assert.deepEqual(JSON.parse(JSON.stringify(new ResetPasswordRequestDto({
    token: 'reset-token',
    password: 'New-Strong9!',
    confirmPassword: 'New-Strong9!',
  }))), {
    token: 'reset-token',
    password: 'New-Strong9!',
    confirmPassword: 'New-Strong9!',
  });
  assert.deepEqual(JSON.parse(JSON.stringify(new UpdateProfileRequestDto({
    name: 'Guest',
    phone: '0900000000',
  }))), {
    name: 'Guest',
    phone: '0900000000',
  });
  assert.deepEqual(JSON.parse(JSON.stringify(new ChangePasswordRequestDto({
    currentPassword: 'Old-Strong9!',
    newPassword: 'New-Strong9!',
    confirmPassword: 'New-Strong9!',
  }))), {
    current_password: 'Old-Strong9!',
    new_password: 'New-Strong9!',
    confirm_password: 'New-Strong9!',
  });
});

test('auth response DTOs expose frontend user fields without backend-only secrets', () => {
  const user = {
    id: 7,
    name: 'Guest',
    email: 'guest@test.local',
    role: 'guest',
    phone: '',
    is_active: 1,
    created_at: '2026-01-01',
    password_hash: 'must-not-be-exposed',
  };
  const expectedUser = {
    id: 7,
    name: 'Guest',
    email: 'guest@test.local',
    role: 'guest',
    phone: '',
    is_active: 1,
    created_at: '2026-01-01',
  };

  assert.deepEqual(JSON.parse(JSON.stringify(new AuthSessionResponseDto({ user, token: 'jwt' }))), {
    user: expectedUser,
    token: 'jwt',
  });
  assert.deepEqual(JSON.parse(JSON.stringify(new AuthUserResponseDto({ user }))), { user: expectedUser });
  assert.deepEqual(JSON.parse(JSON.stringify(new AuthProfileResponseDto({ user, message: 'Updated' }))), {
    user: expectedUser,
    message: 'Updated',
  });
});

test('forgot-password response DTO supplies the same empty-link fallback', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(new ForgotPasswordResponseDto({ message: 'Sent' }))), {
    message: 'Sent',
    reset_url: '',
  });
});
