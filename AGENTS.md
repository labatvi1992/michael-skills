# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Antigravity, and Codex) when working with code in this repository.

> **Scope:** This file configures agents working on the [`labatvi1992/michael-skills`](https://github.com/labatvi1992/michael-skills) repository itself. It is not meant to be copied into other projects or into a global agent configuration; the reusable assets are the skills in `skills/`, not this file.

## Repository Overview

A collection of production-grade engineering skills for **Claude Code**, **Antigravity**, and **OpenAI Codex**. Skills are packaged instructions and scripts that enforce disciplined senior engineering workflows.

## Skill Execution Rules

Claude Code, Antigravity, and Codex follow a **skill-driven execution model** grounded in this repository's `skills/` directory.

### Core Rules

- If a task matches a skill, you MUST read and follow it
- Skills are located in `skills/<skill-name>/SKILL.md`
- Never implement directly if a skill applies
- Always follow the skill instructions exactly (do not partially apply them)

### Intent → Skill Mapping

Automatically map user intent to skills:

- Feature / new functionality → `engineering-spec-driven-development`, then `engineering-incremental-implementation`, `engineering-test-driven-development`
- Planning / breakdown → `engineering-planning-and-task-breakdown`
- Bug / failure / unexpected behavior → `engineering-debugging-and-error-recovery`
- Code review → `engineering-code-review-and-quality`
- Refactoring / simplification → `engineering-code-simplification`
- API or interface design → `engineering-api-and-interface-design`
- UI work → `engineering-frontend-ui`
- Accessibility audit / a11y review → `engineering-accessibility`

### Lifecycle Mapping (Implicit Commands)

When short slash wrappers are not invoked explicitly (or in Antigravity/Codex sessions where wrapper commands are inactive or not used), follow this lifecycle internally:

- DEFINE → `engineering-spec-driven-development`
- PLAN → `engineering-planning-and-task-breakdown`
- BUILD → `engineering-incremental-implementation` + `engineering-test-driven-development`
- VERIFY → `engineering-debugging-and-error-recovery`
- REVIEW → `engineering-code-review-and-quality`
- SHIP → `engineering-shipping-and-launch`

### Execution Model

For every request:

1. Determine if any skill applies (even 1% chance)
2. Read and activate the matching `skills/<skill-name>/SKILL.md`
3. Follow the skill workflow strictly
4. Only proceed to implementation after required steps (spec, plan, etc.) are complete

### Anti-Rationalization

The following thoughts are incorrect and must be ignored:

- "This is too small for a skill"
- "I can just quickly implement this"
- "I’ll gather context first"

Correct behavior:

- Always check for and apply matching skills first

## Orchestration: Personas, Skills, and Commands

This repo has three composable layers. They have different jobs and should not be confused:

- **Skills** (`skills/<name>/SKILL.md`) — workflows with steps and exit criteria. The *how*. Mandatory hops when an intent matches.
- **Personas** (`agents/<role>.md`, synced to `.codex/agents/<role>.toml` for Codex) — roles with a perspective and an output format. The *who*.
- **Slash commands / entry points** (`.claude/commands/*.md` for Claude Code; `commands/*.toml` for Antigravity; direct `$engineering-*` skill invocations in Codex) — user-facing entry points. The *when*. The orchestration layer.

Composition rule: **the user (or a slash command) is the orchestrator. Personas do not invoke other personas.** A persona may invoke skills.

The only multi-persona orchestration pattern this repo endorses is **parallel fan-out with a merge step** — used by `/ship` to run `engineering-code-reviewer`, `engineering-security-auditor`, and `engineering-test-specialist` concurrently and synthesize their reports. Do not build a "router" persona that decides which other persona to call; that's the job of slash commands and intent mapping.

See [docs/agents.md](docs/agents.md) for the decision matrix and [references/engineering-orchestration-patterns.md](references/engineering-orchestration-patterns.md) for the full pattern catalog.

**Claude Code interop:** the personas in `agents/` work as Claude Code subagents (auto-discovered from this plugin's `agents/` directory) and as Agent Teams teammates (referenced by name when spawning). Two platform constraints align with our rules: subagents cannot spawn other subagents, and teams cannot nest. Plugin agents silently ignore the `hooks`, `mcpServers`, and `permissionMode` frontmatter fields.

**Codex interop:** `.codex/agents/*.toml` mirrors `agents/*.md` for OpenAI Codex custom subagents. Never edit `.codex/agents/*.toml` by hand — edit `agents/*.md` and regenerate with `node scripts/sync-codex-agents.js` (CI checks parity via `--check`).

## Creating a New Skill

> **Before you start:** run the pre-flight checks in [CONTRIBUTING.md](CONTRIBUTING.md#before-proposing-a-new-skill), search the catalog, check open PRs (`gh pr list --state open`), confirm the idea fits [docs/skill-anatomy.md](docs/skill-anatomy.md), and justify the gap in your PR description. Most new-skill ideas overlap an existing skill or an open PR; prefer extending an existing skill over adding a near-duplicate. CONTRIBUTING.md is the single source of truth for this workflow.

Skills in this repo are markdown-first: each lives at `skills/<kebab-case-name>/SKILL.md` with YAML frontmatter (`name`, `description`) and follows the section anatomy (Overview, When to Use, Process, Common Rationalizations, Red Flags, Verification). Add a `scripts/` directory only when the skill ships runnable helpers; most skills are markdown only, and there are no per-skill zip packages.

For the full format, naming conventions, frontmatter rules, supporting-file thresholds, and writing principles, see [docs/skill-anatomy.md](docs/skill-anatomy.md), the single source of truth for skill structure. Do not restate that guidance here, link to it.
