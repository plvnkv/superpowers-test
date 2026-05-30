import { expect, test } from "@playwright/test";

test("reorders albums across date groups via drag and drop", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
  });

  await page.goto("/");

  await expect(page.getByRole("heading", { name: /photo organizer/i })).toBeVisible();
  await expect(page.getByText(/2024-01-01/i)).toBeVisible();

  const source = page.getByLabel("album card New Year");
  const target = page.getByLabel("album card Spring Picnic");

  await expect(source).toBeVisible();
  await expect(target).toBeVisible();

  await source.dragTo(target);

  const targetGroupTitles = await page
    .locator('section[aria-label="group 2024-02-01"] article h3')
    .allTextContents();

  expect(targetGroupTitles).toEqual(["New Year", "Spring Picnic"]);
});
