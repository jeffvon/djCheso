export type ChesoEngineErrorCode =
  | "TASK_NOT_FOUND"
  | "QUESTION_NOT_FOUND"
  | "INVALID_TASK_STATE"
  | "VALIDATION_ERROR";

export class ChesoEngineError extends Error {
  readonly code: ChesoEngineErrorCode;

  constructor(code: ChesoEngineErrorCode, message: string) {
    super(message);
    this.name = "ChesoEngineError";
    this.code = code;
  }
}

export class ChesoTaskNotFoundError extends ChesoEngineError {
  readonly taskId: string;

  constructor(taskId: string) {
    super("TASK_NOT_FOUND", `任务不存在: ${taskId}`);
    this.name = "ChesoTaskNotFoundError";
    this.taskId = taskId;
  }
}

export class ChesoQuestionNotFoundError extends ChesoEngineError {
  readonly taskId: string;
  readonly questionId: string;

  constructor(taskId: string, questionId: string) {
    super(
      "QUESTION_NOT_FOUND",
      `任务 ${taskId} 中不存在问题: ${questionId}`,
    );
    this.name = "ChesoQuestionNotFoundError";
    this.taskId = taskId;
    this.questionId = questionId;
  }
}

export class ChesoTaskStateError extends ChesoEngineError {
  constructor(message: string) {
    super("INVALID_TASK_STATE", message);
    this.name = "ChesoTaskStateError";
  }
}

export class ChesoValidationError extends ChesoEngineError {
  readonly issues: string[];

  constructor(message: string, issues: string[] = []) {
    super("VALIDATION_ERROR", message);
    this.name = "ChesoValidationError";
    this.issues = issues;
  }
}
