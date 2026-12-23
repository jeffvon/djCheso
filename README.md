# djCheso

DSH-Cheso 复刻产品的 **MVP-0 验证项目**，用于测试和打磨 `dsh-swarm` 的三角色、双机协同链路。

> 本仓库优先服务于 `dsh-swarm` 的可靠性验证；Cheso 完整产品能力不在 MVP-0 的实现范围内。

## 目录约定

```text
djCheso/                    ← 业务项目仓库
  djSwarm/                  ← dsh-swarm 工具仓库（独立 Git clone，被忽略）
  apps/plugin/              ← DSH 端侧插件工具契约/适配（MVP-0 工作范围）
  apps/server/              ← Cheso mock 任务状态机（MVP-0 工作范围）
  apps/workbench/           ← 三栏式工作台壳（MVP-0 工作范围）
  packages/contracts/       ← 共享协议/类型
  docs/prds/                ← 需求文档
  docs/specs/               ← 技术方案
```

`djSwarm/` 是独立 Git 仓库，不提交进业务历史。每台机器都需要在业务仓库根目录单独 clone/更新它。

## 本机初始化

```bash
# 在业务仓库根目录执行
./djSwarm/dsh-swarm init
```

## 节点身份

```bash
# Mac-01：主设计/主开发
./djSwarm/dsh-swarm join --node-id mac-01 --role LEAD_DEV --slots 1

# Mac-02：辅助开发
./djSwarm/dsh-swarm join --node-id mac-02 --role SUPPORT_DEV --slots 2
```

PM Agent 在 Mac-01 的 `dsh web` 中使用项目生成的
`docs/templates/PM_AGENT_PROMPT.md` 创建，不是 `dsh-swarm` 任务。

## 当前范围

MVP-0 只验证：

- DSH 插件工具契约（8 个工具）；
- 任务状态机与 Question/Artifact 数据流（Mock，不接真实 Cheso）；
- 三栏式工作台壳；
- PM → LEAD_DEV → SUPPORT_DEV 的角色任务链路。

真实 OAuth、Cheso 后端、Redis/PostgreSQL、真实模型路由、PPT/视频/TTS/图像生成
在后续阶段再评估。
