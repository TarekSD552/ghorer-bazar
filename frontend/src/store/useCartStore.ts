"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User } from "@/lib/types";

export interface CartItemState {
  productId: number;
  variantId: number;
  slug: string;
  name: string;
  variantName: string;
  sku: string;
  pricePaisa: number;
  compareAtPricePaisa: number | null;
  imageUrl: string;
  quantity: number;
  maxStock: number;
}

export interface FlyAnimationState {
  id: number;
  fromX: number;
  fromY: number;
  imageUrl: string;
}

interface StoreState {
  items: CartItemState[];
  isCartOpen: boolean;
  wishlistIds: number[];
  token: string | null;
  user: User | null;
  flyAnimation: FlyAnimationState | null;
  toastTimestamp: number | null;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    item: Omit<CartItemState, "quantity">,
    qty?: number,
    sourceRect?: { x: number; y: number }
  ) => void;
  clearFlyAnimation: () => void;
  clearToast: () => void;
  updateQty: (variantId: number, qty: number) => void;
  removeItem: (variantId: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: number) => void;
  setAuth: (user: User | null, token: string | null) => void;
  logout: () => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set) => ({
      items: [],
      isCartOpen: false,
      wishlistIds: [],
      token: null,
      user: null,
      flyAnimation: null,
      toastTimestamp: null,
      openCart: () => set({ isCartOpen: true }),
      closeCart: () => set({ isCartOpen: false }),
      addItem: (item, qty = 1, sourceRect) =>
        set((state) => {
          const existing = state.items.find((i) => i.variantId === item.variantId);
          const nextItems = existing
            ? state.items.map((i) =>
                i.variantId === item.variantId
                  ? { ...i, quantity: Math.min(i.maxStock, i.quantity + qty) }
                  : i
              )
            : [...state.items, { ...item, quantity: Math.min(item.maxStock, qty) }];

          return {
            items: nextItems,
            toastTimestamp: Date.now(),
            flyAnimation: sourceRect
              ? {
                  id: Date.now(),
                  fromX: sourceRect.x,
                  fromY: sourceRect.y,
                  imageUrl: item.imageUrl,
                }
              : state.flyAnimation,
          };
        }),
      clearFlyAnimation: () => set({ flyAnimation: null }),
      clearToast: () => set({ toastTimestamp: null }),
      updateQty: (variantId, qty) =>
        set((state) => ({
          items:
            qty <= 0
              ? state.items.filter((i) => i.variantId !== variantId)
              : state.items.map((i) =>
                  i.variantId === variantId
                    ? { ...i, quantity: Math.min(i.maxStock, qty) }
                    : i
                ),
        })),
      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),
      clearCart: () => set({ items: [] }),
      toggleWishlist: (productId) =>
        set((state) => ({
          wishlistIds: state.wishlistIds.includes(productId)
            ? state.wishlistIds.filter((id) => id !== productId)
            : [...state.wishlistIds, productId],
        })),
      setAuth: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null }),
    }),
    {
      name: "ghorer-bazar-store",
      partialize: (state) => ({
        items: state.items,
        wishlistIds: state.wishlistIds,
        token: state.token,
        user: state.user,
      }),
    }
  )
);
