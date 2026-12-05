import { createThemeStore, type Theme } from "../vendor/theme/theme.js";

export type { Theme } from "../vendor/theme/theme.js";

export const THEMES: readonly { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export const { getTheme, setTheme, useTheme } = createThemeStore({ app: "ro-housing", carryOverBareKey: true });
