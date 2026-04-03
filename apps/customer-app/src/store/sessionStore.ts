import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { AppUser } from '../types/models';

type SessionState = {
  token: string | null;
  user: AppUser | null;
  setSession: (session: { token: string; user: AppUser }) => void;
  clearSession: () => void;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: ({ token, user }) => set({ token, user }),
      clearSession: () => set({ token: null, user: null }),
    }),
    {
      name: 'gramexpress-session',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
