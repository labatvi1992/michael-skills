# Agent Personas

Specialist personas that play a single role with a single perspective. Each persona lives in `agents/*.md`, is consumed directly as a Markdown subagent by Claude Code and Antigravity plugins, and can be exported on demand to `.toml` profiles for OpenAI Codex via `scripts/sync-agents.js`.

| Persona | Role | Best for |
|---------|------|----------|
| [engineering-leader](../agents/engineering-leader.md) | Workflow lead | Run or resume one change through PDCA with an approval and verification journal |
| [engineering-code-reviewer](../agents/engineering-code-reviewer.md) | Senior Staff Engineer | Five-axis review before merge |
| [engineering-security-auditor](../agents/engineering-security-auditor.md) | Security Engineer | Vulnerability detection, OWASP-style audit |
| [engineering-test-specialist](../agents/engineering-test-specialist.md) | QA Engineer | Test strategy, coverage analysis, Prove-It pattern |
| [engineering-web-performance-auditor](../agents/engineering-web-performance-auditor.md) | Web Performance Engineer | Core Web Vitals audit, loading/rendering/network analysis |
| [engineering-accessibility-auditor](../agents/engineering-accessibility-auditor.md) | Accessibility Engineer | WCAG 2.2 AA conformance audit, keyboard and screen reader review, contrast |

## How personas apply skills

A skill defines the workflow and its exit criteria. A persona adds a role and an output format, then applies the relevant skills. The user or primary session invokes each persona and owns any coordination between them.

## When to use each

### Direct persona invocation
Pick this when you want one perspective on the current change and the user is in the loop.

- "Review this PR" → invoke `engineering-code-reviewer` directly
- "Are there security issues in `auth.ts`?" → invoke `engineering-security-auditor` directly
- "What tests are missing for the checkout flow?" → invoke `engineering-test-specialist` directly
- "Audit Core Web Vitals on the product page" → invoke `engineering-web-performance-auditor` directly
- "Is this page usable with a screen reader?" → invoke `engineering-accessibility-auditor` directly

### Release readiness

Ask the primary session to apply `engineering-shipping-and-launch`. When specialist dispatch is available, it can request independent code, security, and test reviews in parallel against the same revision and synthesize the verdict and rollback evidence. Use direct skills for ordinary test-driven work or review.

### Managed workflow

Invoke `engineering-leader` for an explicit start or resume. The persona advances the existing skills across Plan, Do, Check, and Act and keeps the checkpoint journal. If invoked as a subagent, it returns a pending decision to the primary session. The primary session handles human approvals and release review dispatch. [Start and resume a managed workflow](getting-started.md#managed-workflow)

## Decision matrix

```
Is the work a single perspective on a single artifact?
├── Yes → Direct persona invocation
└── No  → Are the sub-tasks independent (no shared mutable state, no ordering)?
         ├── Yes → Primary-session release review with parallel fan-out
         └── No  → Invoke engineering-leader or apply the lifecycle skills in sequence
```

## Worked example: valid orchestration

The primary session coordinates the release review.

```
Release readiness (primary session)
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
PR review request → meta-orchestrator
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
- The user can request a reviewer directly
- Duplicates the primary session's intent mapping

## Rules for personas

1. A persona is a single role with a single output format. If you find yourself adding a second role, create a second persona.
2. **Personas do not invoke other personas.** The user or primary session owns composition. On Claude Code this is also a hard platform constraint — *"subagents cannot spawn other subagents"* — so the rule is enforced for you.
3. A persona may invoke skills (the *how*).
4. Every persona file ends with a "Composition" block stating where it fits.

## Claude Code interop

The personas in this repo are designed to work as Claude Code subagents and as Agent Teams teammates without modification:

- **As subagents:** auto-discovered when this plugin is enabled (no path config needed). Use the Agent tool with `subagent_type: engineering-code-reviewer` (or `engineering-security-auditor`, `engineering-test-specialist`). The release review is a typical use of this pattern.
- **As Agent Teams teammates** (experimental, requires `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`): reference the same persona name when spawning a teammate. The persona's body is **appended to** the teammate's system prompt as additional instructions (not a replacement), so your persona text sits on top of the team-coordination instructions the lead installs (SendMessage, task-list tools, etc.).

Subagents only report results back to the main agent. Agent Teams let teammates message each other directly. Use subagents when reports are enough; use Agent Teams when sub-agents need to challenge each other's findings (e.g. competing-hypothesis debugging). See [references/engineering-orchestration-patterns.md](../references/engineering-orchestration-patterns.md) for the full mapping.

Plugin agents do not support `hooks`, `mcpServers`, or `permissionMode` frontmatter — those fields are silently ignored. Avoid relying on them when authoring new personas here.

## Codex interop

For OpenAI Codex, `agents/*.md` remains the sole tracked source of truth (no duplicate `.codex/agents/*.toml` files are committed to Git):

- **On-demand generation:** Run `node scripts/sync-agents.js` to populate gitignored `.codex/agents/<persona>.toml` files for local checkout usage, and `node scripts/sync-agents.js --verify` to validate persona sources and TOML conversion in memory (checked in CI).
- **Sandbox inheritance:** The generated `.toml` profiles omit `sandbox_mode` intentionally so subagents inherit the parent Codex session's sandbox and approval policy across all Codex CLI versions.
- **Global or external repo reuse:** Install TOML profiles directly into `~/.codex/agents/` or another repo's `.codex/agents/` without overwriting your existing custom agents using `node scripts/sync-agents.js --out ~/.codex/agents`. See [docs/codex-setup.md](codex-setup.md).

## Adding a new persona

1. Create `agents/<role>.md` with the same frontmatter format used by existing personas.
2. Define the role, scope, output format, and rules.
3. Add a **Composition** block at the bottom (Invoke directly when / Invoke via / Do not invoke from another persona).
4. Add the persona to the table at the top of this file.
5. If the persona enables a new orchestration pattern, document it in `references/engineering-orchestration-patterns.md` rather than inventing the pattern in the persona file itself.
