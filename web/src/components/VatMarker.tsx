export function VatMarker({ show }: { show: boolean | null | undefined }) {
  if (!show) return null;
  return (
    <span className="ml-1 text-xs text-warn" title="Before VAT (TVA): the page gives this price without it">
      +TVA
    </span>
  );
}
