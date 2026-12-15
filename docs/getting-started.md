# Getting Started with michael-skills

michael-skills works with **Claude Code**, **Antigravity**, and **OpenAI Codex**. This guide covers the shared concepts and manual loading patterns. For tool-specific plugin setup, see the [README Quick Start](../README.md#quick-start), [antigravity-setup.md](antigravity-setup.md), and [codex-setup.md](codex-setup.md). For greenfield vs. established-codebase rollout examples, see the [Adoption Guide](adoption-guide.md).

## How Skills Work

Each skill is a Markdown file (`SKILL.md`) that describes a specific engineering workflow. When loaded into an agent's context, the agent follows the workflow — including verification steps, anti-patterns to avoid, and exit criteria.

**Skills are not reference docs.** They're step-by-step processes the agent follows.

## Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/labatvi1992/michael-skills.git
```

### 2. Choose a skill

Browse the `skills/` directory. Each subdirectory contains a `SKILL.md` with:
- **When to use** — triggers that indicate this skill applies
- **Process** — step-by-step workflow
- **Verification** — how to confirm the work is done
- **Common rationalizations** — excuses the agent might use to skip steps
- **Red flags** — signs the skill is being violated

### 3. Load the skill into your agent

Copy the relevant `SKILL.md` content into your agent's system prompt, rules file, or conversation. The most common approaches:

**System prompt:** Paste the skill content at the start of the session.

**Rules file:** Add skill content to your project's rules file (`CLAUDE.md` for Claude Code, `AGENTS.md` for Antigravity and Codex).

**Conversation:** Reference the skill when giving instructions: "Follow the engineering-test-driven-development process for this change."

### 4. Use the meta-skill for explicit routing only when needed

If you are pasting skills manually into a rules file without native discovery, start with the `engineering-skill-discovery` skill loaded. It contains a flowchart that maps task types to the appropriate skill.

Because Claude Code, Antigravity, and Codex already discover and activate installed plugin skills from their descriptions, do not also paste `engineering-skill-discovery` into an always-on `CLAUDE.md` or `AGENTS.md` file when installed as a plugin. That creates two routers for the same task. Let the platform activate installed skills on demand instead.

### Existing projects need no migration

Install the pack from the existing project's root using the normal setup path
for your agent, then keep working in that project. Skills activate for matching
tasks; they do not require a new repository layout or a one-time conversion of
existing code.

Do not copy this repository's root `AGENTS.md` or `CLAUDE.md` into the project.
Those files configure contributors to michael-skills itself. Add only the skills
and any project-specific instructions your agent normally reads. For a gradual
rollout in an established codebase, follow the [Adoption Guide](adoption-guide.md).

## Recommended Setup

Rolling out to a real project? The **[Adoption Guide](adoption-guide.md)** covers two end-to-end paths: the full lifecycle from day one for a greenfield project, and an incremental, verification-first rollout for an established codebase. The setup below is the quick version.

### Minimal (Start here)

Load three essential skills into your rules file:

1. **engineering-spec-driven-development** — For defining what to build
2. **engineering-test-driven-development** — For proving it works
3. **engineering-code-review-and-quality** — For verifying quality before merge

These three cover the most critical quality gaps in AI-assisted development.

### Full Lifecycle

For comprehensive coverage, load skills by phase:

```
Starting a project:  engineering-spec-driven-development → engineering-planning-and-task-breakdown
During development:  engineering-incremental-implementation + engineering-test-driven-development
Before merge:        engineering-code-review-and-quality + engineering-security-and-hardening
Before deploy:       engineering-shipping-and-launch
```

### Context-Aware Loading

Don't load all skills at once — it wastes context. Load skills relevant to the current task:

- Working on UI? Load `engineering-frontend-ui`
- Debugging? Load `engineering-debugging-and-error-recovery`
- Setting up CI? Load `engineering-ci-cd-and-automation`

## Skill Anatomy

Every skill follows the same structure:

```
YAML frontmatter (name, description)
├── Overview — What this skill does
├── When to Use — Triggers and conditions
├── Core Process — Step-by-step workflow
├── Examples — Code samples and patterns
├── Common Rationalizations — Excuses and rebuttals
├── Red Flags — Signs the skill is being violated
└── Verification — Exit criteria checklist
```

See [skill-anatomy.md](skill-anatomy.md) for the full specification.

## Using Agents

The `agents/` directory contains pre-configured agent personas:

| Agent | Purpose |
|-------|---------|
| `engineering-leader.md` | Managed Plan, Do, Check, and Act with a resumable journal |
| `engineering-code-reviewer.md` | Five-axis code review |
| `engineering-test-specialist.md` | Test strategy and writing |
| `engineering-security-auditor.md` | Vulnerability detection |
| `engineering-web-performance-auditor.md` | Core Web Vitals & performance audit |
| `engineering-accessibility-auditor.md` | WCAG 2.2 AA conformance audit |

Load an agent definition when you need specialized review. For example, ask your coding agent to "review this change using the engineering-code-reviewer agent persona" and provide the agent definition.

## Managed Workflow

Use `engineering-leader` to start or resume one change. It requires a Git checkout with an initial commit, Node.js 24, and access to `scripts/workflow-journal.js` from the installed or cloned pack. When the helper is outside the checkout, give the primary session its absolute path. Keep one active managed run per checkout.

In Claude Code, ask the primary session to invoke the plugin's `engineering-leader`. In Antigravity and Codex, use the persona setup for that host. If the host cannot invoke the persona, ask the primary session to read `agents/engineering-leader.md` from the pack and apply it directly. [Antigravity setup](antigravity-setup.md#managed-workflow) · [Codex setup](codex-setup.md#managed-workflow)

Start with "Use `engineering-leader` to start `trim-label` and define the acceptance criteria." It records the run ID and all run artifacts under `changelogs/<yyyymmdd>-<task-name>/` (`changelogs/<yyyymmdd>-<task-name>/spec.md`, `changelogs/<yyyymmdd>-<task-name>/plan.md`, `changelogs/<yyyymmdd>-<task-name>/todo.md`, and `changelogs/<yyyymmdd>-<task-name>/workflow.md`). Approve the identified spec and plan when ready. To start a new session, say "Resume `20261215-trim-label` with `engineering-leader`." Use the original run date and slug. If the journal or an approved artifact has changed, review the reported conflict before continuing.

The run records tests, review evidence, and an improvement to evaluate on the next cycle. If you ask for release readiness, the primary session applies `engineering-shipping-and-launch` and passes its decision back to the managed run. [Workflow scorecard](../evals/workflow/README.md)

## Migrate from Slash-Command Wrappers

Use the managed persona for a change you want to carry across phases. For focused work, request the named skill or specialist in the primary session.

| Former wrapper | Replacement |
|----------------|-------------|
| `/spec` | Start a managed run, or use `engineering-spec-driven-development` for the specification alone. |
| `/plan`, Antigravity wrapper `/planning` | Continue the run into Plan, or use `engineering-planning-and-task-breakdown` directly. |
| `/build`, `/build auto` | Ask `engineering-leader` for the next verified task or the full approved spec-driven plan. |
| `/test` | Use `engineering-test-driven-development`. |
| `/constraints` | Use `engineering-constraint-driven-development`. |
| `/review` | Use `engineering-code-review-and-quality`. For a separate perspective, request `engineering-code-reviewer`. |
| `/code-simplify` | Use `engineering-code-simplification`. |
| `/ship` | Request a release-readiness decision in the primary session with `engineering-shipping-and-launch`. |
| `/webperf` | Request `engineering-web-performance-auditor` and provide relevant pages and measurement artifacts. |
| `/a11y` | Request `engineering-accessibility-auditor` and apply `engineering-accessibility` for remediation. |

After updating the pack, start a fresh session and confirm that the expected skill or persona is discoverable. For a managed run already in progress, provide the original run ID in the new session.

## Using References

The `references/` directory contains supplementary checklists:

| Reference | Use With |
|-----------|----------|
| `engineering-testing-patterns.md` | engineering-test-driven-development |
| `engineering-performance-checklist.md` | engineering-performance-optimization |
| `engineering-security-checklist.md` | engineering-security-and-hardening |
| `engineering-accessibility-checklist.md` | engineering-frontend-ui |
| `engineering-definition-of-done.md` | all skills / every change |
| `engineering-observability-checklist.md` | engineering-observability-and-instrumentation |
| `engineering-orchestration-patterns.md` | engineering-doubt-driven-development |

Load a reference when you need detailed patterns beyond what the skill covers.

## Spec and task artifacts

The spec and planning skills create all working artifacts for a task inside a single flat run directory (`changelogs/<yyyymmdd>-<task-name>/spec.md`, `changelogs/<yyyymmdd>-<task-name>/plan.md`, `changelogs/<yyyymmdd>-<task-name>/todo.md`). Keep `changelogs/` flat as the single source of truth from start to finish:

- Keep each run directory in version control during development so the human and the agent share one source of truth.
- Update the run's files when scope or decisions change.
- Leave completed run directories in place under `changelogs/` (`Act/completed`, or `Status: implemented` with zero unchecked tasks) as permanent history and process-evaluation records without moving files.

### Working across sessions

The same run artifacts are the handoff between sessions. For a small task, run the whole lifecycle in one session. For anything non-trivial, a fresh session per phase (spec → plan → build → review) keeps context focused — what carries the work forward is the approved files in `changelogs/<yyyymmdd>-<task-name>/`, not the conversation:

- the spec — `changelogs/<yyyymmdd>-<task-name>/spec.md` (or your project's configured `docs/spec.md` or external spec tool)
- `changelogs/<yyyymmdd>-<task-name>/plan.md` and `changelogs/<yyyymmdd>-<task-name>/todo.md` — or the external tracker the plan identifies, if you use one

**Before switching**, make sure those files reflect the decisions that still apply, the scope you approved, the questions still open, the next task, and the current verification state (which tests ran, against what).

**In the new session**, read the actual files and look at `git status` before doing anything. Don't assume approvals you can't see in the artifacts. Treat a recorded "tests pass" as a claim about a specific baseline: re-run the checks it covers if the code has moved since, if it doesn't say what was run against what, or if you're about to touch the area it covered. If the baseline still holds, take it and get on with the next task — the point is a check proportional to what changed, not a full suite at every handoff.

#### Task-boundary restarts and Ralph loops

`engineering-leader` can run the whole approved spec-driven plan in one session. It does not require or perform a fresh process per task. Its per-task status updates, verification results, and commits make each completed task a restartable boundary, so a capable external harness may exit and resume there without depending on chat history.

A shell-level "Ralph loop" is harness behavior, not a separate skill workflow. If you use one, restart only after the current task has reached a recorded boundary; on re-entry, read the durable artifacts and repository state before selecting the next pending task. A process exit is not evidence that a task passed, and a restart must not bypass an approval gate. See the `engineering-context-prepare` skill's **Restartable Session Boundaries** section for the handoff checklist.

Use a plain request in Claude Code, Antigravity, or Codex when you need only a planning or handoff step.

> Read `changelogs/20261215-trim-label/spec.md`, then break it into small verifiable tasks with acceptance criteria and dependency order. Save them to `changelogs/20261215-trim-label/plan.md` and `changelogs/20261215-trim-label/todo.md`. No product code yet — show me the plan first.

> Read `changelogs/20261215-trim-label/spec.md`, `changelogs/20261215-trim-label/plan.md`, and `changelogs/20261215-trim-label/todo.md`, then check where things actually stand — `git status`, plus re-running whatever checks the recorded verification state no longer covers. Tell me the next unchecked task and anything still open, then stop: I'll confirm the scope before you start it. If the plan looks incomplete, say what's missing rather than rewriting it.

## Tips

1. **Start with engineering-spec-driven-development** for any non-trivial work
2. **Always load engineering-test-driven-development** when writing code
3. **Don't skip verification steps** — they're the whole point
4. **Load skills selectively** — more context isn't always better
5. **Use the agents for review** — different perspectives catch different issues
