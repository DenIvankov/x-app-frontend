import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AuthState {
  access_token: string | null;
  login: (token: string) => void;
  logout: () => void;
}

export const authStore = create<AuthState>()(
  persist(
    (set) => ({
      access_token: null,
      login: (token) => set({ access_token: token }),
      logout: () => set({ access_token: null }),
    }),
    {
      name: "access_token",
    },
  ),
);
