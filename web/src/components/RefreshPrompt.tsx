import { useRef, useState } from "react";
import { appBase } from "../base.ts";
import { buildRefreshPrompt } from "../lib/refreshPrompt.ts";
import type { Search } from "../lib/search.ts";
import type { Source } from "../api.ts";
import { Icon } from "./Icon.tsx";
import { Button } from "./ui/Button.tsx";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./ui/Dialog.tsx";
import { Textarea } from "./ui/Textarea.tsx";

export function RefreshPrompt({ search, sources }: { search: Search; sources: Source[] }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const text = buildRefreshPrompt(search, sources, window.location.origin, appBase());

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setManual(false);
    } catch {
      setCopied(false);
      setManual(true);
      area.current?.focus();
      area.current?.select();
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setCopied(false);
        setManual(false);
      }}
    >
      <DialogTrigger
        render={(props) => (
          <Button {...props} className="h-10 max-[820px]:h-12 max-[820px]:px-2 max-[820px]:text-base">
            <Icon name="refresh" />
            Refresh prompt
          </Button>
        )}
      />
      <DialogContent>
        <DialogTitle>Refresh from your computer</DialogTitle>
        <DialogDescription>
          Paste this into Claude Code in your ro-housing checkout. It runs npm run refresh and fixes a source that
          broke.
        </DialogDescription>
        <Textarea
          ref={area}
          readOnly
          aria-label="Refresh prompt"
          value={text}
          rows={15}
          className="mt-3 font-mono text-xs"
          onFocus={(e) => e.currentTarget.select()}
        />
        {manual && (
          <p role="status" className="mt-2 text-xs text-ink-dim">
            Press Ctrl+C to copy.
          </p>
        )}
        {copied && (
          <p role="status" className="mt-2 text-xs text-ok">
            Copied.
          </p>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <DialogClose render={(props) => <Button {...props}>Close</Button>} />
          <Button variant="primary" data-autofocus onClick={() => void copy()}>
            Copy
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
