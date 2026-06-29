import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Address } from '../types';

// Shape returned by /api/auth/verify-otp
export interface ApiUser {
  id: string;
  phone: string;
  name?: string;
  email?: string;
  role?: string;
  isVerified?: boolean;
}

interface UserState {
  user: User | null;
  token: string | null;
  isLoggedIn: boolean;

  setUser:    (apiUser: ApiUser, token: string) => void;
  clearUser:  () => void;
  updateUser: (updates: Partial<User>) => void;

  // Address helpers (used in profile/checkout)
  addAddress:        (address: Omit<Address, 'id'>) => void;
  setDefaultAddress: (id: string) => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user:       null,
      token:      null,
      isLoggedIn: false,

      setUser: (apiUser, token) => {
        const user: User = {
          id:        String(apiUser.id),
          name:      apiUser.name ?? '',
          phone:     apiUser.phone,
          email:     apiUser.email,
          addresses: [],
        };
        set({ user, token, isLoggedIn: true });
      },

      clearUser: () => set({ user: null, token: null, isLoggedIn: false }),

      updateUser: (updates) =>
        set(state => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),

      addAddress: (address) =>
        set(state => {
          if (!state.user) return state;
          const newAddress: Address = { ...address, id: `addr-${Date.now()}` };
          const addresses = address.isDefault
            ? [...state.user.addresses.map(a => ({ ...a, isDefault: false })), newAddress]
            : [...state.user.addresses, newAddress];
          return { user: { ...state.user, addresses } };
        }),

      setDefaultAddress: (id) =>
        set(state => {
          if (!state.user) return state;
          return {
            user: {
              ...state.user,
              addresses: state.user.addresses.map(a => ({ ...a, isDefault: a.id === id })),
            },
          };
        }),
    }),
    { name: 'meen-kudam-user' }
  )
);
