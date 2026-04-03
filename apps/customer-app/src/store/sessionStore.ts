import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { AppSession, AppRole, AppUser, RiderProfile, ShopProfile } from '../types/models';

type SessionState = {
  token: string | null;
  user: AppUser | null;
  activeRole: AppRole | null;
  shopProfile: ShopProfile | null;
  riderProfile: RiderProfile | null;
  setSession: (session: AppSession) => void;
  updateUser: (updates: Partial<AppUser>) => void;
  updateShopProfile: (updates: Partial<ShopProfile>) => void;
  updateRiderProfile: (updates: Partial<RiderProfile>) => void;
  clearSession: () => void;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      activeRole: null,
      shopProfile: null,
      riderProfile: null,
      setSession: ({ token, user, shopProfile, riderProfile }) =>
        set({
          token,
          user,
          activeRole: user.role,
          shopProfile: shopProfile ?? null,
          riderProfile: riderProfile ?? null,
        }),
      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),
      updateShopProfile: (updates) =>
        set((state) => ({
          shopProfile: state.shopProfile ? { ...state.shopProfile, ...updates } : null,
        })),
      updateRiderProfile: (updates) =>
        set((state) => ({
          riderProfile: state.riderProfile ? { ...state.riderProfile, ...updates } : null,
        })),
      clearSession: () =>
        set({
          token: null,
          user: null,
          activeRole: null,
          shopProfile: null,
          riderProfile: null,
        }),
    }),
    {
      name: 'gramexpress-session',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
