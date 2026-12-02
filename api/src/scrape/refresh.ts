import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ADAPTER_REGISTRY } from "../adapters/index.ts";
import { invocationDir, loadRefreshConfig } from "../config.ts";
import { closeBrowser } from "../lib/playwright.ts";
import { refresh } from "./run.ts";

const stopper = new AbortController();
const stop = () => stopper.abort(new Error("stopped by a signal"));
process.once("SIGINT", stop);
process.once("SIGTERM", stop);

const writeTo =
  (stream: NodeJS.WriteStream) =>
  (line: string): void => {
    stream.write(`${line}\n`);
  };

try {
  process.exitCode = await refresh(process.argv.slice(2), {
    registry: ADAPTER_REGISTRY,
    readSources: () => readFileSync(new URL("./sources.json", import.meta.url), "utf8"),
    readRunFile: (path) => readFileSync(resolve(invocationDir(), path), "utf8"),
    settings: () => loadRefreshConfig(),
    signal: stopper.signal,
    out: writeTo(process.stdout),
    err: writeTo(process.stderr),
  });
} finally {
  await closeBrowser();
}
