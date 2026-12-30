import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const browserName = process.env.E2E_BROWSER ?? "chromium";
if (browserName !== "chromium" && browserName !== "webkit" && browserName !== "firefox")
  throw new Error("Unknown E2E_BROWSER");
const dev = process.env.E2E_DEV === "1";
const baseURL = process.env.E2E_URL ?? "http://127.0.0.1:" + (dev ? 5188 : 32180);
export default defineConfig({
  testDir: "e2e",
  timeout: 90000,
  expect: { timeout: 15000 },
  workers: 1,
  use: {
    baseURL,
    browserName,
    launchOptions:
      browserName !== "chromium"
        ? undefined
        : { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
    channel:
      browserName !== "chromium"
        ? undefined
        : (process.env.PLAYWRIGHT_CHANNEL ??
          (existsSync("/Applications/Google Chrome.app") ? "chrome" : undefined)),
  },
  webServer: process.env.E2E_URL
    ? undefined
    : {
        command: dev ? "pnpm dev" : "pnpm start",
        env: { PORT: dev ? "32181" : "32180", WEB_PORT: "5188" },
        stdout: "pipe",
        url: baseURL + "/api/health",
      },
});
