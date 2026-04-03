import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type RiderSession = {
  id: string;
  name: string;
  phone: string;
  isActive: boolean;
  currentLocation: { lat: number; lng: number };
};

type SessionState = {
  token: string | null;
  rider: RiderSession | null;
  setSession: (session: { token: string; rider: RiderSession }) => void;
  updateRider: (updates: Partial<RiderSession>) => void;
  clearSession: () => void;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      rider: null,
      setSession: ({ token, rider }) => set({ token, rider }),
      updateRider: (updates) =>
        set((state) => ({
          rider: state.rider ? { ...state.rider, ...updates } : null,
        })),
      clearSession: () => set({ token: null, rider: null }),
    }),
    {
      name: 'gramexpress-rider-session',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
