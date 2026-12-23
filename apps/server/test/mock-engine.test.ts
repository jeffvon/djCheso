import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chesoTaskSchema, type ChesoProjectFile } from "@cheso/contracts";
import {
  ChesoMockEngine,
  ChesoQuestionNotFoundError,
  ChesoTaskNotFoundError,
  ChesoTaskStateError,
  ChesoValidationError,
  createChesoMockEngine,
} from "../src/index.js";

describe("ChesoMockEngine.createTask", () => {
  it("creates a queued task with a unique id and no side effects", () => {
    const engine = new ChesoMockEngine();
    const first = engine.createTask({
      prompt: "做一份产品发布 PPT",
      artifactKind: "ppt",
      attachments: [{ path: "/tmp/brief.md", name: "brief.md" }],
    });
    const second = engine.createTask({
      prompt: "做一个活动落地页",
      artifact_kind: "web",
    });

    assert.equal(first.task_id, "task-0001");
    assert.equal(second.task_id, "task-0002");
    assert.notEqual(first.task_id, second.task_id);

    const task = engine.getTask(first.task_id);
    assert.equal(task.status, "queued");
    assert.equal(task.progress, 0);
    assert.deepEqual(task.questions, []);
    assert.equal(task.artifact, null);
    assert.equal(task.error, null);
    assert.doesNotThrow(() => chesoTaskSchema.parse(task));
  });

  it("rejects empty prompts, empty artifact kinds and invalid attachments", () => {
    const engine = new ChesoMockEngine();
    assert.throws(
      () => engine.createTask({ prompt: "   ", artifactKind: "ppt" }),
      ChesoValidationError,
    );
    assert.throws(
      () => engine.createTask({ prompt: "生成海报", artifactKind: "" }),
      ChesoValidationError,
    );
    assert.throws(
      () =>
        engine.createTask({
          prompt: "生成海报",
          artifactKind: "poster",
          attachments: [{ path: "" }],
        }),
      ChesoValidationError,
    );
    assert.equal(engine.listProjectFiles("project-demo").length, 2);
  });
});

describe("ChesoMockEngine state machine", () => {
  it("advances queued -> running -> awaiting_input with questions", () => {
    const engine = createChesoMockEngine();
    const { task_id: taskId } = engine.createTask({
      prompt: "设计一份年度总结",
      artifactKind: "ppt",
    });

    const running = engine.advanceTask(taskId);
    assert.equal(running.status, "running");
    assert.equal(running.progress, 20);

    const waiting = engine.advanceTask(taskId);
    assert.equal(waiting.status, "awaiting_input");
    assert.equal(waiting.progress, 50);
    assert.ok(waiting.questions.length >= 1);
    const question = waiting.questions[0];
    assert.ok(question);
    assert.equal(question.answer, null);
    assert.ok(question.prompt.includes("年度总结"));

    const stable = engine.waitTask(taskId);
    assert.equal(stable.status, "awaiting_input");
    assert.ok(stable.questions.length >= 1);
  });

  it("waitTask drives a fresh task to awaiting_input", () => {
    const engine = new ChesoMockEngine();
    const { task_id: taskId } = engine.createTask({
      prompt: "做一个发布网页",
      artifactKind: "web",
    });

    const waiting = engine.waitTask(taskId);
    assert.equal(waiting.status, "awaiting_input");
    assert.ok(waiting.questions.length >= 1);
    assert.equal(waiting.artifact, null);
  });

  it("answerTask resumes the task and completes it with an artifact", () => {
    const engine = new ChesoMockEngine();
    const { task_id: taskId } = engine.createTask({
      prompt: "制作播客封面",
      artifactKind: "poster",
    });
    const waiting = engine.waitTask(taskId);
    const question = waiting.questions[0];
    assert.ok(question);

    const completed = engine.answerTask(
      taskId,
      question.question_id,
      "精简商务，突出主标题",
    );
    assert.equal(completed.status, "completed");
    assert.equal(completed.progress, 100);
    assert.equal(completed.error, null);
    assert.equal(completed.questions[0]?.answer, "精简商务，突出主标题");
    assert.ok(completed.artifact);
    assert.equal(completed.artifact.kind, "poster");
    assert.equal(completed.artifact.preview_url, null);

    const afterWait = engine.waitTask(taskId);
    assert.equal(afterWait.status, "completed");
    assert.equal(afterWait.artifact?.artifact_id, completed.artifact.artifact_id);
  });

  it("rejects invalid answer transitions", () => {
    const engine = new ChesoMockEngine();
    const { task_id: taskId } = engine.createTask({
      prompt: "生成讲解视频",
      artifactKind: "video",
    });
    assert.throws(
      () => engine.answerTask(taskId, "question-0001", "提前回答"),
      ChesoTaskStateError,
    );

    const waiting = engine.waitTask(taskId);
    const question = waiting.questions[0];
    assert.ok(question);
    assert.throws(
      () => engine.answerTask(taskId, "question-9999", "答案"),
      ChesoQuestionNotFoundError,
    );
    assert.throws(
      () => engine.answerTask(taskId, question.question_id, "   "),
      ChesoValidationError,
    );

    const completed = engine.answerTask(
      taskId,
      question.question_id,
      "稳重风格",
    );
    assert.equal(completed.status, "completed");
    assert.throws(
      () =>
        engine.answerTask(taskId, question.question_id, "再次提交"),
      ChesoTaskStateError,
    );
  });

  it("stopTask cancels unfinished tasks and waitTask never completes them", () => {
    const engine = new ChesoMockEngine();

    const queued = engine.createTask({
      prompt: "待停止任务",
      artifactKind: "ppt",
    });
    const cancelledQueued = engine.stopTask(queued.task_id);
    assert.equal(cancelledQueued.status, "cancelled");
    assert.equal(engine.waitTask(queued.task_id).status, "cancelled");
    assert.equal(engine.getTask(queued.task_id).status, "cancelled");

    const waitingTask = engine.createTask({
      prompt: "等待中任务",
      artifactKind: "document",
    });
    const waiting = engine.waitTask(waitingTask.task_id);
    assert.equal(waiting.status, "awaiting_input");
    const stoppedWaiting = engine.stopTask(waitingTask.task_id);
    assert.equal(stoppedWaiting.status, "cancelled");
    assert.equal(engine.waitTask(waitingTask.task_id).status, "cancelled");
    assert.equal(engine.getTask(waitingTask.task_id).status, "cancelled");
  });

  it("stopTask does not overwrite completed tasks", () => {
    const engine = new ChesoMockEngine();
    const { task_id: taskId } = engine.createTask({
      prompt: "已完成任务",
      artifactKind: "ppt",
    });
    const waiting = engine.waitTask(taskId);
    const question = waiting.questions[0];
    assert.ok(question);
    engine.answerTask(taskId, question.question_id, "确认");
    const stopped = engine.stopTask(taskId);
    assert.equal(stopped.status, "completed");
    assert.ok(stopped.artifact);
  });

  it("throws a typed error for unknown tasks", () => {
    const engine = new ChesoMockEngine();
    assert.throws(() => engine.getTask("task-9999"), ChesoTaskNotFoundError);
    assert.throws(() => engine.waitTask("task-9999"), ChesoTaskNotFoundError);
    assert.throws(() => engine.stopTask("task-9999"), ChesoTaskNotFoundError);
    assert.throws(
      () => engine.answerTask("task-9999", "question-0001", "x"),
      ChesoTaskNotFoundError,
    );
  });
});

describe("ChesoMockEngine.listProjectFiles", () => {
  it("returns only files that belong to the requested project", () => {
    const engine = new ChesoMockEngine();
    const demoFiles = engine.listProjectFiles("project-demo");
    assert.equal(demoFiles.length, 2);
    assert.ok(demoFiles.every((file) => file.project_id === "project-demo"));
    assert.deepEqual(
      demoFiles.map((file) => file.category),
      ["presentation", "document"],
    );

    const launchFiles = engine.listProjectFiles("project-launch");
    assert.equal(launchFiles.length, 2);
    assert.ok(launchFiles.every((file) => file.project_id === "project-launch"));
    assert.deepEqual(engine.listProjectFiles("project-unknown"), []);
  });

  it("returns defensive copies and supports injected project files", () => {
    const injected: ChesoProjectFile[] = [
      {
        file_id: "file-a",
        project_id: "project-a",
        name: "a.md",
        category: "document",
        artifact_kind: "document",
        preview_url: null,
        created_at: "2026-01-01T00:00:00.000Z",
      },
      {
        file_id: "file-b",
        project_id: "project-b",
        name: "b.png",
        category: "poster",
        artifact_kind: "poster",
        preview_url: null,
        created_at: "2026-01-01T00:00:00.000Z",
      },
    ];
    const engine = new ChesoMockEngine({ projectFiles: injected });

    const files = engine.listProjectFiles("project-a");
    assert.equal(files.length, 1);
    const first = files[0];
    assert.ok(first);
    first.name = "mutated.md";
    assert.equal(engine.listProjectFiles("project-a")[0]?.name, "a.md");
    assert.deepEqual(engine.listProjectFiles("project-b").length, 1);
    assert.throws(
      () => engine.listProjectFiles("  "),
      ChesoValidationError,
    );
  });
});
