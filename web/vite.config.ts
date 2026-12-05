import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv, type ProxyOptions } from "vite";
import { themeBoot } from "./vendor/theme/theme-vite.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function devProxy(env: Record<string, string>): Record<string, ProxyOptions> {
  const publicOrigin = env.PUBLIC_ORIGIN || "http://127.0.0.1:5173";
  return {
    "/ro-housing-api": {
      target: `http://127.0.0.1:${env.PORT || 3000}`,
      changeOrigin: true,
      rewrite: (url) => url.replace(/^\/ro-housing-api(?=\/|\?|$)/, "") || "/",
      configure: (proxy) => {
        proxy.on("proxyReq", (proxyReq, req) => {
          const { origin, host } = req.headers;
          if (typeof origin === "string" && typeof host === "string" && origin === `http://${host}`) {
            proxyReq.setHeader("origin", publicOrigin);
          }
        });
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, REPO_ROOT, "");
  const rawBase = process.env.RO_HOUSING_BASE || env.RO_HOUSING_BASE || "/ro-housing/";
  const base = `${rawBase.replace(/\/+$/, "")}/`;

  return {
    base,
    plugins: [react(), tailwindcss(), themeBoot({ app: "ro-housing", carryOverBareKey: true })],
    server: {
      port: 5173,
      proxy: devProxy(env),
    },
    preview: { proxy: devProxy(env) },
  };
});
