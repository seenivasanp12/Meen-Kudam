import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface RestaurantUser {
  id:    string;
  name:  string;
  email: string;
  role:  string;
}

interface RestaurantState {
  token:        string | null;
  user:         RestaurantUser | null;
  restaurantId: string | null;
  isLoggedIn:   boolean;
  isOpen:       boolean;

  setAuth:   (user: RestaurantUser, token: string, isOpen: boolean, restaurantId?: string) => void;
  clearAuth: () => void;
  setIsOpen: (isOpen: boolean) => void;
}

export const useRestaurantStore = create<RestaurantState>()(
  persist(
    (set) => ({
      token:        null,
      user:         null,
      restaurantId: null,
      isLoggedIn:   false,
      isOpen:       true,

      setAuth: (user, token, isOpen, restaurantId) =>
        set({ user, token, isLoggedIn: true, isOpen, restaurantId: restaurantId ?? null }),

      clearAuth: () =>
        set({ token: null, user: null, restaurantId: null, isLoggedIn: false }),

      setIsOpen: (isOpen) => set({ isOpen }),
    }),
    { name: 'meen-kudam-restaurant' }
  )
);
