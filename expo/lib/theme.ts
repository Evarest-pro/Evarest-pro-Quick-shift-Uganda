import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f5f8f7",
    foreground: "#0f231b",
    card: "#ffffff",
    cardForeground: "#0f231b",
    primary: "#006948",
    primaryForeground: "#ffffff",
    secondary: "#e3f3eb",
    secondaryForeground: "#004a31",
    muted: "#eaf0ed",
    mutedForeground: "#586761",
    destructive: "#d70015",
    destructiveForeground: "#ffffff",
    border: "#dce3df",
    input: "#eaf0ed",
  },
  dark: {
    background: "#07120d",
    foreground: "#f2f6f4",
    card: "#111e18",
    cardForeground: "#f2f6f4",
    primary: "#5fc99b",
    primaryForeground: "#011c11",
    secondary: "#1b2e25",
    secondaryForeground: "#f2f6f4",
    muted: "#1b2e25",
    mutedForeground: "#a6b5ae",
    destructive: "#fd736d",
    destructiveForeground: "#011c11",
    border: "#27342e",
    input: "#1b2e25",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
