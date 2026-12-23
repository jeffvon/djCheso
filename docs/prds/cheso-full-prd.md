# DSH-Cheso 全栈复刻版 PRD（原始业务输入摘要）

> 本文档是用户提供的业务需求摘要，用于 `dsh-swarm` 的协同验证和后续阶段参考。
> 当前仓库的 MVP-0 只实现 `docs/prds/feat-cheso-mvp-0.md` 中列出的切片；本文档不代表本次迭代的全部交付范围。

## 1. 系统架构

项目由两个独立但强耦合的子系统组成：

1. **DSH 端侧插件（dsh-cheso-design 复刻版）**
   - DSH 宿主内的身份鉴权、本地文件安全审批与上传；
   - 异步创建任务、长轮询挂起、人机协同 Question Card / Artifact Card；
   - 浏览器内存级短效签名预览；
   - 按站点隔离凭证与历史项目。
2. **Cheso AI 核心创作引擎（后端与工作台）**
   - 多模型动态路由；
   - 自主联网交叉调研；
   - 意图追问挂起与恢复；
   - `DESIGN.md` 结构化内容大纲；
   - PPTX / 交互网页 / 海报 / 视频 / 播客音频生成；
   - 在线自由编辑画布与资产管理。

## 2. 技术选型

- 兼容 DeepSeek Harness Web Profile，插件入口为 `lib/index.js`、`lib/client.js`。
- DSH 插件：TypeScript + Node.js + DSH Plugin SDK。
- AI 编排与工作台：Nuxt + Nuxt UI + Vercel AI SDK + Redis + PostgreSQL/MySQL。
- 任务队列：BullMQ；任务状态机与长轮询通知使用 Redis。

## 3. DSH 端侧工具规范

列表原文称“7 大核心工具”，但实际列出 8 个：

| 工具 | 功能 |
| --- | --- |
| `cheso_login` / `cheso_login_wait` | OAuth 授权登录与状态轮询，按站点隔离保存凭证 |
| `cheso_whoami` / `cheso_logout` | 查询账号及积分；清除本地凭证并调用服务端吊销 |
| `cheso_create` | 接收 Prompt、附件路径、目标产物类型，返回 `task_id` |
| `cheso_wait` | 挂起监听任务；必要时渲染 Question Card；完成后返回 Artifact Card |
| `cheso_stop` | 向服务端发送终止信号并校验最终状态 |
| `cheso_project_files` | 按项目检索全部分类资产 |

### 端侧安全

- 产物预览使用短效签名 URL，不暴露永久公网地址；
- URL 仅驻留浏览器内存；
- 多站点环境隔离凭证、历史项目记录；
- 本地文件上传前需要经过 DSH Host 的安全审批。

> 原始输入中“导出到 Google 表格中”一句与当前 Cheso 产品目标关系不明确，暂列为待澄清项，不纳入 MVP-0。

## 4. Cheso 五阶段 Agent 工作流

1. **输入解析与提示词增强**：解析 PDF/Word/Markdown/TXT/图片，提取文本、Logo 主色等；对短需求做结构化改写。
2. **自主调研**：联网检索、识别转载、抓取一手信源、交叉核验，输出带引用的事实清单。
3. **结构化规划与 HITL**：生成 `DESIGN.md`（叙事、分页大纲、视觉规范、色板、排版）；在渲染前挂起工作流，向 Question Card 或工作台画布请求确认。
4. **多模态生成**：
   - PPT（连续幻灯片视图 + 逻辑脑图视图，导出 `.pptx`）；
   - 交互 H5/网页；
   - 海报/图像；
   - 播客音频/讲解视频（TTS + FFmpeg）。
5. **多模型动态路由**：复杂规划路由高推理模型，轻量改写路由 Flash 模型，图像路由专用文生图模型。

## 5. 在线工作台

- 三栏式：左侧产物目录树，中间自由编辑画布，右侧 Agent 思维链/进度面板。
- 支持点击元素后输入自然语言修改要求，手动微调样式、保存模板。
- 分享权限：公开链接、访问密码、邮箱白名单。

## 6. 非功能需求

- 长任务需持久化任务队列与状态，支持断线重连、跨周期恢复。
- 用户级并发限制（示例：单账号最多 10 个并发任务）。
- 按动作粒度的 Credits 预扣与退还。
- Redis/PostgreSQL 负责任务、项目、资产持久化；真实模型、图像、TTS、视频能力需要外部服务凭据。

## 7. MVP-0 取舍

本次仅验证 DSH-Cheso 的最小协同切片，完整架构、真实模型服务、OAuth、Redis/PostgreSQL、多模态生成和大模型路由详见后续阶段。
