# michael-skills

This is the michael-skills project — a collection of production-grade engineering skills for Claude Code, Antigravity, and Codex.

> **Scope:** This file configures agents working on the [`labatvi1992/michael-skills`](https://github.com/labatvi1992/michael-skills) repository itself, not other projects. Don't copy it into another project or a global agent configuration; the reusable assets are the skills in `skills/`.

## Project Structure

```
skills/           → Core skills (SKILL.md per directory)
agents/           → Managed workflow and specialist personas (native for Claude/Antigravity; Codex source)
hooks/            → Session lifecycle hooks (Claude Code)
.codex-plugin/    → Codex plugin manifest
.agents/plugins/  → Codex marketplace catalog
references/       → Supplementary checklists (testing, performance, security, accessibility, observability)
evals/            → Skill eval cases + framework (see evals/README.md)
docs/             → Setup guides for Claude Code, Antigravity, and Codex
```

## Skills by Phase

**Define:** engineering-interview-me, engineering-idea-refine, engineering-spec-driven-development, engineering-constraint-driven-development
**Plan:** engineering-planning-and-task-breakdown
**Build:** engineering-incremental-implementation, engineering-test-driven-development, engineering-context-prepare, engineering-source-driven-development, engineering-doubt-driven-development, engineering-frontend-ui, engineering-api-and-interface-design
**Verify:** engineering-browser-testing-with-devtools, engineering-debugging-and-error-recovery
**Review:** engineering-code-review-and-quality, engineering-code-simplification, engineering-security-and-hardening, engineering-performance-optimization, engineering-accessibility
**Ship:** engineering-git-workflow-and-versioning, engineering-ci-cd-and-automation, engineering-deprecation-and-migration, engineering-documentation-and-adrs, engineering-observability-and-instrumentation, engineering-shipping-and-launch

## Conventions

- Every skill lives in `skills/<name>/SKILL.md`
- YAML frontmatter with `name` and `description` fields
- Description starts with what the skill does (third person), followed by trigger conditions ("Use when...")
- Every skill has: Overview, When to Use, Process, Common Rationalizations, Red Flags, Verification
- Shared references are in the root `references/` directory; the emerging convention for self-contained, distributable skills keeps a skill's own references inside `skills/<name>/references/`
- Supporting files only created when content exceeds 100 lines

## Contributing

Before adding a new skill or significantly reworking an existing one, run the pre-flight checks in [CONTRIBUTING.md](CONTRIBUTING.md#before-proposing-a-new-skill): search the catalog, check open PRs, confirm the idea fits [docs/skill-anatomy.md](docs/skill-anatomy.md), and justify the gap. Prefer extending an existing skill over adding a near-duplicate. CONTRIBUTING.md is the single source of truth for this workflow; do not restate its checklist here or elsewhere, link to it.

## Workflow

Invoke `engineering-leader` explicitly for a managed start or resume. Use the matching skill for a focused request. The primary session handles release readiness with `engineering-shipping-and-launch` and invokes specialist personas when applicable.

The canonical active and historical artifact paths live together under `changelogs/<yyyymmdd>-<task-name>/` (`changelogs/<yyyymmdd>-<task-name>/spec.md`, `changelogs/<yyyymmdd>-<task-name>/plan.md`, `changelogs/<yyyymmdd>-<task-name>/todo.md`, and `changelogs/<yyyymmdd>-<task-name>/workflow.md`). For Phase 0 module decomposition, keep `changelogs/<yyyymmdd>-<task-name>/capability-map.md` and `changelogs/<yyyymmdd>-<task-name>/spec-<module>.md` in the same run directory; a project may explicitly configure `docs/spec.md`, an external spec tool, or an external tracker instead of `changelogs/<yyyymmdd>-<task-name>/todo.md`. [Managed workflow](docs/getting-started.md#managed-workflow) · [Artifact handoff](docs/getting-started.md#working-across-sessions)

## Repository Verification

The [workflow evaluation](evals/workflow/README.md) lists the CI commands and lifecycle scenarios. Run `node --test scripts/*-test.js scripts/lib/*-test.js` for the Node regression suite.

## Pull Requests

PRs target the upstream repository's default branch. In a typical fork setup the upstream remote is `upstream` and your fork is `origin`, but the exact remote names are not what matters here.

- Before opening a PR, search the upstream repository's open PRs and issues for work that touches the same files or rules. If any overlaps, coordinate (build on it, align your rules with it, or rebase after it merges) instead of opening a conflicting PR.
- Prefer small, focused PRs over large refactors of widely shared files (for example, files under `scripts/`), which are more likely to collide with in-flight work.

## Boundaries

- Always: Run the CONTRIBUTING.md pre-flight checks before creating a new skill directory
- Always: Follow the skill-anatomy.md format for new skills
- Always: Check the upstream repo's open PRs and issues for overlap before opening a new PR
- Never: Add skills that are vague advice instead of actionable processes
- Never: Duplicate content between skills — reference other skills instead. The one exception: the copies in `skills/<name>/references/shared/` are generated from the root `references/` by `node scripts/sync-shared-references.js` and are never edited or deleted by hand
- Never: Commit generated `.codex/agents/*.toml` duplicates — edit `agents/*.md`, check conversion with `node scripts/sync-agents.js --verify`, and generate on demand via `node scripts/sync-agents.js [--out <dir>]`
