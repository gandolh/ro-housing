import type { ReactNode } from "react";
import { ListingsPage } from "./pages/ListingsPage.tsx";

export function App({ account }: { account?: ReactNode } = {}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-header border-b border-rule bg-panel">
        <div className="mx-auto flex h-12 w-full max-w-[1168px] items-center gap-2 px-6 max-[820px]:gap-1.5 max-[820px]:px-4">
          <span className="mr-auto text-xl font-bold uppercase tracking-tight max-[820px]:text-lg">ro-housing</span>
          {account}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1168px] flex-1 px-6 pb-10 pt-4 max-[820px]:px-0 max-[820px]:pb-0 max-[820px]:pt-0">
        <div className="flex min-w-0 flex-1 flex-col max-[820px]:px-4 max-[820px]:py-4">
          <ListingsPage />
        </div>
      </main>

      <footer className="border-t border-rule bg-panel">
        <div className="mx-auto flex h-10 w-full max-w-[1168px] items-center justify-between px-6 text-xs font-medium text-ink-dim max-[820px]:px-4">
          <span className="text-ink">ro-housing</span>
          <span>Timi&#537;oara only</span>
        </div>
      </footer>
    </div>
  );
}
