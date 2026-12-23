import type { ChesoProjectFile } from "@cheso/contracts";

export const DEFAULT_PROJECT_FILES: readonly ChesoProjectFile[] = [
  {
    file_id: "file-1001",
    project_id: "project-demo",
    name: "cheso-mvp-0-deck.pptx",
    category: "presentation",
    artifact_kind: "ppt",
    preview_url: null,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    file_id: "file-1002",
    project_id: "project-demo",
    name: "design-outline.md",
    category: "document",
    artifact_kind: "document",
    preview_url: null,
    created_at: "2026-01-01T00:05:00.000Z",
  },
  {
    file_id: "file-2001",
    project_id: "project-launch",
    name: "launch-landing-page.html",
    category: "web",
    artifact_kind: "web",
    preview_url: null,
    created_at: "2026-01-02T00:00:00.000Z",
  },
  {
    file_id: "file-2002",
    project_id: "project-launch",
    name: "launch-poster.png",
    category: "poster",
    artifact_kind: "poster",
    preview_url: null,
    created_at: "2026-01-02T00:10:00.000Z",
  },
];
