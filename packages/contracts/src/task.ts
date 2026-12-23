import { z } from "zod";

export const CHESO_TASK_STATUSES = [
  "queued",
  "running",
  "awaiting_input",
  "completed",
  "failed",
  "cancelled",
] as const;

export type TaskStatus = (typeof CHESO_TASK_STATUSES)[number];

export const taskStatusSchema = z.enum(CHESO_TASK_STATUSES);

export const chesoQuestionSchema = z.object({
  question_id: z.string().min(1),
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).nullable().default(null),
  answer: z.string().nullable().default(null),
});

export type ChesoQuestion = z.infer<typeof chesoQuestionSchema>;

export const chesoArtifactSchema = z.object({
  artifact_id: z.string().min(1),
  kind: z.string().min(1),
  title: z.string().min(1),
  preview_url: z.string().min(1).nullable().default(null),
});

export type ChesoArtifact = z.infer<typeof chesoArtifactSchema>;

export const chesoTaskSchema = z.object({
  task_id: z.string().min(1),
  status: taskStatusSchema,
  progress: z.number().min(0).max(100),
  questions: z.array(chesoQuestionSchema).default([]),
  artifact: chesoArtifactSchema.nullable().default(null),
  error: z.string().nullable().default(null),
});

export type ChesoTask = z.infer<typeof chesoTaskSchema>;

export const chesoAttachmentSchema = z.object({
  path: z.string().min(1),
  name: z.string().min(1).optional(),
  mime_type: z.string().min(1).optional(),
});

export type ChesoAttachment = z.infer<typeof chesoAttachmentSchema>;

export const chesoProjectFileSchema = z.object({
  file_id: z.string().min(1),
  project_id: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  artifact_kind: z.string().min(1),
  preview_url: z.string().min(1).nullable().default(null),
  created_at: z.string().min(1),
});

export type ChesoProjectFile = z.infer<typeof chesoProjectFileSchema>;

export const ChesoQuestionSchema = chesoQuestionSchema;
export const ChesoArtifactSchema = chesoArtifactSchema;
export const ChesoTaskSchema = chesoTaskSchema;
export const ChesoAttachmentSchema = chesoAttachmentSchema;
export const ChesoProjectFileSchema = chesoProjectFileSchema;
export const TaskStatusSchema = taskStatusSchema;
