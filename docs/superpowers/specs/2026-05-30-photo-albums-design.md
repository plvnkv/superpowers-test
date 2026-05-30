# Photo Albums Organizer Design

Date: 2026-05-30
Topic: Photo albums organizer (local-first web app)
Status: Approved design for implementation planning

## 1. Goals

Build a version 1 application for personal use that helps organize photos into albums with these required behaviors:
- Albums are grouped by date.
- Albums can be reorganized on the main page via drag and drop.
- Albums are never nested inside other albums.
- Inside each album, photos are displayed as preview tiles.

## 2. Scope

In scope for version 1:
- Platform: Web app (desktop/laptop browser).
- Storage model: Local files only.
- Grouping source: Photo capture date by default (EXIF when available).
- Reorganization: Drag/drop both within date group and across date groups.
- Library scale target: Up to 5,000 photos.
- Import methods: Folder import and drag/drop import.
- File ownership: Copy imported photos into an app-managed library.
- Editing: No editing tools; organization and viewing only.

Out of scope for version 1:
- Multi-user support.
- Cloud sync/backup.
- Album nesting.
- Advanced search and tagging.
- Photo editing (crop, rotate, color adjustment).

## 3. Chosen Approach

Recommended and approved approach:
- Single-page web application for UI.
- Local API service for import and media-processing work.
- SQLite for metadata persistence.
- Local filesystem for managed originals and generated thumbnails.

Rationale:
- Fastest path to a reliable personal-use product.
- Keeps UI responsive while import and thumbnail jobs run in backend workers.
- Supports deterministic ordering and restart-safe state.
- Meets the 5,000 photo target with manageable complexity.

## 4. Architecture

### 4.1 Frontend SPA

Main responsibilities:
- Main page with date-grouped album lanes.
- Drag/drop album reordering interactions.
- Import entry points (folder picker and drag/drop zone).
- Album detail page with tiled photo preview grid and lazy loading.

### 4.2 Local API Service

Main responsibilities:
- Accept and track import jobs.
- Copy source files into managed library storage.
- Extract metadata (capture date) and generate thumbnails.
- Persist and update album ordering operations.
- Enforce the no-nested-album rule through data model and API contracts.

### 4.3 Data and Storage Layer

Main responsibilities:
- Persist albums/photos/import jobs in SQLite.
- Store copied originals in a managed media directory.
- Store thumbnail derivatives in a thumbnail cache directory.

## 5. Components

### 5.1 Import Manager

Responsibilities:
- Handle folder and drag/drop imports.
- Copy originals into managed storage.
- Extract capture date from EXIF metadata; fallback to file timestamp when unavailable.
- Assign photos to date-grouped albums.
- Record per-file results (copied/skipped/failed).

### 5.2 Album Organizer

Responsibilities:
- Maintain album ordering inside each date group.
- Handle cross-group moves that update group date and insertion position.
- Keep album structure flat (no parent/child relationships).

### 5.3 Photo Grid Service

Responsibilities:
- Build and serve thumbnail tiles.
- Return paginated photo lists for album views.
- Provide lightweight preview metadata (name, dimensions, capture date).

## 6. Data Model (High-Level)

Album:
- id
- title
- group_date (normalized date key)
- sort_order
- created_at
- updated_at

Photo:
- id
- album_id
- original_path
- managed_path
- capture_date
- thumbnail_path
- width
- height
- created_at

ImportJob:
- id
- source_type
- status
- started_at
- finished_at
- copied_count
- skipped_count
- failed_count

Constraint:
- No parent_album_id field exists; album nesting is structurally impossible.

## 7. Data Flows

### 7.1 Import Flow

1. User selects folder or drags files/folders into the app.
2. Frontend sends import request to API.
3. API creates an import job and enqueues processing.
4. Worker copies files to managed library, extracts metadata, generates thumbnails.
5. Worker groups photos by capture date and creates/updates albums.
6. Frontend receives progress updates and refreshes album/photo views when complete.

### 7.2 Album Reorganization Flow

1. User drags an album card on the main page.
2. Frontend determines drop intent (same group reorder or cross-group move).
3. API persists new ordering and optional group_date change.
4. Frontend updates optimistically and rolls back if API rejects.

### 7.3 Album Browsing Flow

1. User opens an album.
2. Frontend requests paginated tiles.
3. API returns metadata plus thumbnail URLs/paths.
4. Frontend lazy-loads tiles for smooth scrolling.

## 8. Error Handling and Resilience

Import and file errors:
- Unsupported/corrupt files are skipped.
- Errors are captured in import-job results and shown in summary UI.
- Managed library uses deterministic unique naming to avoid overwrite collisions.

Metadata fallbacks:
- If capture date is missing, fallback to file modified timestamp.
- Persist date_source so grouping origin is traceable.

Ordering conflicts:
- If reorder request conflicts with stale client state, return conflict response.
- Frontend refetches latest ordering snapshot and prompts retry.

Resilience:
- Import job status is persisted and restart-safe.
- Partial failures do not abort entire import unless fatal storage errors occur.

## 9. Non-Functional Targets

Performance targets for version 1:
- Responsive browsing and reorder interactions with a 5,000-photo library.
- Thumbnail-first rendering for album grids.
- Paginated/lazy-loaded tile retrieval to avoid large one-shot payloads.

Usability targets:
- Clear progress indication during imports.
- Predictable drag/drop behavior for within-group and cross-group moves.
- Flat album hierarchy always visible and understandable.

## 10. Testing Strategy

Unit tests:
- Capture-date extraction and fallback rules.
- Date grouping behavior.
- Ordering/reindexing for within-group and cross-group moves.
- File collision naming logic.

Integration tests:
- End-to-end import from source files to DB rows and thumbnail outputs.
- Reorder APIs with conflict scenarios and recovery behavior.

UI tests:
- Main-page drag/drop interactions.
- Date-group rendering and updates.
- Album tile pagination and lazy loading.

Performance verification:
- Seed library near 5,000 photos.
- Validate startup, album open, scrolling, and reorder responsiveness.

## 11. Risks and Mitigations

Risk: Metadata inconsistency across image files.
- Mitigation: deterministic fallback order and persisted date_source marker.

Risk: Drag/drop complexity causing ordering bugs.
- Mitigation: explicit ordering API contracts, optimistic UI with server reconciliation, focused test coverage.

Risk: Import throughput variance by hardware.
- Mitigation: background job processing, chunked work, progress feedback.

## 12. Future Enhancements (Post-v1)

- Optional cloud sync.
- Folder watch for automatic imports.
- Search/filter/tagging.
- Basic editing tools.
- Desktop packaging layer if native integration is needed.

## 13. Open Decisions

No unresolved design decisions remain for version 1 based on current approvals.
