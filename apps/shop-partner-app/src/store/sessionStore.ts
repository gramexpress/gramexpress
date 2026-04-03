import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type ShopSession = {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  area: string;
  type: string;
  isOpen: boolean;
};

type SessionState = {
  token: string | null;
  shop: ShopSession | null;
  setSession: (session: { token: string; shop: ShopSession }) => void;
  clearSession: () => void;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      shop: null,
      setSession: ({ token, shop }) => set({ token, shop }),
      clearSession: () => set({ token: null, shop: null }),
    }),
    {
      name: 'gramexpress-shop-session',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
