import { create } from "zustand";

type AppState = {
  hasCompletedOnboarding: boolean;
  isAuthenticated: boolean;
  completeOnboarding: () => void;
  login: () => void;
  logout: () => void;
};

export const useAppStore = create<AppState>((set) => ({
  hasCompletedOnboarding: false,
  isAuthenticated: false,
  completeOnboarding: () => set({ hasCompletedOnboarding: true }),
  login: () => set({ isAuthenticated: true }),
  logout: () => set({ isAuthenticated: false })
}));
