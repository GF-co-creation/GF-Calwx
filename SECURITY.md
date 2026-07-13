# 安全策略

本策略适用于 GF-Calwx `0.4.20`。English summary is included below.

## 支持版本

GF-Calwx 当前仅为最新公开版本提供安全修复。发布新版本后，旧版本通常不再单独维护。

| 版本 | 安全更新 |
| --- | --- |
| 0.4.20 | 支持 |
| 低于 0.4.20 | 不支持 |

## 私密报告安全漏洞

请勿在公开 Issue、讨论区、日志或截图中披露可利用的漏洞、访问令牌、API 密钥或个人数据。

对于可能影响账号、凭据、更新机制、远程代码执行、文件访问或消息隐私的问题，请使用 GitHub 的私密漏洞报告入口：

[提交 Private Security Advisory](https://github.com/GF-co-creation/GF-Calwx/security/advisories/new)

报告中请尽量包含：

- 受影响的 GF-Calwx 版本、操作系统和架构
- 漏洞影响、攻击前提和可能的利用范围
- 可重复的最小步骤或概念验证
- 已脱敏的日志、截图或相关代码位置
- 建议的缓解方式（如有）

维护者会在 Security Advisory 中确认问题、沟通修复状态，并在适合公开时协调披露。修复发布前，请不要公开漏洞细节或可直接利用的代码。

## 公开 Issue 的适用范围

以下内容可以通过 [GitHub Issues](https://github.com/GF-co-creation/GF-Calwx/issues) 公开提交：

- 不包含敏感信息的普通缺陷和崩溃
- 无法形成实际利用的安全加固建议
- 已确认不涉及隐私、凭据或代码执行的误报
- 文档、构建和兼容性问题

如果不确定问题是否敏感，请优先使用 Private Security Advisory。

## English summary

GF-Calwx `0.4.20` is the currently supported security release. Report exploitable or sensitive vulnerabilities through [GitHub Private Security Advisories](https://github.com/GF-co-creation/GF-Calwx/security/advisories/new), not a public issue. Use [GitHub Issues](https://github.com/GF-co-creation/GF-Calwx/issues) only for non-sensitive bugs, hardening suggestions, documentation, and compatibility problems. Remove credentials and personal data from every report.
