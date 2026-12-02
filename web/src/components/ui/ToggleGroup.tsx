import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import type { ReactNode } from "react";
import { cn } from "../../lib/cn.ts";

interface ToggleOption<Value extends string> {
  value: Value;
  label: ReactNode;
}

export interface ToggleGroupProps<Value extends string> {
  label: string;
  options: readonly ToggleOption<Value>[];
  value: readonly Value[];
  onValueChange: (value: Value[]) => void;
  className?: string;
}

export function ToggleGroup<Value extends string>({
  label,
  options,
  value,
  onValueChange,
  className,
}: ToggleGroupProps<Value>) {
  return (
    <BaseToggleGroup
      multiple
      aria-label={label}
      value={[...value]}
      onValueChange={(next) => onValueChange(next)}
      className={cn("inline-flex", className)}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          className={cn(
            "h-10 min-w-10 border border-rule bg-panel px-3 text-base text-ink-dim select-none",
            "-ml-px first:ml-0 motion-safe:transition-colors",
            "hover:not-data-pressed:text-ink",
            "data-pressed:relative data-pressed:border-ink data-pressed:bg-ink data-pressed:font-bold data-pressed:text-paper",
            "max-[820px]:h-12 max-[820px]:flex-1",
          )}
        >
          {option.label}
        </Toggle>
      ))}
    </BaseToggleGroup>
  );
}
