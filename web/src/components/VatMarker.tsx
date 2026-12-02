import { cn } from "../lib/cn.ts";

export function VatMarker({ show, stacked = false }: { show: boolean | null | undefined; stacked?: boolean }) {
  if (!show) return null;
  return (
    <span
      className={cn("text-xs text-warn", stacked ? "-mt-0.5 block leading-3" : "ml-1")}
      title="Before VAT (TVA). The page gives this price without it"
    >
      +TVA
    </span>
  );
}
