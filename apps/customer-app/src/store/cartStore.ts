import { create } from 'zustand';

import type { CartItem, PaymentMethod, Product } from '../types/models';

type CartState = {
  cartItems: CartItem[];
  paymentMethod: PaymentMethod;
  addProduct: (product: Product) => void;
  decrementItem: (productId: string) => void;
  clearCart: () => void;
  setPaymentMethod: (method: PaymentMethod) => void;
};

export const useCartStore = create<CartState>((set) => ({
  cartItems: [],
  paymentMethod: 'upi',
  addProduct: (product) =>
    set((state) => {
      const existingItem = state.cartItems.find((item) => item.id === product.id);

      if (existingItem) {
        return {
          cartItems: state.cartItems.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
          ),
        };
      }

      return {
        cartItems: [...state.cartItems, { ...product, quantity: 1 }],
      };
    }),
  decrementItem: (productId) =>
    set((state) => ({
      cartItems: state.cartItems
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity - 1 } : item,
        )
        .filter((item) => item.quantity > 0),
    })),
  clearCart: () => set({ cartItems: [] }),
  setPaymentMethod: (method) => set({ paymentMethod: method }),
}));
