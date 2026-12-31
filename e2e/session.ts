import { expect, type Page } from "@playwright/test";

export async function hostCode(host: Page): Promise<string> {
  await host.waitForURL(/\/host$/);
  const code = await host.evaluate(() => history.state?.sessionCode);
  expect(code).toMatch(/^[A-Z0-9]{6}$/);
  return code;
}
export async function invite(host: Page) {
  const code = await hostCode(host);
  return new URL("/join?session=" + code, host.url()).href;
}
