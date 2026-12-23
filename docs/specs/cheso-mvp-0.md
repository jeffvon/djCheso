# 技术方案：feat-cheso-mvp-0

## 1. 目标与边界

在 `djCheso` 仓库内建立 MVP-0 的最小可运行骨架：

- TypeScript + pnpm workspace；
- `packages/contracts`：8 个 Cheso 工具名、任务/问题/产物类型；
- `apps/server`：确定性 Mock 任务引擎及测试；
- `apps/plugin`：静态 DSH 工具清单（不接 DSH Plugin SDK）；
- `apps/workbench`：静态三栏工作台壳（不接 Nuxt）；
- 通过 `dsh-swarm` 的 LEAD_DEV/SUPPORT_DEV 双机任务完成实现与自动合并。

不实现真实 OAuth、Cheso 后端、Redis/PostgreSQL、模型路由、PPT/网页/音视频生成。

## 2. 文件布局与任务边界

```text
djCheso/
  package.json                         # t1 可改（devDependencies / scripts）
  pnpm-lock.yaml                       # t1 生成/更新
  tsconfig.base.json                   # t1 创建
  packages/contracts/                  # t1
  apps/server/                         # t1
  apps/plugin/                         # t2
  apps/workbench/                      # t3
```

- `t1`：`LEAD_DEV`，依赖无，locked_paths：
  `package.json`, `pnpm-lock.yaml`, `tsconfig.base.json`, `packages/contracts/**`, `apps/server/**`
- `t2`：`SUPPORT_DEV`，`depends_on: ["t1"]`，locked_paths：`apps/plugin/**`
- `t3`：`SUPPORT_DEV`，`depends_on: ["t1"]`，locked_paths：`apps/workbench/**`

`apps/plugin` 和 `apps/workbench` 在 MVP-0 中**不要创建 `package.json`**，避免改变 pnpm workspace/lockfile；它们是静态文件目录，由根 `pnpm -r` 自动忽略。`t2`/`t3` 不修改根 `package.json` 或 `pnpm-lock.yaml`。

## 3. 共享契约

`packages/contracts` 至少提供：

- 工具名联合类型/常量，包含 8 个工具：
  `cheso_login`、`cheso_login_wait`、`cheso_whoami`、`cheso_logout`、`cheso_create`、`cheso_wait`、`cheso_stop`、`cheso_project_files`；
- `TaskStatus`：`queued | running | awaiting_input | completed | failed | cancelled`；
- `ChesoTask`、`ChesoQuestion`、`ChesoArtifact` 类型与校验 schema；
- 8 个工具的最小输入/输出 schema；
- 单元测试覆盖工具清单数量和状态枚举。

推荐使用 Zod 作为运行时校验，TypeScript 严格模式。

## 4. Mock 任务引擎

`apps/server` 至少提供一个可导入的 `ChesoMockEngine`（或等价 API），行为确定、无需外部网络：

- `createTask({ prompt, artifactKind, attachments? })` -> `{ task_id }`；
- `getTask(taskId)` / `waitTask(taskId)` 返回任务状态、问题、产物、错误；
- `answerTask(taskId, questionId, answer)` 恢复并推进任务；
- `stopTask(taskId)` 将未完成任务置为 `cancelled`；
- `listProjectFiles(projectId)` 返回该项目的资产列表。

Mock 流程必须能产生以下可测试轨迹：

```text
queued -> running -> awaiting_input -> (answer) -> completed
queued/running -> cancelled (stop)
```

可以只用内存存储；不需要 HTTP 服务。必须有自动化单元测试。

## 5. DSH 插件静态清单

`apps/plugin` 提供一个静态、可被后续插件接入读取的工具清单：

- `tools.json`：8 个工具名的数组/对象，包含 description 和最小 input schema；
- `index.mjs`：导出清单或简单的只读访问函数；
- 不安装、不导入真实 DSH Plugin SDK；不声称已经完成宿主插件装载。

## 6. 工作台静态壳

`apps/workbench` 提供无需构建、可直接打开的最小页面：

- `index.html`、`styles.css`、`app.js`；
- 三栏布局：左侧产物目录树、中间编辑画布、右侧 Agent 进度/思维链；
- 使用静态 Mock 数据，包含工具/任务/产物示例；
- 不引入 Nuxt、Vue、React 或网络请求。

## 7. 门禁

- `pnpm install` 后生成/更新 `pnpm-lock.yaml`；
- 根命令：`pnpm run typecheck`、`pnpm run build`、`pnpm run test`；
- t1 必须保证根脚本能够递归运行 workspace 包脚本；
- CI 会执行 `pnpm install --frozen-lockfile`，因此 `t1` 必须提交完整 lockfile。

## 8. 验收说明

- 优先验证 `dsh-swarm` 的依赖任务领取、角色亲和、本地门禁、PR、CI、自动合并和 DONE 回收；
- 不扩展 `tests/acceptance/`，包内测试即可；
- 若模型对 mock 状态机接口有歧义，按任务消息流程向 PM/Architect 澄清，不得自行扩大范围。
