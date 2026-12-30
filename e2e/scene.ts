import { expect, type Page } from "@playwright/test";

// Controls should be ready promptly even on a cold software renderer.
// Only the optional transition from HTML to WebGL gets a longer wait.
export async function expectTable3D(page: Page) {
  await expect(page.getByRole("button", { name: "Reveal cards", exact: true })).toBeVisible();
  await expect(page.locator('[data-scene="3d"] canvas')).toBeVisible({ timeout: 60000 });
}
