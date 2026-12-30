import type { Page } from "@playwright/test";

// Vite serves the source module in development and a hashed chunk in production.
export function blockScene(page: Page) {
  return page.route(/\/Scene(?:-[^/]+\.js|\.tsx)(?:\?.*)?$/, (route) => route.abort());
}
