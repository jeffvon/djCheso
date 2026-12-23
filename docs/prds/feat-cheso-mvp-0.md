# PRD：Cheso MVP-0 协同切片

- **需求 ID**：`feat-cheso-mvp-0`
- **关联文档**：`docs/specs/feat-cheso-mvp-0.md`
- **原始业务参考**：`docs/prds/cheso-full-prd.md`

## 1. 业务目标与范围边界

- **目标**：在 `djCheso` 仓库中建立一个可运行、可测试的最小 Cheso 骨架，用它验证 `dsh-swarm` 的 PM、LEAD_DEV、SUPPORT_DEV 三角色以及 Mac-01/Mac-02 双机协同链路。
- **不做什么（防 AI 加戏）**：
  - 不接真实 Cheso 后端、OAuth、账号或积分系统；
  - 不接真实大模型、Deep Research、PPT/Word/PDF/海报/音频/视频生成；
  - 不接 Redis、BullMQ、PostgreSQL/MySQL；
  - 不实现 Nuxt 完整工作台；MVP-0 只提供静态三栏壳；
  - 不实现真实 DSH Plugin SDK 装载；MVP-0 只冻结 8 个工具契约和静态工具清单；
  - 不修改 `djSwarm/`、`.dsh-swarm/`、`.ai-sync/`、`tests/acceptance/` 或任何本需求范围外的路径。

## 2. 数据结构与接口约定

### 2.1 工具清单（共 8 个）

必须冻结以下工具名，原始 PRD 写“7 大工具”但列出了 8 个，本需求按 8 个处理：

```text
cheso_login
cheso_login_wait
cheso_whoami
cheso_logout
cheso_create
cheso_wait
cheso_stop
cheso_project_files
```

### 2.2 任务状态

`ChesoTask.status` 必须至少支持：

```text
queued
running
awaiting_input
completed
failed
cancelled
```

### 2.3 核心对象

- `ChesoTask`：`task_id`、`status`、`progress`、`questions`、`artifact`、`error`；
- `ChesoQuestion`：`question_id`、`prompt`、`options`（可空）、`answer`（可空）；
- `ChesoArtifact`：`artifact_id`、`kind`、`title`、`preview_url`（可空）。

MVP-0 的 `preview_url` 只做字段占位，不实现签名 URL 和真实文件服务。

## 3. 核心业务规则（EARS 句式）

1. **任务创建**：**当**调用 `createTask` 并传入 Prompt、产物类型和合法附件列表，**系统必须**返回一个新的 `task_id`，初始状态为 `queued`。
2. **任务推进**：**当**模拟引擎推进 `queued` 任务，**系统必须**进入 `running`；需要人类确认时进入 `awaiting_input` 并附带至少一个 `ChesoQuestion`。
3. **人机协同**：**当**提交问题答案，**系统必须**继续任务并最终产生 `completed` 状态和至少一个 `ChesoArtifact`。
4. **中断**：**当**调用 `stopTask`，**系统必须**将未完成任务置为 `cancelled`，且后续 `wait` 不得再把它推进为 `completed`。
5. **项目资产**：**当**调用 `listProjectFiles`，**系统必须**只返回指定 `project_id` 下的分类资产列表。
6. **工具契约冻结**：插件清单和共享契约必须使用同一组 8 个工具名，不得缺失或改名。

## 4. 验收标准

- [ ] AC-1：`packages/contracts` 暴露 8 个工具名和任务/问题/产物类型，类型检查通过。
- [ ] AC-2：`apps/server` 提供可测试的 Mock 任务引擎，覆盖创建、推进、追问、恢复、完成、停止和项目文件查询。
- [ ] AC-3：`apps/plugin/tools.json`（或等价静态清单）包含完整的 8 个工具名。
- [ ] AC-4：`apps/workbench` 提供可独立打开的三栏式静态壳，包含产物目录树、编辑画布和 Agent 进度/思维链区域。
- [ ] AC-5：根 `package.json` 的 `typecheck`、`build`、`test` 全部通过；`pnpm-lock.yaml` 已生成并可供 CI 使用。
- [ ] AC-6：两个开发任务通过 PR 自动合并并回收为 `DONE`。

本需求是 `dsh-swarm` 的协同切片，不新增 `tests/acceptance/` 文件；以包测试和 CI 门禁作为验收依据。

## 5. 非目标 / 约束

- 本期明确不做：真实外部服务、账号系统、积分系统、持久化数据库、媒体生成、真实 DSH 宿主插件装载。
- 需要兼容的历史行为：不改变现有 `dsh-swarm` 协议。
- 数据迁移、权限或支付相关风险：无；不得引入真实凭据或密钥。

## 6. 角色分工建议（Architect 填写）

- **LEAD_DEV / P1**：`t1`，TypeScript workspace、共享契约和 Mock 任务引擎。
- **SUPPORT_DEV / P2**：`t2`，8 工具静态清单；`t3`，静态三栏工作台壳。
- `t2`、`t3` 都依赖 `t1`；没有路径交集。
- **需要跨角色兜底吗**：否。
