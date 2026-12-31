import { invite } from "./session.ts";
import { test, expect, type Page } from "@playwright/test";
const btn = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
test("protected release rehearsal from private import to size estimate and closure", async ({
  page: host,
  browser,
}) => {
  test.setTimeout(180000);
  await host.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await host.goto("/");
  await host.getByLabel("Estimation scale").selectOption("T-shirt sizes");
  const password = "local-rehearsal";
  await host.getByText("More options").click();
  await host.getByLabel("Session password").fill(password);
  await host.getByLabel("Reveal votes automatically").check();
  await btn(host, "Create session").click();
  await expect(host).toHaveURL(/\/host$/);
  const link = await invite(host);
  await btn(host, "Queue").click();
  await btn(host, "Add issue").click();
  await btn(host, "CSV").click();
  await host
    .getByLabel("CSV contents")
    .fill(
      "title,url\nRelease,https://example.org/release\nDeferred,https://example.org/secret-backlog",
    );
  await btn(host, "Add 2 issues").click();
  await btn(host, "Release").click();
  await expect(btn(host, "Release")).toHaveAttribute("aria-current", "true");
  const people = await Promise.all(
    ["Ana", "Max", "Will", "Nia", "Visitor"].map(async (name) => {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      const messages: string[] = [];
      page.on("websocket", (socket) =>
        socket.on("framereceived", ({ payload }) => messages.push(String(payload))),
      );
      await page.goto(link);
      const join = async () => {
        await page.getByLabel("Your name").fill(name);
        await btn(page, "Join session").click();
        await page.getByLabel("Session password").fill(password);
        if (name === "Visitor") await btn(page, "Observer").click();
        await btn(page, "Join session").click();
        await expect(page.getByRole("heading", { name: "Release" })).toBeVisible();
      };
      await join();
      return { page, join, messages };
    }),
  );
  const [a, b, c, d, spectator] = people.map((p) => p.page);
  await a!.reload();
  await expect(btn(a!, "Vote M")).toBeEnabled();
  await a!.setViewportSize({ width: 320, height: 568 });
  for (const label of ["Switch to observer", "Leave session"]) {
    await expect(btn(a!, label).locator('svg[aria-hidden="true"]')).toBeVisible();
  }
  await btn(a!, "Switch to observer").click();
  await expect(btn(a!, "Switch to participant")).toBeEnabled();
  await expect(btn(a!, "Switch to participant").locator('svg[aria-hidden="true"]')).toBeVisible();
  await btn(a!, "Switch to participant").click();
  await expect(btn(a!, "Vote S")).toBeEnabled();
  await expect(spectator!.getByRole("link", { name: "Open link" })).toHaveAttribute(
    "href",
    "https://example.org/release",
  );
  await spectator!.reload();
  await expect(spectator!.getByText("Observing")).toBeVisible();
  await host.locator('[data-seat] > [title="Nia"]').hover();
  await expect(host.locator("[data-seat] button")).toHaveCount(0);
  d!.once("dialog", (dlg) => dlg.accept());
  await btn(d!, "Leave session").click();
  await expect(d!.getByText("You left the session")).toBeVisible();
  await expect(d!.getByRole("button")).toHaveCount(1);
  await expect(btn(d!, "Back to home")).toBeInViewport();
  await btn(d!, "Back to home").click();
  await expect(d!).toHaveURL(new URL("/", link).href);
  await d!.goto(link);
  await people[3]!.join();
  await btn(host, "Start timer").click();
  for (const [index, value] of ["S", "M", "M", "L"].entries())
    await btn(people[index]!.page, "Vote " + value).click();
  await expect(host.getByText("50%", { exact: true })).toBeVisible();
  await expect(host.getByText("Average")).toHaveCount(0);
  await expect(btn(host, "Accept estimate")).toBeDisabled();
  await btn(host, "Re-vote").click();
  await Promise.all([a!, b!, c!, d!].map((p) => btn(p, "Vote M").click()));
  await expect(host.getByText("Everyone agrees")).toBeVisible();
  await host.getByLabel("Final estimate").selectOption("M");
  await btn(host, "Accept estimate").click();
  await expect(host.getByText("Accepted · M")).toBeVisible();
  await btn(host, "View summary").click();
  await expect(host.getByText("0%", { exact: true })).toBeVisible();
  await btn(host, "Copy summary").click();
  expect(await host.evaluate(() => navigator.clipboard.readText())).toBe(
    "Release — M\nDeferred — Unresolved",
  );
  for (const { page, messages } of people) {
    expect(messages.join("")).not.toMatch(/local-rehearsal|secret-backlog/);
    expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(
      /local-rehearsal|example.org|Release/,
    );
  }
  host.once("dialog", (dlg) => dlg.accept());
  await btn(host, "Close session").click();
  for (const { page } of people) {
    await expect(page.getByText("Session has ended")).toBeVisible();
    await page.close();
  }
});
