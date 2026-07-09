import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "four-up",
    compatibilityDate: "2026-07-01",
    workersDev: false,
    domains: ["4up.lpraneis.com"],
  },
});
