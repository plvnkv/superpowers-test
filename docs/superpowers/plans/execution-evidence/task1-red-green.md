# Task 1 Red-Green Execution Evidence

Date: 2026-05-30
Task: Scaffold Monorepo and Baseline Test Harness

## Commit Sequence References

- Parent of Task 1 implementation commit: `2e503b442af9f5e2341e324f830d3614a10834ff`
- Task 1 implementation commit: `f1d00e2856045f045d748a64e2737d801efe8732`
- Relationship proof command:

```bash
git rev-parse --verify f1d00e2^
```

Observed output:

```text
2e503b442af9f5e2341e324f830d3614a10834ff
```

## Red Phase (Failing Tests)

Worktree setup commands:

```bash
git worktree add --detach /Users/plvnkv/Develop/superpowers-test/.worktrees/task1-red-parent 2e503b442af9f5e2341e324f830d3614a10834ff
cd /Users/plvnkv/Develop/superpowers-test/.worktrees/task1-red-parent
git checkout f1d00e2 -- package.json pnpm-workspace.yaml tsconfig.base.json apps/api/package.json apps/api/tests/smoke.test.ts apps/api/tsconfig.json apps/api/vitest.config.ts apps/web/package.json apps/web/tests/setup.ts apps/web/tests/smoke.test.tsx apps/web/tsconfig.json apps/web/vitest.config.ts
pnpm install
```

Red-phase test commands:

```bash
pnpm --filter @photo-organizer/api test
pnpm --filter @photo-organizer/web test
```

Key failing output excerpts:

```text
FAIL  tests/smoke.test.ts [ tests/smoke.test.ts ]
Error: Failed to load url ../src/server (resolved id: ../src/server) in .../apps/api/tests/smoke.test.ts. Does the file exist?
```

```text
FAIL  tests/smoke.test.tsx [ tests/smoke.test.tsx ]
Error: Failed to resolve import "../src/App" from "tests/smoke.test.tsx". Does the file exist?
```

## Green Phase (Passing Tests)

Green-phase command (run in worktree containing `f1d00e2`):

```bash
cd /Users/plvnkv/Develop/superpowers-test/.worktrees/photo-albums-v1
pnpm -r test
```

Key passing output excerpts:

```text
apps/web test$ vitest run
✓ tests/smoke.test.tsx (1 test)
Test Files  1 passed (1)
Tests  1 passed (1)

apps/api test$ vitest run
✓ tests/smoke.test.ts (1 test)
Test Files  1 passed (1)
Tests  1 passed (1)
```

## Notes

- The parent commit `2e503b4` predates monorepo scaffolding (`git ls-tree --name-only 2e503b4` shows only `.gitignore` and `docs`).
- To produce verifiable red evidence tied to Task 1 history, the smoke tests and workspace config were restored from `f1d00e2` into the parent-commit temp worktree while leaving `apps/api/src/server.ts` and `apps/web/src/App.tsx` absent.
- This yields the expected module-not-found failures before implementation, followed by a passing `pnpm -r test` on the implementation commit line.
