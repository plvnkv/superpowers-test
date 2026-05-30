# Photo Organizer Local Runbook

## Start

- `pnpm install`
- `pnpm --filter @photo-organizer/api dev`
- `pnpm --filter @photo-organizer/web dev`

## Test

- `pnpm -r test`
- `pnpm exec playwright test`

## Performance Verification

- `pnpm tsx scripts/seed-library.ts`
- Import `tmp/seed-library` and verify the UI remains responsive during drag/drop and album browsing.
