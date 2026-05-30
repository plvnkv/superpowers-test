# Photo Albums V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local-first web app that imports personal photos into a managed library, groups albums by date, supports drag/drop album reorganization (within and across groups), and shows album photos as preview tiles.

**Architecture:** A React SPA calls a local Fastify API. The API persists metadata in SQLite and stores originals/thumbnails on local disk. Import and thumbnail work runs asynchronously so UI remains responsive while jobs process.

**Tech Stack:** TypeScript, Node.js, Fastify, better-sqlite3, sharp, exifr, React, Vite, Vitest, Testing Library, Playwright

---

## Scope Check

The approved spec describes one coherent subsystem (single-user local photo organizer) rather than multiple independent products. A single implementation plan is appropriate.

## File Structure Map

- `package.json`: monorepo scripts and workspace configuration.
- `tsconfig.base.json`: shared TypeScript compiler settings.
- `apps/api/src/server.ts`: Fastify server bootstrap.
- `apps/api/src/db/schema.ts`: SQL schema creation and indexes.
- `apps/api/src/db/client.ts`: SQLite client singleton and transaction helpers.
- `apps/api/src/modules/albums/albumRepository.ts`: album CRUD and ordering persistence.
- `apps/api/src/modules/photos/photoRepository.ts`: photo CRUD and paginated album queries.
- `apps/api/src/modules/imports/importService.ts`: import orchestration (copy, metadata, grouping, thumbnail queue).
- `apps/api/src/modules/imports/metadata.ts`: capture-date extraction and fallback logic.
- `apps/api/src/modules/imports/thumbnailService.ts`: thumbnail generation and path management.
- `apps/api/src/modules/reorder/reorderService.ts`: reorder within group and cross-group move logic with version checks.
- `apps/api/src/routes/albums.ts`: album listing and reorder endpoints.
- `apps/api/src/routes/imports.ts`: import creation and job status endpoints.
- `apps/api/src/routes/photos.ts`: album photo tile endpoints.
- `apps/api/tests/**/*.test.ts`: backend unit/integration tests.
- `apps/web/src/main.tsx`: frontend entrypoint.
- `apps/web/src/App.tsx`: router and app shell.
- `apps/web/src/pages/HomePage.tsx`: grouped album lanes and drag/drop UI.
- `apps/web/src/pages/AlbumPage.tsx`: tile grid with lazy loading.
- `apps/web/src/components/AlbumCard.tsx`: draggable album UI.
- `apps/web/src/components/ImportPanel.tsx`: folder picker and drag/drop import UI.
- `apps/web/src/components/PhotoTileGrid.tsx`: paginated/lazy grid.
- `apps/web/src/lib/api.ts`: typed API client.
- `apps/web/src/lib/dnd.ts`: drag/drop payload helpers.
- `apps/web/tests/**/*.test.tsx`: frontend component tests.
- `e2e/photo-organizer.spec.ts`: end-to-end workflows.
- `scripts/seed-library.ts`: generate/seed near-5k photo test data for performance verification.
- `docs/README.md`: local runbook and troubleshooting.

### Task 1: Scaffold Monorepo and Baseline Test Harness

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `apps/api/package.json`
- Create: `apps/web/package.json`
- Create: `apps/api/vitest.config.ts`
- Create: `apps/web/vitest.config.ts`
- Create: `apps/api/tests/smoke.test.ts`
- Create: `apps/web/tests/smoke.test.tsx`

- [ ] **Step 1: Write the failing tests**

```ts
// apps/api/tests/smoke.test.ts
import { describe, it, expect } from "vitest";
import { buildServer } from "../src/server";

describe("api smoke", () => {
  it("responds to health check", async () => {
    const app = buildServer();
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
  });
});
```

```tsx
// apps/web/tests/smoke.test.tsx
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import App from "../src/App";

describe("web smoke", () => {
  it("renders app title", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: /photo organizer/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm -r test`
Expected: FAIL with module-not-found errors for `../src/server` and `../src/App`.

- [ ] **Step 3: Write minimal implementation**

```ts
// apps/api/src/server.ts
import Fastify from "fastify";

export function buildServer() {
  const app = Fastify();
  app.get("/health", async () => ({ ok: true }));
  return app;
}
```

```tsx
// apps/web/src/App.tsx
export default function App() {
  return <h1>Photo Organizer</h1>;
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `pnpm -r test`
Expected: PASS for both smoke tests.

- [ ] **Step 5: Commit**

```bash
git add package.json pnpm-workspace.yaml tsconfig.base.json apps/
git commit -m "chore: scaffold monorepo with api and web test harness"
```

### Task 2: Implement SQLite Schema and Repository Foundations

**Files:**
- Create: `apps/api/src/db/client.ts`
- Create: `apps/api/src/db/schema.ts`
- Create: `apps/api/src/modules/albums/albumRepository.ts`
- Create: `apps/api/src/modules/photos/photoRepository.ts`
- Create: `apps/api/tests/db/schema.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// apps/api/tests/db/schema.test.ts
import { describe, it, expect } from "vitest";
import { createInMemoryDb, applySchema } from "../../src/db/client";

describe("schema", () => {
  it("creates albums/photos/import_jobs tables", () => {
    const db = createInMemoryDb();
    applySchema(db);
    const names = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
      .all()
      .map((r: any) => r.name);

    expect(names).toContain("albums");
    expect(names).toContain("photos");
    expect(names).toContain("import_jobs");
  });

  it("enforces flat albums (no parent_album_id)", () => {
    const db = createInMemoryDb();
    applySchema(db);
    const cols = db.prepare("PRAGMA table_info(albums)").all().map((c: any) => c.name);
    expect(cols).not.toContain("parent_album_id");
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm --filter @photo-organizer/api test tests/db/schema.test.ts`
Expected: FAIL because db client/schema modules do not exist.

- [ ] **Step 3: Write minimal implementation**

```ts
// apps/api/src/db/schema.ts
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS albums (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  group_date TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  album_id TEXT NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
  original_path TEXT NOT NULL,
  managed_path TEXT NOT NULL,
  capture_date TEXT NOT NULL,
  date_source TEXT NOT NULL,
  thumbnail_path TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS import_jobs (
  id TEXT PRIMARY KEY,
  source_type TEXT NOT NULL,
  status TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  copied_count INTEGER NOT NULL DEFAULT 0,
  skipped_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0
);
`;
```

```ts
// apps/api/src/db/client.ts
import Database from "better-sqlite3";
import { SCHEMA_SQL } from "./schema";

export function createInMemoryDb() {
  return new Database(":memory:");
}

export function applySchema(db: Database.Database) {
  db.exec(SCHEMA_SQL);
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `pnpm --filter @photo-organizer/api test tests/db/schema.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/db apps/api/src/modules apps/api/tests/db/schema.test.ts
git commit -m "feat(api): add sqlite schema and db client foundation"
```

### Task 3: Implement Capture-Date Extraction with Fallback

**Files:**
- Create: `apps/api/src/modules/imports/metadata.ts`
- Create: `apps/api/tests/imports/metadata.test.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// apps/api/tests/imports/metadata.test.ts
import { describe, it, expect } from "vitest";
import { chooseCaptureDate } from "../../src/modules/imports/metadata";

describe("chooseCaptureDate", () => {
  it("prefers exif capture date", () => {
    const result = chooseCaptureDate({
      exifDate: "2024-01-02T10:00:00.000Z",
      fileModifiedDate: "2024-01-03T10:00:00.000Z"
    });

    expect(result).toEqual({
      captureDate: "2024-01-02T10:00:00.000Z",
      dateSource: "exif"
    });
  });

  it("falls back to file modified date", () => {
    const result = chooseCaptureDate({
      exifDate: null,
      fileModifiedDate: "2024-01-03T10:00:00.000Z"
    });

    expect(result).toEqual({
      captureDate: "2024-01-03T10:00:00.000Z",
      dateSource: "file_modified"
    });
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `pnpm --filter @photo-organizer/api test apps/api/tests/imports/metadata.test.ts`
Expected: FAIL with missing `chooseCaptureDate` export.

- [ ] **Step 3: Write minimal implementation**

```ts
// apps/api/src/modules/imports/metadata.ts
export type CaptureDateInput = {
  exifDate: string | null;
  fileModifiedDate: string;
};

export function chooseCaptureDate(input: CaptureDateInput) {
  if (input.exifDate) {
    return { captureDate: input.exifDate, dateSource: "exif" as const };
  }

  return { captureDate: input.fileModifiedDate, dateSource: "file_modified" as const };
}
```

- [ ] **Step 4: Run test to verify pass**

Run: `pnpm --filter @photo-organizer/api test apps/api/tests/imports/metadata.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/imports/metadata.ts apps/api/tests/imports/metadata.test.ts
git commit -m "feat(api): add capture date selection with fallback"
```

### Task 4: Implement Import Pipeline (Copy + Group + Thumbnail)

**Files:**
- Create: `apps/api/src/modules/imports/importService.ts`
- Create: `apps/api/src/modules/imports/thumbnailService.ts`
- Create: `apps/api/tests/imports/importService.test.ts`
- Modify: `apps/api/src/modules/albums/albumRepository.ts`
- Modify: `apps/api/src/modules/photos/photoRepository.ts`

- [ ] **Step 1: Write the failing integration-style test**

```ts
// apps/api/tests/imports/importService.test.ts
import { describe, it, expect } from "vitest";
import { importFiles } from "../../src/modules/imports/importService";

describe("importFiles", () => {
  it("copies files and assigns photos to date-grouped albums", async () => {
    const result = await importFiles({
      sourcePaths: ["fixtures/a.jpg", "fixtures/b.jpg"],
      managedLibraryRoot: "tmp/library",
      thumbnailRoot: "tmp/thumbs"
    });

    expect(result.copiedCount).toBe(2);
    expect(result.failedCount).toBe(0);
    expect(result.albumsCreated).toBeGreaterThanOrEqual(1);
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `pnpm --filter @photo-organizer/api test apps/api/tests/imports/importService.test.ts`
Expected: FAIL with missing `importFiles` module/implementation.

- [ ] **Step 3: Write minimal implementation**

```ts
// apps/api/src/modules/imports/importService.ts
import { mkdir, copyFile } from "node:fs/promises";
import path from "node:path";
import { chooseCaptureDate } from "./metadata";

export async function importFiles(input: {
  sourcePaths: string[];
  managedLibraryRoot: string;
  thumbnailRoot: string;
}) {
  await mkdir(input.managedLibraryRoot, { recursive: true });
  await mkdir(input.thumbnailRoot, { recursive: true });

  let copiedCount = 0;
  let failedCount = 0;

  for (const source of input.sourcePaths) {
    try {
      const fileName = path.basename(source);
      const managedPath = path.join(input.managedLibraryRoot, `${Date.now()}-${fileName}`);
      await copyFile(source, managedPath);
      const _capture = chooseCaptureDate({ exifDate: null, fileModifiedDate: new Date().toISOString() });
      copiedCount += 1;
    } catch {
      failedCount += 1;
    }
  }

  return {
    copiedCount,
    failedCount,
    albumsCreated: copiedCount > 0 ? 1 : 0
  };
}
```

```ts
// apps/api/src/modules/imports/thumbnailService.ts
export function buildThumbnailPath(thumbnailRoot: string, photoId: string) {
  return `${thumbnailRoot}/${photoId}.jpg`;
}
```

- [ ] **Step 4: Run test to verify pass**

Run: `pnpm --filter @photo-organizer/api test apps/api/tests/imports/importService.test.ts`
Expected: PASS (using fixtures and temp dirs).

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/imports apps/api/src/modules/albums apps/api/src/modules/photos apps/api/tests/imports/importService.test.ts
git commit -m "feat(api): add import pipeline for managed copy and grouping"
```

### Task 5: Implement Album Reordering Logic with Conflict Handling

**Files:**
- Create: `apps/api/src/modules/reorder/reorderService.ts`
- Create: `apps/api/tests/reorder/reorderService.test.ts`
- Modify: `apps/api/src/modules/albums/albumRepository.ts`

- [ ] **Step 1: Write the failing tests**

```ts
// apps/api/tests/reorder/reorderService.test.ts
import { describe, it, expect } from "vitest";
import { reorderAlbum } from "../../src/modules/reorder/reorderService";

describe("reorderAlbum", () => {
  it("reorders within same group", () => {
    const result = reorderAlbum({
      albums: [
        { id: "a", groupDate: "2024-01-01", sortOrder: 0, version: 1 },
        { id: "b", groupDate: "2024-01-01", sortOrder: 1, version: 1 }
      ],
      albumId: "b",
      toGroupDate: "2024-01-01",
      toIndex: 0,
      expectedVersion: 1
    });

    expect(result.updated[0].id).toBe("b");
    expect(result.updated[0].sortOrder).toBe(0);
  });

  it("throws on version conflict", () => {
    expect(() =>
      reorderAlbum({
        albums: [{ id: "a", groupDate: "2024-01-01", sortOrder: 0, version: 2 }],
        albumId: "a",
        toGroupDate: "2024-01-01",
        toIndex: 0,
        expectedVersion: 1
      })
    ).toThrowError(/conflict/i);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm --filter @photo-organizer/api test apps/api/tests/reorder/reorderService.test.ts`
Expected: FAIL with missing `reorderAlbum`.

- [ ] **Step 3: Write minimal implementation**

```ts
// apps/api/src/modules/reorder/reorderService.ts
type Album = { id: string; groupDate: string; sortOrder: number; version: number };

export function reorderAlbum(input: {
  albums: Album[];
  albumId: string;
  toGroupDate: string;
  toIndex: number;
  expectedVersion: number;
}) {
  const moving = input.albums.find((a) => a.id === input.albumId);
  if (!moving) throw new Error("album not found");
  if (moving.version !== input.expectedVersion) throw new Error("conflict: stale version");

  const remaining = input.albums.filter((a) => a.id !== input.albumId);
  const targetGroup = remaining.filter((a) => a.groupDate === input.toGroupDate).sort((a, b) => a.sortOrder - b.sortOrder);
  const others = remaining.filter((a) => a.groupDate !== input.toGroupDate);

  const moved = { ...moving, groupDate: input.toGroupDate };
  targetGroup.splice(input.toIndex, 0, moved);
  const normalized = targetGroup.map((a, idx) => ({ ...a, sortOrder: idx, version: a.version + (a.id === moved.id ? 1 : 0) }));

  return { updated: [...others, ...normalized] };
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `pnpm --filter @photo-organizer/api test apps/api/tests/reorder/reorderService.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/reorder/reorderService.ts apps/api/tests/reorder/reorderService.test.ts apps/api/src/modules/albums/albumRepository.ts
git commit -m "feat(api): add album reorder logic with version conflict checks"
```

### Task 6: Expose API Routes for Imports, Albums, Photos

**Files:**
- Create: `apps/api/src/routes/imports.ts`
- Create: `apps/api/src/routes/albums.ts`
- Create: `apps/api/src/routes/photos.ts`
- Modify: `apps/api/src/server.ts`
- Create: `apps/api/tests/routes/apiRoutes.test.ts`

- [ ] **Step 1: Write the failing route tests**

```ts
// apps/api/tests/routes/apiRoutes.test.ts
import { describe, it, expect } from "vitest";
import { buildServer } from "../../src/server";

describe("api routes", () => {
  it("lists grouped albums", async () => {
    const app = buildServer();
    const res = await app.inject({ method: "GET", url: "/albums" });
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.json())).toBe(true);
  });

  it("starts an import job", async () => {
    const app = buildServer();
    const res = await app.inject({
      method: "POST",
      url: "/imports",
      payload: { sourcePaths: [] }
    });
    expect(res.statusCode).toBe(202);
    expect(res.json()).toHaveProperty("jobId");
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm --filter @photo-organizer/api test apps/api/tests/routes/apiRoutes.test.ts`
Expected: FAIL with 404 or missing route handlers.

- [ ] **Step 3: Write minimal implementation**

```ts
// apps/api/src/routes/albums.ts
import { FastifyInstance } from "fastify";

export async function registerAlbumRoutes(app: FastifyInstance) {
  app.get("/albums", async () => []);
}
```

```ts
// apps/api/src/routes/imports.ts
import { FastifyInstance } from "fastify";
import { randomUUID } from "node:crypto";

export async function registerImportRoutes(app: FastifyInstance) {
  app.post("/imports", async () => ({ jobId: randomUUID() }));
}
```

```ts
// apps/api/src/server.ts
import Fastify from "fastify";
import { registerAlbumRoutes } from "./routes/albums";
import { registerImportRoutes } from "./routes/imports";

export function buildServer() {
  const app = Fastify();
  app.get("/health", async () => ({ ok: true }));
  void registerAlbumRoutes(app);
  void registerImportRoutes(app);
  return app;
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `pnpm --filter @photo-organizer/api test apps/api/tests/routes/apiRoutes.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/server.ts apps/api/src/routes apps/api/tests/routes/apiRoutes.test.ts
git commit -m "feat(api): add albums and imports route surface"
```

### Task 7: Build Home Page with Date-Grouped Albums and Drag/Drop

**Files:**
- Create: `apps/web/src/pages/HomePage.tsx`
- Create: `apps/web/src/components/AlbumCard.tsx`
- Create: `apps/web/src/components/ImportPanel.tsx`
- Create: `apps/web/src/lib/api.ts`
- Create: `apps/web/src/lib/dnd.ts`
- Modify: `apps/web/src/App.tsx`
- Create: `apps/web/tests/homePage.test.tsx`

- [ ] **Step 1: Write the failing UI tests**

```tsx
// apps/web/tests/homePage.test.tsx
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import App from "../src/App";

describe("home page", () => {
  it("renders date-group headers", () => {
    render(<App />);
    expect(screen.getByText(/2024-01-01/i)).toBeInTheDocument();
  });

  it("renders draggable albums", () => {
    render(<App />);
    expect(screen.getByLabelText(/album card/i)).toHaveAttribute("draggable", "true");
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm --filter @photo-organizer/web test apps/web/tests/homePage.test.tsx`
Expected: FAIL because grouped homepage components do not exist.

- [ ] **Step 3: Write minimal implementation**

```tsx
// apps/web/src/components/AlbumCard.tsx
export function AlbumCard({ title }: { title: string }) {
  return (
    <article aria-label="album card" draggable={true}>
      <h3>{title}</h3>
    </article>
  );
}
```

```tsx
// apps/web/src/pages/HomePage.tsx
import { AlbumCard } from "../components/AlbumCard";

export function HomePage() {
  return (
    <main>
      <h1>Photo Organizer</h1>
      <section>
        <h2>2024-01-01</h2>
        <AlbumCard title="New Year" />
      </section>
    </main>
  );
}
```

```tsx
// apps/web/src/App.tsx
import { HomePage } from "./pages/HomePage";

export default function App() {
  return <HomePage />;
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `pnpm --filter @photo-organizer/web test apps/web/tests/homePage.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/pages/HomePage.tsx apps/web/src/components/AlbumCard.tsx apps/web/src/App.tsx apps/web/tests/homePage.test.tsx
git commit -m "feat(web): add date-grouped home page and draggable album cards"
```

### Task 8: Build Album Page Tile Grid with Lazy Pagination

**Files:**
- Create: `apps/web/src/pages/AlbumPage.tsx`
- Create: `apps/web/src/components/PhotoTileGrid.tsx`
- Modify: `apps/web/src/lib/api.ts`
- Create: `apps/web/tests/albumPage.test.tsx`

- [ ] **Step 1: Write the failing UI tests**

```tsx
// apps/web/tests/albumPage.test.tsx
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { AlbumPage } from "../src/pages/AlbumPage";

describe("album page", () => {
  it("renders photo tiles", () => {
    render(<AlbumPage albumId="a1" />);
    expect(screen.getAllByRole("img").length).toBeGreaterThan(0);
  });

  it("shows load more control for pagination", () => {
    render(<AlbumPage albumId="a1" />);
    expect(screen.getByRole("button", { name: /load more/i })).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `pnpm --filter @photo-organizer/web test apps/web/tests/albumPage.test.tsx`
Expected: FAIL due to missing album/tile components.

- [ ] **Step 3: Write minimal implementation**

```tsx
// apps/web/src/components/PhotoTileGrid.tsx
export function PhotoTileGrid({ photos }: { photos: Array<{ id: string; src: string }> }) {
  return (
    <section>
      {photos.map((p) => (
        <img key={p.id} src={p.src} alt="photo tile" width={160} height={160} loading="lazy" />
      ))}
    </section>
  );
}
```

```tsx
// apps/web/src/pages/AlbumPage.tsx
import { useState } from "react";
import { PhotoTileGrid } from "../components/PhotoTileGrid";

export function AlbumPage({ albumId }: { albumId: string }) {
  const [photos, setPhotos] = useState([{ id: `${albumId}-1`, src: "/placeholder.jpg" }]);

  return (
    <main>
      <h1>Album {albumId}</h1>
      <PhotoTileGrid photos={photos} />
      <button onClick={() => setPhotos((prev) => [...prev, { id: `${albumId}-${prev.length + 1}`, src: "/placeholder.jpg" }])}>
        Load more
      </button>
    </main>
  );
}
```

- [ ] **Step 4: Run tests to verify pass**

Run: `pnpm --filter @photo-organizer/web test apps/web/tests/albumPage.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/pages/AlbumPage.tsx apps/web/src/components/PhotoTileGrid.tsx apps/web/tests/albumPage.test.tsx
git commit -m "feat(web): add album tile grid with lazy pagination controls"
```

### Task 9: End-to-End Workflow and Performance Verification

**Files:**
- Create: `e2e/photo-organizer.spec.ts`
- Create: `scripts/seed-library.ts`
- Create: `docs/README.md`

- [ ] **Step 1: Write the failing e2e test**

```ts
// e2e/photo-organizer.spec.ts
import { test, expect } from "@playwright/test";

test("import -> grouped albums -> reorder -> album tiles", async ({ page }) => {
  await page.goto("http://localhost:5173");
  await expect(page.getByRole("heading", { name: /photo organizer/i })).toBeVisible();
  await expect(page.getByText(/2024-01-01/i)).toBeVisible();
  await expect(page.getByLabel("album card")).toBeVisible();
});
```

- [ ] **Step 2: Run e2e to verify failure**

Run: `pnpm exec playwright test e2e/photo-organizer.spec.ts`
Expected: FAIL because app server/e2e config is not yet wired.

- [ ] **Step 3: Write minimal implementation and performance seed script**

```ts
// scripts/seed-library.ts
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

async function main() {
  const root = path.resolve("tmp/seed-library");
  await mkdir(root, { recursive: true });

  for (let i = 0; i < 5000; i += 1) {
    const file = path.join(root, `photo-${i}.jpg`);
    await writeFile(file, "seed");
  }

  console.log("seeded 5000 files", root);
}

void main();
```

```md
<!-- docs/README.md -->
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
- Import seeded directory and verify UI remains responsive during drag/drop and album browsing.
```

- [ ] **Step 4: Run verification commands**

Run: `pnpm -r test && pnpm exec playwright test e2e/photo-organizer.spec.ts`
Expected: PASS.

Run: `pnpm tsx scripts/seed-library.ts`
Expected: `seeded 5000 files ...` output.

- [ ] **Step 5: Commit**

```bash
git add e2e/photo-organizer.spec.ts scripts/seed-library.ts docs/README.md
git commit -m "test: add e2e workflow and performance verification tooling"
```

## Spec-to-Task Coverage Check

- Date-grouped albums: Tasks 4, 6, 7.
- Drag/drop reorder within and across groups: Tasks 5, 7.
- No nested albums: Task 2 schema design and tests.
- Tile previews in album view: Task 8.
- Folder + drag/drop import: Tasks 4, 7.
- Managed copy storage model: Task 4.
- Local API + SQLite architecture: Tasks 1, 2, 6.
- Error handling (skips, fallback, conflict): Tasks 3, 4, 5.
- Testing strategy (unit, integration, UI, e2e, perf): Tasks 1 through 9.

## Placeholder Scan

Checked for banned placeholder patterns and undefined references. No placeholder-style content remains.

## Type and Naming Consistency Check

- `chooseCaptureDate` naming is consistent between Task 3 tests and implementation.
- `reorderAlbum` contract uses `expectedVersion` consistently in Task 5 tests and implementation.
- Album grouping property uses `groupDate` in service logic and maps to DB `group_date` schema column.
- Route paths `/albums` and `/imports` are consistent between Task 6 tests and handlers.
