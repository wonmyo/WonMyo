# 0004. Delegate AI features to external tools instead of a built-in LLM

- **Status**: Proposed
- **Date**: 2026-12-13

## Context

Users want AI help with their training: weekly reviews, routine suggestions,
plateau analysis. Building AI into the app would require either API keys
(cost, key handling, a backend) or on-device models (size, quality).
It would also send workout and body data to a provider chosen by us, which
conflicts with the local-first and "your data, your control" principles.

Most users already have an AI app they trust (ChatGPT, Claude, Gemini, etc.).

## Decision

WonMyo does **not** embed an LLM or call any AI API. Instead it offers two
integration paths:

1. **"Ask AI" export (MVP)**: the app computes a compact summary
   (volume per muscle, e1RM trends, PRs, stalled exercises) for a chosen
   time range, combines it with a prompt template, and hands it off via the
   clipboard or the share sheet. The user chooses which AI receives it.
2. **Self-hosted MCP server (optional)**: users who run the WonMyo server can
   connect MCP-capable assistants directly to their own data. Write tools are
   off by default.

Supporting rules:

- The summary is **precomputed by `packages/core`**, so the AI receives facts,
  not raw logs it might miscalculate.
- Sensitive items (body weight, measurements, photos) are excluded unless the
  user enables them. A notice is shown on first use.
- AI responses come back only through structured, validated imports
  (Phase 2: routine JSON validated with Zod).

## Alternatives considered

| Option | Pros | Cons |
|---|---|---|
| **External AI via export / MCP** | No cost, no keys, user picks the provider, no data leaves without user action | Less seamless than an in-app chat |
| Built-in API calls (user-supplied key) | Seamless | Key storage, provider-specific code, data sent automatically |
| Hosted WonMyo backend with AI | Seamless | Running costs, privacy burden, contradicts local-first |
| On-device model | Private | Large download, low quality on many phones |

## Consequences

- **Positive**: zero infrastructure cost; privacy story stays simple; works
  with any current or future AI app.
- **Negative**: one extra step (paste) for users; prompt quality depends on
  our templates.
- **Follow-ups**: `design/ai-export.md` (summary format, templates, privacy
  toggles); prompt templates are community-contributable files.
