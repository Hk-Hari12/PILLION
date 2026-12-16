import { create } from 'zustand';
import type { UserDTO } from '../shared/types';

interface AuthState {
  token: string | null;
  authProvider: 'local' | 'firebase' | null;
  user: UserDTO | null;
  unreadNotifications: number;
  initialized: boolean;
  setSession: (params: {
    token: string;
    user: UserDTO;
    provider: 'local' | 'firebase';
    unreadNotifications?: number;
  }) => void;
  setUser: (user: UserDTO) => void;
  setUnreadNotifications: (count: number) => void;
  setInitialized: (value: boolean) => void;
  clearSession: () => void;
}

// Access tokens are kept strictly in React/Zustand memory (never localStorage/sessionStorage).
export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  authProvider: null,
  user: null,
  unreadNotifications: 0,
  initialized: false,
  setSession: ({ token, user, provider, unreadNotifications }) =>
    set((state) => ({
      token,
      user,
      authProvider: provider,
      unreadNotifications:
        unreadNotifications !== undefined ? unreadNotifications : state.unreadNotifications,
      initialized: true,
    })),
  setUser: (user) => set({ user }),
  setUnreadNotifications: (unreadNotifications) => set({ unreadNotifications }),
  setInitialized: (initialized) => set({ initialized }),
  clearSession: () =>
    set({
      token: null,
      authProvider: null,
      user: null,
      unreadNotifications: 0,
      initialized: true,
    }),
}));
