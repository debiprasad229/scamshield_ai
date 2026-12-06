import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AccentPreset = "cyan" | "blue";

interface UiState {
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  compactDensity: boolean;
  reducedMotion: boolean;
  showSampleBadges: boolean;
  accentPreset: AccentPreset;
  toggleSidebarCollapsed: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setCompactDensity: (compact: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  setShowSampleBadges: (show: boolean) => void;
  setAccentPreset: (preset: AccentPreset) => void;
  resetPreferences: () => void;
}

const DEFAULT_PREFERENCES = {
  sidebarCollapsed: false,
  compactDensity: false,
  reducedMotion: false,
  showSampleBadges: true,
  accentPreset: "cyan" as AccentPreset,
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      ...DEFAULT_PREFERENCES,
      mobileNavOpen: false,
      toggleSidebarCollapsed: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
      setCompactDensity: (compactDensity) => set({ compactDensity }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setShowSampleBadges: (showSampleBadges) => set({ showSampleBadges }),
      setAccentPreset: (accentPreset) => set({ accentPreset }),
      resetPreferences: () => set({ ...DEFAULT_PREFERENCES }),
    }),
    {
      name: "scamshield-ui-preferences",
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        compactDensity: state.compactDensity,
        reducedMotion: state.reducedMotion,
        showSampleBadges: state.showSampleBadges,
        accentPreset: state.accentPreset,
      }),
    },
  ),
);
