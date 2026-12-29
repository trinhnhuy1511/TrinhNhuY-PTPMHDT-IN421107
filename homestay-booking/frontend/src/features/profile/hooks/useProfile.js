import { useCallback } from 'react';
import { changePassword, updateProfile } from '../api/profile.api.js';

export default function useProfile() {
  return {
    updateProfile: useCallback((profile) => updateProfile(profile), []),
    changePassword: useCallback((passwords) => changePassword(passwords), []),
  };
}
