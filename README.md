# GF-Calwx

GF-Calwx 是一个基于 [OpenClaw](https://github.com/openclaw/openclaw) 的桌面 AI 助手。它把 AI Agent、模型、技能、定时任务和消息频道集中到一个 Electron 应用中，适合个人使用、自动化任务和本地开发调试。

当前版本：**0.4.20**

中文是本项目的主要文档语言。English summary: [README.en.md](README.en.md)。

## 主要功能

- 图形化配置 OpenClaw Gateway、AI Provider 和模型
- 多会话 AI 对话，支持 Markdown、代码和常用文件处理技能
- 技能管理、工作区管理和定时任务
- 消息频道统一配置和连接状态查看
- 通过系统安全存储保存 API 密钥等敏感信息
- Windows 和 Linux 桌面发行版，支持应用内检查更新

## Hi-Light 频道

GF-Calwx 集成了 [hi-light-plugin](https://github.com/Gongcong/hi-light-plugin) 频道配置入口。当前版本支持接收入站消息，并在同一 WebSocket 消息上下文中返回 Agent 回复：

- 可在“频道”页面配置 Hi-Light WebSocket 地址和访问令牌
- 插件收到的消息可以进入 OpenClaw 会话
- Agent 的最终回复可通过当前 WebSocket 连接发回 Hi-Light
- 独立主动发送、定时任务公告等通用出站场景暂不支持

插件的安装与打包由应用构建流程处理。使用前请阅读插件仓库中的配置说明和兼容性要求。

## 下载

正式安装包发布在 [GF-Calwx Releases](https://github.com/GF-co-creation/GF-Calwx/releases)。当前发布平台：

- **Windows**：x64 NSIS 安装包
- **Linux**：AppImage、deb（x64/arm64）和 rpm（x64）

本项目不发布 iOS 安装包，也不提供 iOS 构建目标。当前 GF-Calwx 的应用更新源是本仓库的 GitHub Releases，不是上游 ClawX 的发布源。

## 快速开始

### 使用安装包

从 Releases 下载对应平台的安装包，启动后按设置向导配置 AI Provider。首次对话至少需要配置一个可用的模型和 API 密钥。

### 从源码运行

环境要求：

- Node.js 22.19 或更高版本（推荐 LTS）
- pnpm（版本由 `package.json` 的 `packageManager` 字段指定）
- Windows 10+ 或常见 Linux 发行版

```bash
git clone https://github.com/GF-co-creation/GF-Calwx.git
cd GF-Calwx
corepack enable
pnpm install
pnpm run uv:download
pnpm dev
```

`pnpm dev` 会启动 Vite 和 Electron 开发环境。OpenClaw Gateway 会由应用按需管理；没有配置 AI Provider 时仍可以浏览和调试界面。

## 构建和测试

```bash
# 类型检查和单元测试
pnpm run typecheck
pnpm test

# 构建渲染进程
pnpm run build:vite

# 打包 Windows
pnpm run package:win

# 打包 Linux
pnpm run package:linux
```

构建产物输出到 `release/`。打包命令只面向 Windows 和 Linux；不要使用 macOS 或 iOS 目标进行发布。

通信链路、频道或 Gateway 相关代码发生变化时，建议额外运行：

```bash
pnpm run comms:replay
pnpm run comms:compare
```

## 项目结构

```text
electron/   Electron 主进程、Gateway 管理和 Host API
src/        React 渲染进程和页面
shared/     共享类型与多语言资源
resources/  图标、运行时资源和打包文件
scripts/    构建、插件和运行时打包脚本
tests/      Vitest 单元测试与 Playwright E2E 测试
```

## 相关项目

- [GF-Calwx](https://github.com/GF-co-creation/GF-Calwx)：本项目仓库、问题反馈和发布下载
- [ClawX](https://github.com/ValueCell-ai/ClawX)：项目所参考的上游桌面应用
- [OpenClaw](https://github.com/openclaw/openclaw)：AI Agent 运行时
- [hi-light-plugin](https://github.com/Gongcong/hi-light-plugin)：Hi-Light 频道插件

## 反馈与贡献

请在 [GitHub Issues](https://github.com/GF-co-creation/GF-Calwx/issues) 提交普通问题，并尽量附上系统版本、GF-Calwx 版本和复现步骤。安全漏洞请按 [安全策略](SECURITY.md) 私密报告，不要在公开 Issue 中披露敏感细节。

提交代码前请运行类型检查和相关测试，并同步更新受影响的文档。

## 许可证

GF-Calwx 使用 [MIT License](LICENSE) 发布。第三方运行时和插件仍受其各自许可证约束。
