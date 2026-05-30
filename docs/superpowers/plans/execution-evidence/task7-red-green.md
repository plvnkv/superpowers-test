# Task 7 Red-Green Evidence

Date: 2026-05-30

## Commit references

- Pre-Task-7 baseline (red): `e4a217d`
- Task 7 implementation (green): `a61f288`
- Task 7 reproducibility/docs hardening: `71f7b8d`
- Task 7 drag/drop behavior hardening: `722cafb`
- Task 7 behavior completion and MIME-contract coverage: `150644d`
- Task 7 final persistence and placement completion: `924720b`

## Red run

Command:

```bash
pnpm --filter @photo-organizer/web test tests/homePage.test.tsx
```

Output excerpt:

```text
FAIL  tests/homePage.test.tsx
× renders date-group headers
× renders draggable albums
```

Notes:
- Red was captured before HomePage and AlbumCard implementations were wired via App.

## Green run

Command:

```bash
pnpm --filter @photo-organizer/web test tests/homePage.test.tsx
```

Output excerpt:

```text
✓ tests/homePage.test.tsx (8)
  ✓ renders date-group headers
  ✓ renders draggable albums
  ✓ writes drag payload on drag start
  ✓ moves album to target group on drop
  ✓ does not change groups on malformed drop data
  ✓ reorders within the same group on drop
  ✓ places dragged album before the target card on card drop
  ✓ ignores stale rollback from earlier failed reorder mutation

Test Files  1 passed (1)
Tests  8 passed (8)
```

Notes:
- Green confirms date-group rendering and draggable album card presence.
- Follow-up includes dnd helper round-trip test coverage in tests/dnd.test.ts.
