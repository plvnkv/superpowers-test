# Task 4 Red-Green Evidence

Date: 2026-05-30

## Commit references

- Pre-fix baseline (red reproduction): `4edf436`
- Fix commit (green validation): `eacf0c0`

## Red run

Command:

```bash
pnpm --filter @photo-organizer/api test tests/imports/importService.test.ts
```

Output excerpt:

```text
FAIL  tests/imports/importService.test.ts > importFiles > groups by date and counts only newly created albums when reusing existing ones
AssertionError: expected 2 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 2

Test Files  1 failed (1)
Tests  1 failed | 1 passed (2)
```

Notes:
- Red was reproduced by temporarily restoring the pre-fix `albumsCreated` increment placement in `importService.ts`.

## Green run

Command:

```bash
pnpm --filter @photo-organizer/api test tests/imports/importService.test.ts
```

Output excerpt:

```text
✓ tests/imports/importService.test.ts (3)
✓ importFiles (3)
  ✓ copies files and returns grouping/count signals
  ✓ groups by date and counts only newly created albums when reusing existing ones
  ✓ does not create or count albums for failed files and captures failure context

Test Files  1 passed (1)
Tests  3 passed (3)
```

Notes:
- Green confirms `albumsCreated` counts only true album creations and that date grouping behaves as expected across reused and newly created albums.
