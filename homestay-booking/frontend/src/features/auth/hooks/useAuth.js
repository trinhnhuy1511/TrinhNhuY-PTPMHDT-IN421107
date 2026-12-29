import { useCallback } from 'react';
import {
  getCurrentUser,
  login,
  register,
  requestPasswordReset,
  resetPassword,
} from '../api/auth.api.js';

export default function useAuth() {
  return {
    getCurrentUser: useCallback(() => getCurrentUser(), []),
    login: useCallback((credentials) => login(credentials), []),
    register: useCallback((details) => register(details), []),
    requestPasswordReset: useCallback((details) => requestPasswordReset(details), []),
    resetPassword: useCallback((details) => resetPassword(details), []),
  };
}
