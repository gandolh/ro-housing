export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export type JobStatus = "queued" | "running" | "done" | "failed" | "cancelled";

export interface WicketJob {
  id: string;
  ticket: number;
  nowServing: number;
  position: number;
  status: JobStatus;
  result?: { text: string; model: string };
  error?: string;
}

export class WicketError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "WicketError";
    this.code = code;
  }
}

export interface WicketClient {
  submit(messages: ChatMessage[], format: unknown): Promise<WicketJob>;
  get(id: string, waitSeconds: number, signal?: AbortSignal): Promise<WicketJob | undefined>;
  cancel(id: string): Promise<WicketJob | undefined>;
}

export const MAX_WAIT_SECONDS = 25;

const SLACK_MS = 15_000;

export function wicketClient({
  url,
  token,
  fetch = globalThis.fetch,
}: {
  url: string;
  token: string;
  fetch?: typeof globalThis.fetch;
}): WicketClient {
  const base = url.replace(/\/+$/, "");

  async function call(
    method: string,
    path: string,
    timeoutMs: number,
    body?: unknown,
    outer?: AbortSignal,
  ): Promise<Response> {
    try {
      return await fetch(`${base}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { "content-type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: outer ? AbortSignal.any([AbortSignal.timeout(timeoutMs), outer]) : AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      const timedOut = err instanceof Error && err.name === "TimeoutError";
      throw new WicketError(timedOut ? "Wicket did not answer in time." : "Could not reach Wicket.");
    }
  }

  async function refusal(res: Response): Promise<WicketError> {
    const body = (await res.json().catch(() => undefined)) as { code?: string; message?: string } | undefined;
    return new WicketError(`Wicket answered ${res.status}${body?.message ? `: ${body.message}` : ""}`, body?.code);
  }

  const jobPath = (id: string) => `/v1/jobs/${encodeURIComponent(id)}`;

  return {
    async submit(messages, format) {
      const res = await call("POST", "/v1/jobs", SLACK_MS, { messages, format });
      if (res.status !== 202) throw await refusal(res);
      return (await res.json()) as WicketJob;
    },
    async get(id, waitSeconds, signal) {
      const wait = Math.max(0, Math.min(MAX_WAIT_SECONDS, Math.floor(waitSeconds)));
      const res = await call(
        "GET",
        `${jobPath(id)}${wait > 0 ? `?wait=${wait}` : ""}`,
        wait * 1000 + SLACK_MS,
        undefined,
        signal,
      );
      if (res.status === 404) return undefined;
      if (!res.ok) throw await refusal(res);
      return (await res.json()) as WicketJob;
    },
    async cancel(id) {
      const res = await call("DELETE", jobPath(id), SLACK_MS);
      if (res.status === 404) return undefined;
      if (!res.ok) throw await refusal(res);
      return (await res.json()) as WicketJob;
    },
  };
}
