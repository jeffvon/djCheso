import type {
  ChesoArtifact,
  ChesoProjectFile,
  ChesoQuestion,
  ChesoTask,
} from "./task.js";

export const sampleQuestion: ChesoQuestion = {
  question_id: "question-0001",
  prompt: "请确认演示文稿的页数和主视觉风格。",
  options: ["8 页 · 极简商务", "12 页 · 科技深色"],
  answer: null,
};

export const sampleArtifact: ChesoArtifact = {
  artifact_id: "artifact-0001",
  kind: "ppt",
  title: "Cheso MVP-0 演示文稿",
  preview_url: null,
};

export const sampleTask: ChesoTask = {
  task_id: "task-0001",
  status: "awaiting_input",
  progress: 45,
  questions: [sampleQuestion],
  artifact: null,
  error: null,
};

export const sampleProjectFiles: ChesoProjectFile[] = [
  {
    file_id: "file-0001",
    project_id: "project-demo",
    name: "cheso-mvp-0-deck.pptx",
    category: "presentation",
    artifact_kind: "ppt",
    preview_url: null,
    created_at: "2026-01-01T00:00:00.000Z",
  },
  {
    file_id: "file-0002",
    project_id: "project-demo",
    name: "design-notes.md",
    category: "document",
    artifact_kind: "document",
    preview_url: null,
    created_at: "2026-01-01T00:00:00.000Z",
  },
];
