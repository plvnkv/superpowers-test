# Photo Organizer Local Runbook

## Start

- `pnpm install`
- `pnpm --filter @photo-organizer/api dev`
- `pnpm --filter @photo-organizer/web dev`

## Unit and Integration Tests

- `pnpm -r test`

## End-to-End Tests

- `pnpm exec playwright install` (first-time setup only)
- `pnpm exec playwright test`

Playwright uses `playwright.config.ts` and starts the web preview server automatically.

## Performance Verification

- `pnpm tsx scripts/seed-library.ts`
- Import `tmp/seed-library` and verify the UI remains responsive during drag/drop and album browsing.
