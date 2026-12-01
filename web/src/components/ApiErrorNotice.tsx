import { apiErrorMessage } from "../api.ts";
import { Button } from "./ui/Button.tsx";

interface Props {
  error: unknown;
  onRetry: () => void;
  busy?: boolean;
  action?: string;
}

export function ApiErrorNotice({ error, onRetry, busy = false, action }: Props) {
  const reason = apiErrorMessage(error);
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 border border-bad bg-bad-soft px-3 py-2 text-xs text-bad"
    >
      <span className="flex-1">{action ? `${action}. ${reason}` : reason}</span>
      <Button variant="default" onClick={onRetry} disabled={busy}>
        {busy ? "Retrying…" : "Retry"}
      </Button>
    </div>
  );
}
