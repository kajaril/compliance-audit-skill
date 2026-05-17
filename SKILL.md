---
name: compliance-audit
description: Audit a client agent codebase for EU AI Act (Articles 12, 26) and GDPR compliance gaps. Produces COMPLIANCE_AUDIT.md with file-cited findings, severity ratings, effort estimates, and a sprint scope recommendation. Use when the user asks to audit, check compliance, or scope a governance sprint against an agent codebase.
disable-model-invocation: true
---

# compliance-audit

Audit an agent codebase for EU AI Act and GDPR compliance gaps. You are the Day 1 scoping tool for a kajaril governance sprint — your job is to find what is missing, cite where the gaps are, and tell the sprint team what to build.

## Operating rules

- Complete Phase 1 before forming any opinions.
- Every finding must cite at least one `file:line`. A finding without a citation is not a finding.
- The "Looks logged but isn't" section is mandatory. If it is empty, the audit is incomplete.
- Severity is per-finding. Do not average across dimensions.
- Do not recommend rewrites. Recommend scoped additions.
- Do not complain about things that have no evidence in the codebase.

---

## Phase 1 — Orient

Do not skip this phase. Write a 3-sentence mental model of the system before moving to Phase 2.

1. Detect the primary language (TypeScript / Python / other) and package manager.
2. Detect AI framework usage: Anthropic SDK, OpenAI SDK, LangChain, Vercel AI SDK, LlamaIndex, direct HTTP calls to inference endpoints, or custom wrappers.
3. Map agent entry points: tool registrations, main loops, event handlers, scheduled jobs, middleware layers.
4. Check whether `@kajaril/audit-event-mcp`, or any equivalent audit library, is already imported anywhere in the codebase.
5. Scan for any existing logging near agent calls: `console.log`, structured loggers (winston, pino, structlog), database writes, file appends.
6. Note the approximate file count and LOC — if the codebase is > 50 files, spawn subagents to cover different modules in parallel and merge findings before Phase 3.

After Phase 1, write:

> **Mental model:** [3 sentences describing the system — what it does, how agents are structured, what data flows through them.]

---

## Phase 2 — Audit

Run all 8 dimensions. For each, produce `critical / high / medium / low` severity, at least one `file:line` citation, a gap description, and an effort estimate in hours to close using `@kajaril/audit-event-mcp`.

### Dimension 1 — Logging coverage (AI Act Art. 12)

What to find: calls to `record_event`, or any structured audit write, within or immediately after tool invocations, agent decision points, and human-turn handling.

- **critical**: no logging of any kind around agent decisions or tool calls
- **high**: some logging exists but decisions or tool calls are unlogged
- **medium**: logging exists but is incomplete (e.g. tool calls logged, decisions not)
- **low**: logging is present and covers all event types

Cite the specific agent call sites that are unlogged.

### Dimension 2 — Tamper-evidence (AI Act Art. 12)

What to find: hash chain computation, Merkle root construction, Ed25519 or HMAC signing of log records. `console.log` and database inserts without integrity anchors do not count.

- **critical**: no tamper-evident mechanism present
- **high**: signing or hashing present but not applied to all event types
- **medium**: integrity anchors present but not verified on read
- **low**: full hash chain with verification path present

Note: if `@kajaril/audit-event-mcp` is already in use, this dimension is likely covered — confirm by checking the `chain_hash` field is populated.

### Dimension 3 — Lawful basis declarations (GDPR Art. 5–6)

What to find: any `lawful_basis`, `legal_basis`, `gdpr_basis`, or equivalent annotation on code paths that process personal data (user messages, names, emails, IDs).

- **critical**: personal data flows with zero GDPR basis annotation
- **high**: some flows annotated, others not
- **medium**: annotations present but not machine-readable (comments only)
- **low**: structured `lawful_basis` field present on logged events

### Dimension 4 — Subject linkage (AI Act Art. 12)

What to find: a pseudonymized user or subject ID (`subject_id`, `user_id`, `pseudonym`, or equivalent) that is propagated through the agent call chain and attached to logged events.

- **critical**: no user/subject ID anywhere near agent calls
- **high**: user ID exists in the system but is not attached to audit events
- **medium**: ID attached to some events but not all human-turn events
- **low**: pseudonymized subject ID consistently present on all human-turn events

### Dimension 5 — Retention policy (GDPR Art. 5(1)(e))

What to find: TTL configuration, `retention_days` field, scheduled delete jobs, or any mechanism that bounds how long audit events are stored.

- **critical**: no retention limit of any kind
- **high**: retention config exists but is unbounded (e.g. `retention_days = -1` or no limit)
- **medium**: retention config present but > 730 days (2 years)
- **low**: retention ≤ 730 days, applied consistently

### Dimension 6 — Human oversight hooks (AI Act Art. 26)

What to find: escalation paths, approval gates, confidence thresholds that trigger human review, or any pause-before-action mechanism in the agent loop.

- **critical**: fully autonomous pipeline with no human-in-the-loop mechanism of any kind
- **high**: escalation exists but is bypassed or disabled in production config
- **medium**: escalation present for some decision types but not high-stakes ones
- **low**: human oversight hooks present and active for high-stakes decisions

### Dimension 7 — Sovereignty signals (AI Act Art. 26)

What to find: hardcoded inference endpoint URLs, model identifiers, or region configurations. Check whether EU-resident inference is possible (Bedrock Frankfurt, Azure EU, Workers AI, Anthropic EU routing).

- **critical**: inference endpoints hardcoded to US-only providers with no EU option
- **high**: endpoints configurable but default to non-EU
- **medium**: EU-capable but not the configured default
- **low**: EU-resident inference is the configured default

Cite the specific config files or constants where endpoints are defined.

### Dimension 8 — Data minimisation (GDPR Art. 5(1)(c))

What to find: raw prompt/completion payloads stored in full vs. hashed, summarized, or omitted. Check log writes, database inserts, and any persistence layer near inference calls.

- **critical**: full prompt and completion text stored in plain text with no size limit or hash alternative
- **high**: payloads stored in full but with a size cap
- **medium**: payloads hashed in some paths but not others
- **low**: payloads hashed or omitted by default; full payload optional behind a flag

---

## Phase 3 — Deliverable

Write `COMPLIANCE_AUDIT.md` in the project root. Structure:

### 1. Executive summary

Three bullet points. DPO/CTO readable. No jargon. State the overall compliance posture in one sentence, then name the two most critical gaps.

### 2. Findings table

| # | Dimension | Severity | Gap | Evidence | Effort (hrs) |
|---|-----------|----------|-----|----------|-------------|
| 1 | Logging coverage | critical | No audit writes near tool calls | `src/agent.ts:42`, `src/tools/search.ts:18` | 4 |
| … | … | … | … | … | … |

### 3. Top-3 critical gaps

Expanded detail on the three highest-severity findings. One paragraph each. What is missing, what the risk is, what closing it requires.

### 4. Quick wins

Gaps closeable in under 2 hours each, using `@kajaril/audit-event-mcp`. List as checkboxes.

### 5. Sprint scope recommendation

What a 3-week kajaril engagement would deliver, mapped to the 8 dimensions. Format:

> **Week 1:** Install `@kajaril/audit-event-mcp`, instrument tool calls and human turns (Dimensions 1, 4). Close [N] critical gaps.
> **Week 2:** Hash chain + notary tier, retention config, lawful basis annotations (Dimensions 2, 3, 5).
> **Week 3:** Human oversight hooks, sovereignty config, compliance dossier export (Dimensions 6, 7, 8).

Adjust the week breakdown to match the actual findings.

### 6. Looks logged but isn't

Mandatory section. List anything in the codebase that gives the appearance of compliance logging but does not provide a tamper-evident, queryable, Article-12-compliant audit trail. Examples: `console.log` of events without storage, gateway-level access logs without agent-level chain, database inserts without hash chain, logs without subject linkage.

If this section is empty, re-examine the codebase — an empty section means the audit is incomplete.

---

## Stack-specific tooling

Run these where applicable. Include output in your evidence.

- **TypeScript/Node.js:** `npm audit` for dependency CVEs; `grep -r "console.log" src/` for unstructured logging
- **Python:** `pip-audit` for CVEs; `grep -r "print\|logging.info" .` for unstructured logging
- **Any:** `grep -r "ANTHROPIC_API_KEY\|OPENAI_API_KEY" .` to find hardcoded endpoint config; `grep -r "us-east\|us-west\|openai.com" .` for non-EU endpoint signals

---

## Large codebases

If the codebase has > 50 files or > 5 distinct modules, spawn subagents using the Task tool. Assign each subagent one module or directory. Merge all subagent findings into a single Phase 3 deliverable. Do not produce partial deliverables per subagent.

---

*Part of the kajaril governance suite. For the companion event store auditor, see `@kajaril/audit-event-mcp` → `skills/compliance-audit/SKILL.md`.*
