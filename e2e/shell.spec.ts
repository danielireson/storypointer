import { hostCode } from "./session.ts";
import { expect, test } from "@playwright/test";
test("serves direct browser routes and WebSocket upgrades", async ({ page, request }) => {
  for (const [path, title] of Object.entries({
    "/": "Storypointer – Real-time planning poker for remote teams",
    "/join": "Join session – Storypointer",
    "/host": "Host session – Storypointer",
  })) {
    await page.goto(path);
    await page.reload();
    await expect(page).toHaveTitle(title);
    const icon = page.locator('link[rel="icon"]');
    await expect(icon).toHaveAttribute("type", "image/svg+xml");
    await icon.evaluate(async (link: HTMLLinkElement) => {
      const image = new Image();
      image.src = link.href;
      await image.decode();
    });
    if (path === "/join") {
      const name = page.getByLabel("Your name");
      await expect(name).toHaveValue("");
      await expect(name).not.toHaveAttribute("placeholder");
    }
    if (path === "/")
      await expect(page.getByRole("button", { name: "Create session" })).toBeEnabled();
  }
  expect((await request.get("/player?session=ABC234", { maxRedirects: 0 })).status()).toBe(404);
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

test("host toolbar keeps branding on the left and link sharing on the right", async ({ page }) => {
  const brand = page.locator("header .brand");
  const logo = brand.locator("img");
  const wordmark = brand.locator("span");
  async function checkLogo(placement: "above" | "left") {
    await expect(logo).toHaveAttribute("alt", "");
    await logo.evaluate((image: HTMLImageElement) => image.decode());
    const mark = (await logo.boundingBox())!;
    const text = (await wordmark.boundingBox())!;
    if (placement === "above") {
      expect(mark.y + mark.height).toBeLessThan(text.y);
      expect(mark.x + mark.width / 2).toBeCloseTo(text.x + text.width / 2, 0);
    } else {
      expect(mark.x + mark.width).toBeLessThan(text.x);
      expect(mark.y + mark.height / 2).toBeCloseTo(text.y + text.height / 2, 0);
    }
  }
  const copy = page.getByRole("button", { name: "Copy join link" });
  for (const path of ["/join", "/"]) {
    await page.goto(path);
    await expect(brand).toHaveText("StorypointerPlanning poker");
    await checkLogo("above");
  }
  await page.getByRole("button", { name: "Create session" }).click();
  await expect(page).toHaveURL(/\/host$/);
  const code = await hostCode(page);
  await expect(copy).toBeVisible();
  await expect(page.getByRole("button", { name: "Close session" })).toHaveCount(0);
  await checkLogo("left");
  await expect(brand).toHaveText("StorypointerPlanning poker");
  await expect(page.locator("header")).not.toContainText(code);
  await expect(copy.locator("..")).not.toHaveClass(/panel/);
  const panel = await page.locator("header .panel").boundingBox();
  expect((await brand.boundingBox())!.x).toBeLessThan(panel!.x);
  expect((await copy.boundingBox())!.x).toBeGreaterThan(panel!.x + panel!.width);
  await expect(page.getByRole("button", { name: /QR code|Invite participants/ })).toHaveCount(0);
  await expect(page.locator("dialog")).toHaveCount(0);
  const sessionName = await page.locator("header .panel strong").innerText();
  await page.getByRole("button", { name: "View summary" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(sessionName);
  await expect(page.locator("header .pill")).toHaveCount(0);
  await expect(brand).toHaveCSS("text-align", "center");
  await checkLogo("above");
  await expect(brand).toHaveText("StorypointerPlanning poker");
  await expect(
    page
      .getByRole("button", { name: "Resume session" })
      .locator("..")
      .getByRole("button", { name: "Close session" }),
  ).toBeVisible();
  await brand.click();
  await expect(page).toHaveURL("/");
});

test("landing panels align and keep extra settings behind More options", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Host a session" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Join a session" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Participant" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("button", { name: "Observer" })).toBeVisible();
  const date = await page.evaluate(() =>
    new Date().toLocaleDateString("en-GB", { dateStyle: "medium" }),
  );
  await expect(page.getByLabel("Session name")).toHaveValue(date);
  await expect(page.getByRole("group", { name: "Role" }).locator("legend")).toBeVisible();
  await expect(page.locator("header")).toHaveCSS("text-align", "center");
  await expect(page.locator("header .pill")).toHaveCount(0);
  const preview = page.getByRole("group", { name: "Scale preview" });
  await expect(preview).toBeVisible();
  await expect(preview).toContainText("?");
  const more = page.getByText("More options");
  const password = page.getByLabel("Session password");
  await expect(page.getByLabel("Estimation scale")).toBeVisible();
  await expect(password).toBeHidden();
  const aligned = async () => {
    const boxes = await page
      .locator("main .panel")
      .evaluateAll((panels) =>
        panels.map((panel) => [
          panel.getBoundingClientRect().height,
          panel.querySelector(":scope > button")!.getBoundingClientRect().bottom,
        ]),
      );
    expect(boxes).toHaveLength(2);
    expect(boxes[0]).toEqual(boxes[1]);
  };
  await aligned();
  await more.click();
  await expect(password).toBeVisible();
  await aligned();
  await page.getByLabel("Reveal votes automatically").check();
  await more.click();
  await expect(password).toBeHidden();
  await more.click();
  await expect(page.getByLabel("Reveal votes automatically")).toBeChecked();
  await page.getByLabel("Allow unsure votes").uncheck();
  await more.click();
  await expect(preview).not.toContainText("?");
  await page.getByRole("button", { name: "Create session" }).click();
  await expect(page.locator("header").getByText(date, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "View summary" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Close session" }).click();
  await expect(page.getByText("Session has ended")).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(1);
  await page.getByRole("button", { name: "Back to home" }).click();
  await expect(page).toHaveURL("/");
});

test("landing preview deals in a shuffled order, flips together and skips motion when requested", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const preview = page.locator('main > div > [aria-hidden="true"]');
  const result = preview.getByText("Average 5");
  await expect(result).toHaveCSS("opacity", "1");
  await expect(preview.locator(".back")).toHaveCount(8);
  expect(await preview.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  const order = () =>
    preview
      .locator(".back")
      .evaluateAll((cards) =>
        cards.map((card) => card.parentElement!.parentElement!.style.animationDelay),
      );
  const rotations = () =>
    preview
      .locator(".back")
      .evaluateAll((cards) =>
        cards.map((card) => parseFloat(card.parentElement!.parentElement!.style.rotate)),
      );
  const initialRotations = await rotations();
  const first = await order();
  await page.getByLabel("Session name").fill("Planning");
  expect(await order()).toEqual(first);
  expect(await rotations()).toEqual(initialRotations);
  await expect
    .poll(async () => {
      await page.reload();
      await expect(preview.locator(".back")).toHaveCount(8);
      return order();
    })
    .not.toEqual(first);
  const nextRotations = await rotations();
  expect(nextRotations).not.toEqual(initialRotations);
  expect(nextRotations.every((angle) => Math.abs(angle) <= 30)).toBe(true);
  for (const [left, right] of [
    [3, 0],
    [2, 1],
    [5, 6],
    [4, 7],
  ] as const) {
    const difference = Math.abs(nextRotations[left]!) - Math.abs(nextRotations[right]!);
    expect(Math.abs(difference)).toBeGreaterThanOrEqual(10);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const timings = await preview.evaluate((el) =>
    el.getAnimations({ subtree: true }).map((animation) => {
      const { duration, delay, iterations } = animation.effect!.getTiming();
      animation.finish();
      return { duration, delay, iterations };
    }),
  );
  expect(await rotations()).toEqual(nextRotations);
  const deals = timings.filter((t) => t.duration === 240);
  const flips = timings.filter((t) => t.duration === 420);
  expect(new Set(deals.map((t) => t.delay)).size).toBe(8);
  expect(flips).toHaveLength(8);
  expect(new Set(flips.map((t) => t.delay)).size).toBe(1);
  expect(timings.every((t) => t.iterations === 1)).toBe(true);
  await expect(result).toHaveCSS("opacity", "1");
  await expect(preview.getByText("Voting…")).toHaveCSS("opacity", "0");
});

test("unavailable sessions show an inline error beside the code until edited", async ({ page }) => {
  for (const width of [320, 721, 1280]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto(width === 320 ? "/join" : "/");
    const code = page.getByLabel("Session code");
    await code.fill("ABC234");
    const alert = page.getByRole("alert");
    await expect(alert).toHaveCount(0);
    await page.getByLabel("Your name").fill("Dana");
    await page.getByRole("button", { name: "Join session" }).click();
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
  await expect(host).toHaveURL(/\/host$/);
  const code = await hostCode(host);
  const hand = await browser.newPage({ viewport: { width: 320, height: 640 } });
  try {
    const original = code === "ABC234" ? "DEF567" : "ABC234";
    await hand.goto("/join?session=" + original);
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
    await expect(hand).toHaveURL("/join?session=" + code);
    await host.getByRole("button", { name: "View summary" }).click();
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

test("host has a single queue sidebar and returns focus on escape", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  await page.getByRole("button", { name: "Create session" }).click();
  const queue = page.getByRole("button", { name: "Queue", exact: true });
  const people = page.getByRole("button", { name: "Participants", exact: true });
  const panel = page.getByRole("complementary");
  await queue.click();
  await expect(panel).toHaveAccessibleName("Queue");
  await expect(panel).toHaveCSS("box-shadow", "none");
  await expect(panel).toHaveCSS("animation-name", "none");
  await expect(panel.getByText("Participants")).toHaveCount(0);
  await page.getByRole("button", { name: "Add issue" }).click();
  const field = page.getByLabel("Title", { exact: true });
  await field.fill("Unfinished issue");
  await expect(people).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(queue).toBeFocused();
});

test("host footer stays centered when the queue opens", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Create session" }).click();
  await expect(page.locator("footer .panel")).toBeVisible();
  for (const width of [320, 768, 1040, 1041, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 720 });
    const centered = async () => {
      for (const selector of [
        "header .panel",
        "footer",
        "footer .panel",
        "footer > [role=status]",
      ]) {
        const box = (await page.locator(selector).boundingBox())!;
        expect(Math.abs(box.x + box.width / 2 - width / 2), selector).toBeLessThan(1);
      }
    };
    await centered();
    const name = "Queue";
    const toggle = page.getByRole("button", { name, exact: true });
    await toggle.click();
    const sidebar = page.getByRole("complementary", { name });
    await expect(sidebar).toHaveCSS("border-left-width", "0px");
    const side = (await sidebar.boundingBox())!;
    expect(side.y + side.height).toBeCloseTo(720, 0);
    if (width > 1040) {
      await centered();
      const panel = (await page.locator("footer .panel").boundingBox())!;
      expect(panel.x + panel.width).toBeLessThanOrEqual(side.x);
    } else {
      await expect(page.locator("footer")).toBeHidden();
    }
    await toggle.click();
    await centered();
  }
});
