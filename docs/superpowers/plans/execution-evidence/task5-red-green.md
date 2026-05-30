# Task 5 Red-Green Evidence

Date: 2026-05-30

## Commit references

- Pre-implementation baseline (red): `473dd52`
- Task 5 implementation (green validation): `5818bb6`

## Red run

Command:

```bash
pnpm --filter @photo-organizer/api test tests/reorder/reorderService.test.ts
```

Output excerpt:

```text
FAIL  tests/reorder/reorderService.test.ts
Error: Failed to load url ../../src/modules/reorder/reorderService
```

Notes:
- Red failure occurred before creating the reorder module.

## Green run

Command:

```bash
pnpm --filter @photo-organizer/api test tests/reorder/reorderService.test.ts
```

Output excerpt:

```text
✓ tests/reorder/reorderService.test.ts (3)
  ✓ reorders within same group
  ✓ moves album across groups and reindexes both groups
  ✓ throws on version conflict

Test Files  1 passed (1)
Tests  3 passed (3)
```

Notes:
- Green confirms within-group reorder, cross-group move behavior, and conflict checks.
