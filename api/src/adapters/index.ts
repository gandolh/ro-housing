import { agentieImoTmAdapter } from "./agentie-imo-tm.ts";
import { apostuAdapter } from "./apostu.ts";
import { blitzAdapter } from "./blitz.ts";
import { districtAdapter } from "./district.ts";
import { foxfortAdapter } from "./foxfort.ts";
import { imobiliareFeedAdapter } from "./imobiliare-feed.ts";
import { primumAdapter } from "./primum.ts";
import { storiaAdapter } from "./storia.ts";
import type { Adapter } from "./types.ts";

export const ADAPTER_REGISTRY: Record<string, Adapter> = {
  [imobiliareFeedAdapter.id]: imobiliareFeedAdapter,
  [storiaAdapter.id]: storiaAdapter,
  [foxfortAdapter.id]: foxfortAdapter,
  [blitzAdapter.id]: blitzAdapter,
  [agentieImoTmAdapter.id]: agentieImoTmAdapter,
  [apostuAdapter.id]: apostuAdapter,
  [primumAdapter.id]: primumAdapter,
  [districtAdapter.id]: districtAdapter,
};
