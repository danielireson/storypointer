import { expect, test } from "@playwright/test";
test("serves direct browser routes and WebSocket upgrades", async ({ page, request }) => {
  for (const path of ["/", "/join", "/host"]) {
    await page.goto(path);
    await page.reload();
    await expect(page).toHaveTitle("Storypointer");
    if (path === "/join") {
      const name = page.getByLabel("Your name");
      await expect(name).toHaveValue("");
      await expect(name).not.toHaveAttribute("placeholder");
    }
    if (path === "/")
      await expect(page.getByRole("button", { name: "Create session" })).toBeEnabled();
  }
  expect((await request.get("/player?room=ABC234", { maxRedirects: 0 })).status()).toBe(404);
  const health = await request.get("/api/health");
  expect(await health.json()).toEqual({ ok: true });
  expect(health.headers()["x-storypointer-revision"]).toBeTruthy();
  expect(health.headers()["cache-control"]).toBe("no-store");
  expect(
    await page.evaluate(
      () =>
        new Promise<boolean>((resolve) => {
          const socket = new WebSocket("/socket.io/?EIO=4&transport=websocket");
          socket.onmessage = (event) => {
            resolve(event.data.startsWith("0{"));
            socket.close();
          };
          socket.onerror = () => resolve(false);
        }),
    ),
  ).toBe(true);
  for (const path of ["/api/unknown", "/assets/missing.js"])
    expect((await request.get(path)).status()).toBe(404);
});

test("unavailable sessions show an inline error beside the code until edited", async ({ page }) => {
  for (const width of [320, 721, 1280]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto(width === 320 ? "/join" : "/");
    const code = page.getByLabel("Session code");
    await code.fill("ABC234");
    const alert = page.getByRole("alert");
    await expect(alert).toHaveText("Session unavailable");
    expect(
      await alert
        .locator("div")
        .evaluate(
          (el) => el.clientHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)),
        ),
    ).toBe(true);
    await expect(code).toHaveAccessibleDescription(await alert.innerText());
    await expect(code).toHaveAttribute("aria-invalid", "true");
    await expect(alert.locator("svg")).toBeVisible();
    expect(
      await alert.evaluate(
        (el) => el.scrollWidth <= el.clientWidth && document.body.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await code.fill("ABC");
    await expect(alert).toHaveCount(0);
    await expect(code).toHaveAttribute("aria-invalid", "false");
  }
});

test("a shared link prefills an editable code under a centered wordmark", async ({
  page: host,
  browser,
}) => {
  await host.goto("/");
  await host.getByRole("button", { name: "Create session" }).click();
  await expect(host).toHaveURL(/host\?room=/);
  const code = new URL(host.url()).searchParams.get("room")!;
  const hand = await browser.newPage({ viewport: { width: 320, height: 640 } });
  try {
    const original = code === "ABC234" ? "DEF567" : "ABC234";
    await hand.goto("/join?room=" + original);
    const header = hand.locator("header");
    await expect(header).not.toContainText(original);
    await expect(header.getByText("Storypointer")).toHaveCSS("text-align", "center");
    const field = hand.getByLabel("Session code");
    await expect(field).toHaveValue(original);
    await expect(field).toBeEditable();
    await field.click();
    await field.pressSequentially(code);
    await expect(field).toHaveValue(code);
    await hand.getByLabel("Your name").fill("Dana");
    await hand.getByRole("button", { name: "Join session" }).click();
    await expect(hand.getByRole("button", { name: "Vote 3", exact: true })).toBeEnabled();
    await expect(hand).toHaveURL("/join?room=" + code);
    host.once("dialog", (dialog) => dialog.accept());
    await host.getByRole("button", { name: "Close session" }).click();
    await expect(
      hand.getByRole("heading", { name: "Session has ended", exact: true }),
    ).toBeVisible();
    await expect(
      hand.getByText(
        "The session can no longer be joined because the host closed the session. History is unavailable.",
        { exact: true },
      ),
    ).toBeVisible();
  } finally {
    await hand.close();
  }
});

test("custom scale alerts fit on one line on a narrow phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await page.getByLabel("Estimation scale").selectOption("Custom");
  const input = page.getByLabel("Custom values (comma-separated)");
  const alert = page.getByRole("alert");
  for (const [value, message] of [
    ["1,1", "Use unique values"],
    ["1,", "Enter missing values"],
    ["?", "Remove reserved symbols"],
    ["x".repeat(33), "Use 32 characters or fewer"],
    [Array.from({ length: 65 }, (_, i) => i).join(","), "Use up to 64 values"],
  ] as const) {
    await input.fill(value);
    await expect(alert).toHaveText(message);
    expect(
      await alert
        .locator("div")
        .evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            el.clientHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)),
        ),
    ).toBe(true);
  }
});
