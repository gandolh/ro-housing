import { THEMES, setTheme, useTheme } from "../theme.ts";
import { RadioGroup } from "./ui/RadioGroup.tsx";

export function ThemeSwitch() {
  return <RadioGroup label="Theme" options={THEMES} value={useTheme()} onValueChange={setTheme} />;
}
