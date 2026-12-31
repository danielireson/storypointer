import { test, expect } from "@playwright/test";
import { blockScene } from "./fallback.ts";
import { hostCode } from "./session.ts";

test("only /join reads the session parameter", async ({ page }) => {
  for (const path of ["/?session=ABC234", "/host?session=ABC234", "/join?room=ABC234"]) {
    await page.goto(path);
    await expect(page.getByLabel("Session code")).toHaveValue("");
  }
  await page.goto("/join?session=abc234");
  await expect(page.getByLabel("Session code")).toHaveValue("ABC234");
  await page.getByRole("link", { name: /Storypointer/ }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByLabel("Session code")).toHaveValue("");
});

test("host tabs keep independent sessions without exposing codes in the URL", async ({
  context,
  page: first,
}) => {
  const second = await context.newPage();
  for (const [index, host] of [first, second].entries()) {
    await blockScene(host);
    await host.goto("/");
    await host.getByLabel("Session name").fill("Team " + index);
    await host.getByRole("button", { name: "Create session" }).click();
    await expect(host).toHaveURL("/host");
    await expect(host.locator("header")).toContainText("Team " + index);
  }
  const code = await hostCode(first);
  await first.reload();
  await expect(first.locator("header")).toContainText("Team 0");
  const other = await context.newPage();
  await blockScene(other);
  await other.goto("/host?session=" + code);
  await expect(other).toHaveURL("/host");
  await expect(other.locator("header")).toContainText("Team 1");
  await other.getByRole("link", { name: /Storypointer/ }).click();
  await expect(other).toHaveURL("/");
  await expect(second.getByRole("button", { name: "View summary" })).toBeEnabled();
});
