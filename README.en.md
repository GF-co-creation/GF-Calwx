# GF-Calwx

GF-Calwx is a desktop AI assistant built on [OpenClaw](https://github.com/openclaw/openclaw). It provides a graphical workspace for AI providers, models, skills, scheduled tasks, conversations, and messaging channels.

**Current version: 0.4.20**

The Chinese README is the primary documentation: [README.md](README.md).

## Highlights

- Electron desktop application with a React interface
- OpenClaw Gateway, provider, model, skill, workspace, and cron management
- Unified channel configuration and connection status
- Secure storage for API keys and other secrets
- Hi-Light channel integration through [hi-light-plugin](https://github.com/Gongcong/hi-light-plugin)

### Hi-Light status

The current Hi-Light integration receives inbound messages and can return the Agent's final reply through the same WebSocket message context. Independent proactive sends, scheduled announcements, and other general outbound-only flows are not currently supported.

## Downloads

Download release artifacts from [GF-Calwx Releases](https://github.com/GF-co-creation/GF-Calwx/releases).

- Windows x64 NSIS installer
- Linux AppImage and deb packages for x64/arm64, plus an x64 rpm package

GF-Calwx does not publish iOS packages or iOS build targets. Application updates are served from the `GF-co-creation/GF-Calwx` GitHub repository.

## Development

Requirements: Node.js 22.19+ and the pnpm version pinned in `package.json`.

```bash
git clone https://github.com/GF-co-creation/GF-Calwx.git
cd GF-Calwx
corepack enable
pnpm install
pnpm run uv:download
pnpm dev
```

Useful checks and packaging commands:

```bash
pnpm run typecheck
pnpm test
pnpm run package:win
pnpm run package:linux
```

Build output is written to `release/`. See the [Chinese documentation](README.md) for setup details, project structure, and communication regression checks.

## Related projects

- [GF-Calwx repository](https://github.com/GF-co-creation/GF-Calwx)
- [ClawX upstream](https://github.com/ValueCell-ai/ClawX)
- [OpenClaw](https://github.com/openclaw/openclaw)
- [Hi-Light plugin](https://github.com/Gongcong/hi-light-plugin)

## Security and license

Report vulnerabilities according to the [security policy](SECURITY.md). GF-Calwx is released under the [MIT License](LICENSE); third-party runtimes and plugins remain subject to their own licenses.
