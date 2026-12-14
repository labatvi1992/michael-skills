# Agent Personas

Specialist personas that play a single role with a single perspective. Each persona is a Markdown file consumed as a system prompt by your harness (Claude Code or Antigravity), and synced to `.codex/agents/*.toml` for OpenAI Codex.

| Persona | Role | Best for |
|---------|------|----------|
| [engineering-code-reviewer](../agents/engineering-code-reviewer.md) | Senior Staff Engineer | Five-axis review before merge |
| [engineering-security-auditor](../agents/engineering-security-auditor.md) | Security Engineer | Vulnerability detection, OWASP-style audit |
| [engineering-test-specialist](../agents/engineering-test-specialist.md) | QA Engineer | Test strategy, coverage analysis, Prove-It pattern |
| [engineering-web-performance-auditor](../agents/engineering-web-performance-auditor.md) | Web Performance Engineer | Core Web Vitals audit, loading/rendering/network analysis |
| [engineering-accessibility-auditor](../agents/engineering-accessibility-auditor.md) | Accessibility Engineer | WCAG 2.2 AA conformance audit, keyboard and screen reader review, contrast |

## How personas relate to skills and commands

Three layers, each with a distinct job:

| Layer | What it is | Example | Composition role |
|-------|-----------|---------|------------------|
| **Skill** | A workflow with steps and exit criteria | `engineering-code-review-and-quality` | The *how* — invoked from inside a persona or command |
| **Persona** | A role with a perspective and an output format | `engineering-code-reviewer` | The *who* — adopts a viewpoint, produces a report |
| **Command** | A user-facing entry point | `/review`, `/ship` | The *when* — composes personas and skills |

The user (or a slash command) is the orchestrator. **Personas do not call other personas.** Skills are mandatory hops inside a persona's workflow.

## When to use each

### Direct persona invocation
Pick this when you want one perspective on the current change and the user is in the loop.

- "Review this PR" → invoke `engineering-code-reviewer` directly
- "Are there security issues in `auth.ts`?" → invoke `engineering-security-auditor` directly
- "What tests are missing for the checkout flow?" → invoke `engineering-test-specialist` directly
- "Audit Core Web Vitals on the product page" → invoke `engineering-web-performance-auditor` directly
- "Is this page usable with a screen reader?" → invoke `engineering-accessibility-auditor` directly

### Slash command (single persona behind it)
Pick this when there's a repeatable workflow you'd otherwise re-explain every time.

- `/webperf` → wraps `engineering-web-performance-auditor` for performance-focused audits on web apps
- `/a11y` → wraps `engineering-accessibility-auditor` for WCAG 2.2 AA audits

`/review` and `/test` are not persona wrappers. They run the `engineering-code-review-and-quality` and `engineering-test-driven-development` skills in the main session, where the conversation's context is. To get `engineering-code-reviewer` or `engineering-test-specialist` in a fresh context, invoke the persona directly or run `/ship`.

### Slash command (orchestrator — fan-out)
Pick this only when **independent** investigations can run in parallel and produce reports that a single agent then merges.

- `/ship` → fans out to `engineering-code-reviewer` + `engineering-security-auditor` + `engineering-test-specialist` in parallel, then synthesizes their reports into a go/no-go decision

This is the only orchestration pattern this repo endorses. See [references/engineering-orchestration-patterns.md](../references/engineering-orchestration-patterns.md) for the full pattern catalog and anti-patterns.

## Decision matrix

```
Is the work a single perspective on a single artifact?
├── Yes → Direct persona invocation
└── No  → Are the sub-tasks independent (no shared mutable state, no ordering)?
         ├── Yes → Slash command with parallel fan-out (e.g. /ship)
         └── No  → Sequential slash commands run by the user (/spec → /plan → /build → /test → /review)
```

## Worked example: valid orchestration

`/ship` is the canonical fan-out orchestrator in this repo:

```
/ship
  ├── (parallel) engineering-code-reviewer    → review report
  ├── (parallel) engineering-security-auditor → audit report
  └── (parallel) engineering-test-specialist  → coverage report
                  ↓
        merge phase (main agent)
                  ↓
        go/no-go decision + rollback plan
```

Why this works:
- Each sub-agent operates on the same diff but produces a **different perspective**
- They have no dependencies on each other → genuine parallelism, real wall-clock savings
- Each runs in a fresh context window → main session stays uncluttered
- The merge step is small and benefits from full context, so it stays in the main agent

## Worked example: invalid orchestration (do not build this)

A `meta-orchestrator` persona whose job is "decide which other persona to call":

```
/work-on-pr → meta-orchestrator
                  ↓ (decides "this needs a review")
              engineering-code-reviewer
                  ↓ (returns)
              meta-orchestrator (paraphrases result)
                  ↓
              user
```

Why this fails:
- Pure routing layer with no domain value
- Adds two paraphrasing hops → information loss + 2× token cost
- The user already knows they want a review; let them call `/review` directly
- Replicates work that slash commands and `AGENTS.md` intent-mapping already do

## Rules for personas

1. A persona is a single role with a single output format. If you find yourself adding a second role, create a second persona.
2. **Personas do not invoke other personas.** Composition is the job of slash commands or the user. On Claude Code this is also a hard platform constraint — *"subagents cannot spawn other subagents"* — so the rule is enforced for you.
3. A persona may invoke skills (the *how*).
4. Every persona file ends with a "Composition" block stating where it fits.

## Claude Code interop

The personas in this repo are designed to work as Claude Code subagents and as Agent Teams teammates without modification:

- **As subagents:** auto-discovered when this plugin is enabled (no path config needed). Use the Agent tool with `subagent_type: engineering-code-reviewer` (or `engineering-security-auditor`, `engineering-test-specialist`). `/ship` is the canonical example.
- **As Agent Teams teammates** (experimental, requires `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`): reference the same persona name when spawning a teammate. The persona's body is **appended to** the teammate's system prompt as additional instructions (not a replacement), so your persona text sits on top of the team-coordination instructions the lead installs (SendMessage, task-list tools, etc.).

Subagents only report results back to the main agent. Agent Teams let teammates message each other directly. Use subagents when reports are enough; use Agent Teams when sub-agents need to challenge each other's findings (e.g. competing-hypothesis debugging). See [references/engineering-orchestration-patterns.md](../references/engineering-orchestration-patterns.md) for the full mapping.

Plugin agents do not support `hooks`, `mcpServers`, or `permissionMode` frontmatter — those fields are silently ignored. Avoid relying on them when authoring new personas here.

## Codex interop

For OpenAI Codex, `node scripts/sync-codex-agents.js` generates one `.codex/agents/<persona>.toml` profile from each `agents/<persona>.md` file:

- **Single source of truth:** Never edit `.codex/agents/*.toml` by hand — edit `agents/*.md` and regenerate with `node scripts/sync-codex-agents.js` (CI checks parity with `--check`).
- **Sandbox inheritance:** The generated `.toml` profiles omit `sandbox_mode` intentionally so subagents inherit the parent Codex session's sandbox and approval policy across all Codex CLI versions.
- **Global reuse:** Codex automatically discovers `.codex/agents/*.toml` inside a repo checkout; to make the personas available across external repositories, copy `.codex/agents/*.toml` into `~/.codex/agents/`. See [docs/codex-setup.md](codex-setup.md).

## Adding a new persona

1. Create `agents/<role>.md` with the same frontmatter format used by existing personas.
2. Define the role, scope, output format, and rules.
3. Add a **Composition** block at the bottom (Invoke directly when / Invoke via / Do not invoke from another persona).
4. Add the persona to the table at the top of this file.
5. If the persona enables a new orchestration pattern, document it in `references/engineering-orchestration-patterns.md` rather than inventing the pattern in the persona file itself.
