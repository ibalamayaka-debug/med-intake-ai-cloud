import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker/src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "med-intake-ai-cloud",
    compatibilityDate: "2026-11-17",
    entrypoint,
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    env: {
      AI: bindings.ai(),
      RATE_LIMIT_KV: bindings.kv({ id: "881e01edca014d0c8236b3c61688a937" }),
      ALLOWED_ORIGIN: bindings.text("*"),
      MAX_TURNS_PER_IP_PER_HOUR: bindings.text("80"),
      ASSETS: bindings.assets(),
    },
  },
});
