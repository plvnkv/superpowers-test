# Photo Organizer Local Runbook

## Start

- `pnpm install`
- `pnpm --filter @photo-organizer/api dev`
- `pnpm --filter @photo-organizer/web dev`

## Unit and Integration Tests

- `pnpm -r test`

## End-to-End Tests

- `pnpm exec playwright install` (first-time setup only)
- Ensure port `4173` is free before running Playwright.
- If you started local servers from Start, stop them first.
- `pnpm exec playwright test`

Playwright uses `playwright.config.ts` and starts the web preview server automatically.

Use either flow, not both at the same time:
- Start section: manual local development servers.
- End-to-End section: Playwright-managed preview server.

## Performance Verification

- `pnpm tsx scripts/seed-library.ts`
- Import `tmp/seed-library` and verify the UI remains responsive during drag/drop and album browsing.
