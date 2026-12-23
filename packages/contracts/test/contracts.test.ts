import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CHESO_TASK_STATUSES,
  CHESO_TOOL_CONTRACTS,
  CHESO_TOOL_COUNT,
  CHESO_TOOL_NAMES,
  chesoArtifactSchema,
  chesoCreateInputSchema,
  chesoLoginOutputSchema,
  chesoLoginWaitOutputSchema,
  chesoLogoutOutputSchema,
  chesoProjectFileSchema,
  chesoProjectFilesOutputSchema,
  chesoQuestionSchema,
  chesoStopOutputSchema,
  chesoTaskSchema,
  chesoWhoamiOutputSchema,
  getChesoToolContract,
  isChesoToolName,
  sampleArtifact,
  sampleProjectFiles,
  sampleQuestion,
  sampleTask,
  taskStatusSchema,
  type ChesoToolName,
} from "../src/index.js";

const EXPECTED_TOOL_NAMES: ChesoToolName[] = [
  "cheso_login",
  "cheso_login_wait",
  "cheso_whoami",
  "cheso_logout",
  "cheso_create",
  "cheso_wait",
  "cheso_stop",
  "cheso_project_files",
];

describe("tools contract", () => {
  it("freezes exactly the 8 Cheso tool names", () => {
    assert.deepEqual(CHESO_TOOL_NAMES, EXPECTED_TOOL_NAMES);
    assert.equal(CHESO_TOOL_COUNT, 8);
  });

  it("provides one input/output schema contract per tool", () => {
    assert.deepEqual(
      Object.keys(CHESO_TOOL_CONTRACTS).sort(),
      [...EXPECTED_TOOL_NAMES].sort(),
    );
    for (const name of EXPECTED_TOOL_NAMES) {
      assert.equal(isChesoToolName(name), true);
      const contract = getChesoToolContract(name);
      assert.equal(contract.name, name);
      assert.ok(contract.description.length > 0);
      assert.ok(contract.inputSchema);
      assert.ok(contract.outputSchema);
    }
    assert.equal(isChesoToolName("cheso_unknown"), false);
  });

  it("validates the minimal auth and project tool payloads", () => {
    const login = chesoLoginOutputSchema.parse({
      login_id: "login-1",
      login_url: "https://cheso.example/login/1",
      status: "pending",
    });
    assert.equal(login.status, "pending");

    const loginWait = chesoLoginWaitOutputSchema.parse({
      login_id: "login-1",
      status: "authorized",
      account: { account_id: "account-1", email: "dev@example.com" },
    });
    assert.equal(loginWait.account?.account_id, "account-1");

    const whoami = chesoWhoamiOutputSchema.parse({
      authenticated: false,
      account: null,
      credits: null,
    });
    assert.equal(whoami.authenticated, false);

    const logout = chesoLogoutOutputSchema.parse({ logged_out: true });
    assert.equal(logout.logged_out, true);

    const stop = chesoStopOutputSchema.parse({
      task_id: "task-0001",
      status: "cancelled",
    });
    assert.equal(stop.status, "cancelled");
  });

  it("validates the create task input and rejects invalid attachments", () => {
    const parsed = chesoCreateInputSchema.parse({
      prompt: "做一份产品发布 PPT",
      artifact_kind: "ppt",
      attachments: [{ path: "/tmp/brief.md" }],
    });
    assert.equal(parsed.attachments.length, 1);

    assert.throws(() =>
      chesoCreateInputSchema.parse({
        prompt: "",
        artifact_kind: "ppt",
      }),
    );
    assert.throws(() =>
      chesoCreateInputSchema.parse({
        prompt: "做一份产品发布 PPT",
        artifact_kind: "ppt",
        attachments: [{ path: "" }],
      }),
    );
  });
});

describe("task contract", () => {
  it("freezes the 6 task statuses", () => {
    assert.deepEqual(CHESO_TASK_STATUSES, [
      "queued",
      "running",
      "awaiting_input",
      "completed",
      "failed",
      "cancelled",
    ]);
    for (const status of CHESO_TASK_STATUSES) {
      assert.equal(taskStatusSchema.parse(status), status);
    }
    assert.equal(taskStatusSchema.safeParse("paused").success, false);
  });

  it("validates fixtures for tasks, questions, artifacts and project files", () => {
    assert.equal(
      chesoQuestionSchema.parse(sampleQuestion).question_id,
      "question-0001",
    );
    assert.equal(
      chesoArtifactSchema.parse(sampleArtifact).preview_url,
      null,
    );
    assert.equal(chesoTaskSchema.parse(sampleTask).questions.length, 1);

    const firstProjectFile = sampleProjectFiles[0];
    assert.ok(firstProjectFile);
    assert.equal(
      chesoProjectFileSchema.parse(firstProjectFile).project_id,
      "project-demo",
    );
    const projectFiles = chesoProjectFilesOutputSchema.parse({
      project_id: "project-demo",
      files: sampleProjectFiles,
    });
    assert.equal(projectFiles.files.length, 2);
  });

  it("rejects malformed tasks and out-of-range progress", () => {
    assert.throws(() =>
      chesoTaskSchema.parse({
        task_id: "task-0001",
        status: "unknown",
        progress: 0,
      }),
    );
    assert.throws(() =>
      chesoTaskSchema.parse({
        task_id: "task-0001",
        status: "running",
        progress: 101,
      }),
    );
  });
});
