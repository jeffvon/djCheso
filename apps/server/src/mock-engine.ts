import {
  chesoAttachmentSchema,
  chesoTaskSchema,
  type ChesoArtifact,
  type ChesoAttachment,
  type ChesoProjectFile,
  type ChesoQuestion,
  type ChesoTask,
  type TaskStatus,
} from "@cheso/contracts";
import {
  ChesoEngineError,
  ChesoQuestionNotFoundError,
  ChesoTaskNotFoundError,
  ChesoTaskStateError,
  ChesoValidationError,
} from "./errors.js";
import { DEFAULT_PROJECT_FILES } from "./project-files.js";

export type ChesoCreateTaskInput = {
  prompt: string;
  attachments?: readonly ChesoAttachment[];
} & (
  | { artifactKind: string; artifact_kind?: string }
  | { artifactKind?: string; artifact_kind: string }
);

export interface ChesoCreateTaskResult {
  task_id: string;
}

export interface ChesoMockEngineOptions {
  projectFiles?: readonly ChesoProjectFile[];
}

interface InternalTask {
  task_id: string;
  prompt: string;
  artifactKind: string;
  attachments: ChesoAttachment[];
  status: TaskStatus;
  progress: number;
  questions: ChesoQuestion[];
  artifact: ChesoArtifact | null;
  error: string | null;
}

const ACTIVE_STATUSES: readonly TaskStatus[] = [
  "queued",
  "running",
  "awaiting_input",
];

function padSequence(prefix: string, value: number): string {
  return `${prefix}-${String(value).padStart(4, "0")}`;
}

export class ChesoMockEngine {
  private readonly tasks = new Map<string, InternalTask>();
  private readonly projectFiles: ChesoProjectFile[];
  private taskSequence = 0;
  private questionSequence = 0;
  private artifactSequence = 0;

  constructor(options: ChesoMockEngineOptions = {}) {
    const source = options.projectFiles ?? DEFAULT_PROJECT_FILES;
    this.projectFiles = source.map((file) => ({ ...file }));
  }

  createTask(input: ChesoCreateTaskInput): ChesoCreateTaskResult {
    if (typeof input.prompt !== "string" || input.prompt.trim().length === 0) {
      throw new ChesoValidationError("prompt 不能为空", [
        "prompt: 必须是非空字符串",
      ]);
    }
    const artifactKind = input.artifactKind ?? input.artifact_kind;
    if (typeof artifactKind !== "string" || artifactKind.trim().length === 0) {
      throw new ChesoValidationError("artifactKind 不能为空", [
        "artifactKind: 必须是非空字符串",
      ]);
    }
    const attachments = this.parseAttachments(input.attachments);

    this.taskSequence += 1;
    const taskId = padSequence("task", this.taskSequence);
    const task: InternalTask = {
      task_id: taskId,
      prompt: input.prompt.trim(),
      artifactKind: artifactKind.trim(),
      attachments,
      status: "queued",
      progress: 0,
      questions: [],
      artifact: null,
      error: null,
    };
    this.tasks.set(taskId, task);
    return { task_id: taskId };
  }

  getTask(taskId: string): ChesoTask {
    return this.toPublicTask(this.requireTask(taskId));
  }

  advanceTask(taskId: string): ChesoTask {
    const task = this.requireTask(taskId);
    switch (task.status) {
      case "queued":
        task.status = "running";
        task.progress = 20;
        break;
      case "running": {
        const allAnswered =
          task.questions.length > 0 &&
          task.questions.every((question) => question.answer !== null);
        if (allAnswered) {
          task.status = "completed";
          task.progress = 100;
          task.error = null;
          if (task.artifact === null) {
            task.artifact = this.buildArtifact(task);
          }
        } else if (task.questions.length === 0) {
          task.questions = [this.buildQuestion(task)];
          task.status = "awaiting_input";
          task.progress = 50;
        } else {
          task.status = "awaiting_input";
          task.progress = 50;
        }
        break;
      }
      case "awaiting_input":
      case "completed":
      case "failed":
      case "cancelled":
        break;
    }
    return this.toPublicTask(task);
  }

  waitTask(taskId: string): ChesoTask {
    let snapshot = this.getTask(taskId);
    let steps = 0;
    while (snapshot.status === "queued" || snapshot.status === "running") {
      this.advanceTask(taskId);
      snapshot = this.getTask(taskId);
      steps += 1;
      if (steps > 10) {
        throw new ChesoEngineError(
          "INVALID_TASK_STATE",
          `任务 ${taskId} 未能在有限步内推进`,
        );
      }
    }
    return snapshot;
  }

  answerTask(taskId: string, questionId: string, answer: string): ChesoTask {
    const task = this.requireTask(taskId);
    if (task.status !== "awaiting_input") {
      throw new ChesoTaskStateError(
        `任务 ${taskId} 当前状态为 ${task.status}，无法提交答案`,
      );
    }
    const question = task.questions.find(
      (candidate) => candidate.question_id === questionId,
    );
    if (question === undefined) {
      throw new ChesoQuestionNotFoundError(taskId, questionId);
    }
    if (question.answer !== null) {
      throw new ChesoTaskStateError(`问题 ${questionId} 已回答，不能重复提交`);
    }
    if (typeof answer !== "string" || answer.trim().length === 0) {
      throw new ChesoValidationError("answer 不能为空", [
        "answer: 必须是非空字符串",
      ]);
    }

    question.answer = answer;
    const allAnswered = task.questions.every(
      (candidate) => candidate.answer !== null,
    );
    if (allAnswered) {
      task.status = "running";
      task.progress = 75;
      this.advanceTask(taskId);
    } else {
      task.progress = 60;
    }
    return this.toPublicTask(task);
  }

  stopTask(taskId: string): ChesoTask {
    const task = this.requireTask(taskId);
    if (ACTIVE_STATUSES.includes(task.status)) {
      task.status = "cancelled";
    }
    return this.toPublicTask(task);
  }

  listProjectFiles(projectId: string): ChesoProjectFile[] {
    if (typeof projectId !== "string" || projectId.trim().length === 0) {
      throw new ChesoValidationError("project_id 不能为空", [
        "project_id: 必须是非空字符串",
      ]);
    }
    return this.projectFiles
      .filter((file) => file.project_id === projectId)
      .map((file) => ({ ...file }));
  }

  private requireTask(taskId: string): InternalTask {
    const task = this.tasks.get(taskId);
    if (task === undefined) {
      throw new ChesoTaskNotFoundError(taskId);
    }
    return task;
  }

  private parseAttachments(
    attachments: readonly ChesoAttachment[] | undefined,
  ): ChesoAttachment[] {
    if (attachments === undefined) {
      return [];
    }
    if (!Array.isArray(attachments)) {
      throw new ChesoValidationError("attachments 必须是数组", [
        "attachments: 必须是附件数组",
      ]);
    }
    const parsed: ChesoAttachment[] = [];
    attachments.forEach((attachment, index) => {
      const result = chesoAttachmentSchema.safeParse(attachment);
      if (!result.success) {
        const issues = result.error.issues.map((issue) => {
          const path = issue.path.join(".") || "attachment";
          return `${path}: ${issue.message}`;
        });
        throw new ChesoValidationError(
          `附件 #${index + 1} 不合法`,
          issues,
        );
      }
      parsed.push(result.data);
    });
    return parsed;
  }

  private buildQuestion(task: InternalTask): ChesoQuestion {
    this.questionSequence += 1;
    return {
      question_id: padSequence("question", this.questionSequence),
      prompt: `请确认「${task.prompt}」的${task.artifactKind}内容重点与呈现风格。`,
      options: ["精简商务", "科技深色"],
      answer: null,
    };
  }

  private buildArtifact(task: InternalTask): ChesoArtifact {
    this.artifactSequence += 1;
    return {
      artifact_id: padSequence("artifact", this.artifactSequence),
      kind: task.artifactKind,
      title: `${task.prompt}（${task.artifactKind}）`,
      preview_url: null,
    };
  }

  private toPublicTask(task: InternalTask): ChesoTask {
    return chesoTaskSchema.parse({
      task_id: task.task_id,
      status: task.status,
      progress: task.progress,
      questions: task.questions.map((question) => ({
        question_id: question.question_id,
        prompt: question.prompt,
        options: question.options === null ? null : [...question.options],
        answer: question.answer,
      })),
      artifact: task.artifact === null ? null : { ...task.artifact },
      error: task.error,
    });
  }
}

export function createChesoMockEngine(
  options: ChesoMockEngineOptions = {},
): ChesoMockEngine {
  return new ChesoMockEngine(options);
}
