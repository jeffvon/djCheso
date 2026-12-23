import { z } from "zod";
import {
  chesoAttachmentSchema,
  chesoProjectFileSchema,
  chesoTaskSchema,
  taskStatusSchema,
} from "./task.js";

export const CHESO_TOOL_NAMES = [
  "cheso_login",
  "cheso_login_wait",
  "cheso_whoami",
  "cheso_logout",
  "cheso_create",
  "cheso_wait",
  "cheso_stop",
  "cheso_project_files",
] as const;

export type ChesoToolName = (typeof CHESO_TOOL_NAMES)[number];

export const chesoToolNameSchema = z.enum(CHESO_TOOL_NAMES);

export const CHESO_TOOL_COUNT = CHESO_TOOL_NAMES.length;

export const CHESO_LOGIN_STATUSES = [
  "pending",
  "authorized",
  "expired",
] as const;

export type ChesoLoginStatus = (typeof CHESO_LOGIN_STATUSES)[number];

export const chesoLoginStatusSchema = z.enum(CHESO_LOGIN_STATUSES);

export const chesoAccountSchema = z.object({
  account_id: z.string().min(1),
  email: z.string().email().optional(),
  display_name: z.string().min(1).optional(),
});

export type ChesoAccount = z.infer<typeof chesoAccountSchema>;

export interface ChesoToolContract {
  name: ChesoToolName;
  description: string;
  inputSchema: z.ZodTypeAny;
  outputSchema: z.ZodTypeAny;
}

const emptyInputSchema = z.object({});

export const chesoLoginInputSchema = z.object({
  site: z.string().min(1).optional(),
});

export const chesoLoginOutputSchema = z.object({
  login_id: z.string().min(1),
  login_url: z.string().min(1),
  status: chesoLoginStatusSchema,
});

export const chesoLoginWaitInputSchema = z.object({
  login_id: z.string().min(1),
});

export const chesoLoginWaitOutputSchema = z.object({
  login_id: z.string().min(1),
  status: chesoLoginStatusSchema,
  account: chesoAccountSchema.nullable().default(null),
});

export const chesoWhoamiOutputSchema = z.object({
  authenticated: z.boolean(),
  account: chesoAccountSchema.nullable().default(null),
  credits: z.number().nonnegative().nullable().default(null),
});

export const chesoLogoutOutputSchema = z.object({
  logged_out: z.boolean(),
});

export const chesoCreateInputSchema = z.object({
  prompt: z.string().min(1),
  artifact_kind: z.string().min(1),
  attachments: z.array(chesoAttachmentSchema).default([]),
});

export const chesoCreateOutputSchema = z.object({
  task_id: z.string().min(1),
});

export const chesoWaitInputSchema = z.object({
  task_id: z.string().min(1),
});

export const chesoWaitOutputSchema = z.object({
  task: chesoTaskSchema,
});

export const chesoStopInputSchema = z.object({
  task_id: z.string().min(1),
});

export const chesoStopOutputSchema = z.object({
  task_id: z.string().min(1),
  status: taskStatusSchema,
});

export const chesoProjectFilesInputSchema = z.object({
  project_id: z.string().min(1),
});

export const chesoProjectFilesOutputSchema = z.object({
  project_id: z.string().min(1),
  files: z.array(chesoProjectFileSchema),
});

export const CHESO_TOOL_CONTRACTS: Record<ChesoToolName, ChesoToolContract> = {
  cheso_login: {
    name: "cheso_login",
    description: "Start a Cheso OAuth login flow and return a login URL.",
    inputSchema: chesoLoginInputSchema,
    outputSchema: chesoLoginOutputSchema,
  },
  cheso_login_wait: {
    name: "cheso_login_wait",
    description: "Poll a Cheso OAuth login flow until it resolves.",
    inputSchema: chesoLoginWaitInputSchema,
    outputSchema: chesoLoginWaitOutputSchema,
  },
  cheso_whoami: {
    name: "cheso_whoami",
    description: "Read the current Cheso account and credits.",
    inputSchema: emptyInputSchema,
    outputSchema: chesoWhoamiOutputSchema,
  },
  cheso_logout: {
    name: "cheso_logout",
    description: "Clear local credentials and revoke the Cheso session.",
    inputSchema: emptyInputSchema,
    outputSchema: chesoLogoutOutputSchema,
  },
  cheso_create: {
    name: "cheso_create",
    description: "Create a Cheso generation task from a prompt and attachments.",
    inputSchema: chesoCreateInputSchema,
    outputSchema: chesoCreateOutputSchema,
  },
  cheso_wait: {
    name: "cheso_wait",
    description: "Wait for a Cheso task, returning questions or an artifact.",
    inputSchema: chesoWaitInputSchema,
    outputSchema: chesoWaitOutputSchema,
  },
  cheso_stop: {
    name: "cheso_stop",
    description: "Stop an unfinished Cheso task and confirm its status.",
    inputSchema: chesoStopInputSchema,
    outputSchema: chesoStopOutputSchema,
  },
  cheso_project_files: {
    name: "cheso_project_files",
    description: "List classified assets that belong to a Cheso project.",
    inputSchema: chesoProjectFilesInputSchema,
    outputSchema: chesoProjectFilesOutputSchema,
  },
};

export const chesoToolContracts = CHESO_TOOL_CONTRACTS;

export const ChesoToolNameSchema = chesoToolNameSchema;

export function isChesoToolName(value: string): value is ChesoToolName {
  return chesoToolNameSchema.safeParse(value).success;
}

export function getChesoToolContract(name: ChesoToolName): ChesoToolContract {
  return CHESO_TOOL_CONTRACTS[name];
}
