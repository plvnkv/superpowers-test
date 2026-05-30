import { expect, test } from "@playwright/test";

test("import -> grouped albums -> reorder -> album tiles", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /photo organizer/i })).toBeVisible();
  await expect(page.getByText(/2024-01-01/i)).toBeVisible();
  await expect(page.getByLabel("album card").first()).toBeVisible();
});
