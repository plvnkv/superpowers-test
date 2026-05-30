# Task 6 Red-Green Evidence

Date: 2026-05-30

## Commit references

- Pre-route baseline (red): `de72c4d`
- Task 6 route surface (initial green): `20c5322`
- Task 6 contract hardening (UUID + uniqueness assertions): pending current commit

## Red run

Command:

```bash
pnpm --filter @photo-organizer/api test tests/routes/apiRoutes.test.ts
```

Output excerpt:

```text
FAIL  tests/routes/apiRoutes.test.ts
× returns albums array response (expected 200, received 404)
× starts an import job with 202 and job id (expected 202, received 404)
```

Notes:
- Red occurred before route handlers were registered in the server.

## Green run

Command:

```bash
pnpm --filter @photo-organizer/api test tests/routes/apiRoutes.test.ts
```

Output excerpt:

```text
✓ tests/routes/apiRoutes.test.ts (2)
  ✓ returns albums array response
  ✓ starts an import job with 202 and job id

Test Files  1 passed (1)
Tests  2 passed (2)
```

Notes:
- Initial green confirms `/albums` and `/imports` route surface.
- Current follow-up hardens `/imports` to return UUID job IDs and verifies uniqueness across requests.
