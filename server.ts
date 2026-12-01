// The app's server: the page and its API on the port ai-space gives it, loopback only.
// Bun only, no dependencies to install: `space app build` packs these files as they are.
import page from "./public/index.html";
import { createApiHandler } from "./src/app-server.ts";
import { SopStore } from "./src/store.ts";

const port = Number(process.env.PORT) || 8710;
const store = new SopStore();
store.seedDemoIfEmpty();

const apiHandler = createApiHandler(store);

const server = Bun.serve({
  hostname: "127.0.0.1",
  port,
  // Bun closes a request idle for 10 s by default; a stream or a model call can be quiet longer.
  idleTimeout: 255,
  // Without this Bun serves the page in development mode, whose hot-reload socket stays open while
  // the page is; the Space counts that as use and refuses to upgrade or stop the app.
  development: false,
  // Allow larger local screen recordings (up to 512 MB) to upload cleanly.
  maxRequestBodySize: 512 * 1024 * 1024,
  routes: {
    "/": page,
    "/healthz": new Response("ok"),
  },
  async fetch(req) {
    const res = await apiHandler(req);
    if (res) return res;
    return new Response("Not found", { status: 404 });
  },
});

for (const sig of ["SIGTERM", "SIGINT"] as const) {
  process.on(sig, () => {
    try {
      server.stop(true);
      store.close();
    } catch {
      /* ignore */
    }
    process.exit(0);
  });
}

console.log(`screen-sop listening on http://127.0.0.1:${port}`);
