import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn.ts";

export function Panel({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...props} className={cn("border border-rule bg-panel", className)}>
      {children}
    </div>
  );
}

export function Island({ className, children, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section {...props} className={cn("border border-rule bg-panel shadow-island dark:shadow-none", className)}>
      {children}
    </section>
  );
}

export function IslandHead({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        "flex min-h-14 flex-wrap items-center gap-3 border-b border-rule bg-panel-alt px-4 py-3",
        className,
      )}
    >
      {children}
    </div>
  );
}
