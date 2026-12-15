# Spec Delta: Changelogs as Single Source of Truth & Lowercase `spec.md` — V1

Status: implemented

## Objective

Make `changelogs/<yyyymmdd>-<task-name>/` the single source of truth for all task artifacts (`spec.md`, `plan.md`, `todo.md`, `workflow.md`, and optional `audit.md`), eliminating root `SPEC*` files, the root `tasks/` directory, and post-completion file-moving/archiving steps. Standardize spec filenames to lowercase (`spec.md`, `spec-<module>.md`, `capability-map.md`, `docs/spec.md`) so every artifact uses consistent naming and every run directory becomes a self-contained, traceable dataset for future process evaluation.

## Current Behavior

- **Split active vs archive locations:** `skills/engineering-spec-driven-development/SKILL.md` creates root `SPEC.md`, `SPEC-<change>.md`, `docs/SPEC.md`, or `spec/SPEC-<module>.md` + `spec/capability-map.md`. `skills/engineering-planning-and-task-breakdown/SKILL.md` writes `tasks/plan.md` and `tasks/todo.md`. `agents/engineering-leader.md` reads from root/`tasks/` while writing its journal to `changelogs/<yyyymmdd>-<task-name>/workflow.md`.
- **Manual archiving and drift risk:** Completed root specs and `tasks/` files had to be copied into `changelogs/<run-id>/` and relinked after completion (as seen in `changelogs/20261215-optimize-workflow/` and `changelogs/20261215-retire-command-wrappers/`), while the repo still retains `tasks/plan.md` and `tasks/todo.md` at the root.
- **Mixed-case spec filenames:** Specs use uppercase `SPEC.md` / `SPEC-<change>.md` / `SPEC-<module>.md` alongside lowercase `plan.md`, `todo.md`, `workflow.md`, and `audit.md`.
- **Validator allowlist:** `scripts/validate-artifact-paths.js` currently allows `SPEC.md`, `docs/SPEC.md`, `tasks/plan.md`, `tasks/todo.md`, and `(?:spec/)?SPEC-*.md`, and rejects `changelogs/` paths inside active workflow docs/skills.

## New Behavior

### 1. Run-Scoped Single Source (`changelogs/<yyyymmdd>-<task-name>/`)

All workflow artifacts for a unit of work — whether invoked via `engineering-leader` or directly via `engineering-spec-driven-development` / `engineering-planning-and-task-breakdown` — live together under one flat, dated run directory inside `changelogs/`:

| Artifact | Canonical path | Purpose |
|----------|----------------|---------|
| Run directory | `changelogs/<yyyymmdd>-<task-name>/` | Single workspace and permanent record for one change (`YYYYMMDD` in project local timezone, lowercase kebab-case slug). |
| Specification | `changelogs/<yyyymmdd>-<task-name>/spec.md` | Full spec or delta spec for the run. |
| Capability map (Phase 0) | `changelogs/<yyyymmdd>-<task-name>/capability-map.md` | Module table and dependency order when a multi-capability request is decomposed. |
| Module spec (Phase 0) | `changelogs/<yyyymmdd>-<task-name>/spec-<module>.md` | Scoped specification for a single `<module>` ID from `capability-map.md`. |
| Plan | `changelogs/<yyyymmdd>-<task-name>/plan.md` | Implementation plan with `Source spec: changelogs/<yyyymmdd>-<task-name>/spec.md` (or project-designated spec path; omitted only if explicitly spec-free). |
| Task checklist | `changelogs/<yyyymmdd>-<task-name>/todo.md` | Ordered tasks with `Source plan: changelogs/<yyyymmdd>-<task-name>/plan.md` (omitted when the project designates an external issue tracker). |
| Run journal | `changelogs/<yyyymmdd>-<task-name>/workflow.md` | Append-only JSON event log managed by `scripts/workflow-journal.js` (used by `engineering-leader`). |
| Closeout / audit | `changelogs/<yyyymmdd>-<task-name>/audit.md` | Optional verification, host coverage, and release-readiness summary. |

**External tools and project overrides:**

- If a project explicitly designates an external specification system (e.g. OpenSpec) or `docs/spec.md`, honor that exact path in `Source spec:` while still keeping `plan.md` and `todo.md` (unless an external issue tracker replaces `todo.md`) inside `changelogs/<yyyymmdd>-<task-name>/`.
- Root `SPEC.md`, `SPEC-<change>.md`, `spec/`, and `tasks/` are retired as default output paths.

### 2. Lowercase Naming Convention

- Use lowercase `spec.md`, `spec-<module>.md`, `capability-map.md`, and `docs/spec.md` everywhere — matching `plan.md`, `todo.md`, `workflow.md`, and `audit.md`.
- `scripts/validate-artifact-paths.js` enforces lowercase canonical paths (`changelogs/<yyyymmdd>-<task-name>/spec.md`, `plan.md`, `todo.md`, `capability-map.md`, `spec-<module>.md`, and `docs/spec.md`) across active skills, `agents/engineering-leader.md`, `CLAUDE.md`, and setup/adoption docs, and flags legacy `SPEC.md`, `docs/SPEC.md`, `tasks/plan.md`, `tasks/todo.md`, and `spec/SPEC-*.md` references.

### 3. Flat `changelogs/` Lifecycle & Active-vs-Completed Discovery

- **No subdirectories and no moving:** Keep `changelogs/<yyyymmdd>-<task-name>/` flat (no `active/` or `archive/` folders). Artifacts stay in place from creation through completion so links never break and historical data remains intact for process evaluation.
- **Completed markers:** A run directory is considered completed when `workflow.md` ends at `Act/completed` or `Act/cancelled`, OR (for non-journal skill runs) `spec.md` declares `Status: implemented` and `todo.md` has zero unchecked `- [ ]` items.
- **Starting new work:** Always allocate a new `changelogs/<yyyymmdd>-<task-name>/` directory (failing/asking if that run ID already exists). Never silently reuse or overwrite a previous run.
- **Resuming or revising:** Require an explicit `<yyyymmdd>-<task-name>` run ID (or explicit user path selection) to resume, revise, or read an existing run's `spec.md`/`plan.md`/`todo.md`. Do not auto-pick an arbitrary directory from `changelogs/`.
- **Single active managed run per checkout:** `engineering-leader` checks `changelogs/*/workflow.md` (and open runs) before starting a new managed run; if an earlier managed run is incomplete (not `Act/completed` or `Act/cancelled`), surface it and require resolving it or using a separate worktree before starting another.

### 4. Repository Migration & Normalization

Within `michael-skills` itself:

1. Update `skills/engineering-spec-driven-development/SKILL.md`, `skills/engineering-planning-and-task-breakdown/SKILL.md`, `agents/engineering-leader.md`, and regenerate `.codex/agents/engineering-leader.toml`.
2. Update `scripts/validate-artifact-paths.js` and `scripts/validate-artifact-paths-test.js` (keeping regression coverage for drifted paths, legacy `SPEC.md`/`tasks/` rejection, valid `changelogs/<run-id>/` placeholders/patterns, and archive-only / completed-run isolation).
3. Update `CLAUDE.md`, `README.md` (if affected), `docs/getting-started.md`, `docs/adoption-guide.md`, `docs/codex-setup.md`, `docs/antigravity-setup.md`, and `references/engineering-orchestration-patterns.md` (plus `sync-shared-references.js`).
4. Update eval cases and fixtures (`evals/cases/engineering-spec-driven-development.json`, `evals/cases/engineering-planning-and-task-breakdown.json`, `evals/fixtures/managed-workflow/`, `evals/fixtures/incremental-implementation/`, `evals/workflow/README.md`, `scripts/validate-reference-links.js` comments/tests where referencing `tasks/todo.md`).
5. Normalize existing repo records and remove `tasks/`:
   - Rename `changelogs/20261214-codex-support/SPEC.md` -> `changelogs/20261214-codex-support/spec.md`.
   - Rename `changelogs/20261215-optimize-workflow/SPEC-optimize-workflow.md` -> `changelogs/20261215-optimize-workflow/spec.md` and update links in that run's `plan.md`, `todo.md`, `workflow.md`, and in `changelogs/20261215-retire-command-wrappers/plan.md`.
   - Remove root `tasks/plan.md` and `tasks/todo.md` (which are already archived under `changelogs/20261215-retire-command-wrappers/`).

## Commands

```bash
node scripts/validate-skills.js
node scripts/validate-versions.js
node scripts/validate-reference-links.js
node scripts/sync-shared-references.js --check
node scripts/sync-codex-agents.js --check
node scripts/validate-artifact-paths.js
node --test scripts/*-test.js scripts/lib/*-test.js
node scripts/run-evals.js --min-rank1 95
bash hooks/session-start-test.sh
bash hooks/sdd-cache-test.sh
bash hooks/simplify-ignore-test.sh
```

## Testing Strategy

- **Unit & structural tests (`node --test`):** Retarget `scripts/validate-artifact-paths-test.js` using red-green TDD so:
  - Active `changelogs/<yyyymmdd>-<task-name>/{spec.md,plan.md,todo.md,capability-map.md,spec-<module>.md}` and `docs/spec.md` pass across skills, `engineering-leader`, and docs.
  - Legacy `SPEC.md`, `docs/SPEC.md`, `SPEC-<change>.md`, `spec/SPEC-<module>.md`, `tasks/plan.md`, and `tasks/todo.md` fail in active workflow/doc files.
  - Completed-run isolation and provenance rules (`Source spec:`, `Source plan:`, `changelogs/` collision/explicit-resume checks) are tested in `validate-artifact-paths-test.js` and `workflow-journal-test.js`.
- **Tier 2 routing evals:** Confirm `node scripts/run-evals.js --min-rank1 95` continues to pass without trigger regressions after editing `engineering-spec-driven-development` and `engineering-planning-and-task-breakdown`.
- **Link & sync verification:** Confirm `validate-reference-links.js`, `sync-shared-references.js --check`, `sync-codex-agents.js --check`, and repo-wide local link/anchor verification exit 0 with no broken links to renamed specs or removed `tasks/`.

## Success Criteria

1. Zero active skills, personas, validators, eval cases, or setup docs instruct agents to write or read root `SPEC.md` or `tasks/{plan,todo}.md`; all point to `changelogs/<yyyymmdd>-<task-name>/{spec,plan,todo,workflow}.md` (with `docs/spec.md` and external trackers/spec tools supported when explicitly designated).
2. All spec artifact filenames in conventions and existing `changelogs/` records use lowercase (`spec.md`, `spec-<module>.md`, `capability-map.md`).
3. Root `tasks/` directory does not exist in the repository, and no dangling links remain after renaming historical specs in `changelogs/`.
4. `scripts/validate-artifact-paths.js` passes on the repo and its tests reject legacy `SPEC.md` / `tasks/` drift while accepting the lowercase `changelogs/<run-id>/` convention.
5. All deterministic repo gates (`validate-skills.js`, `validate-versions.js`, `validate-reference-links.js`, `sync-shared-references.js --check`, `sync-codex-agents.js --check`, `validate-artifact-paths.js`, `node --test`, `run-evals.js --min-rank1 95`, and all 3 hook tests) pass with 0 errors.

## Boundaries

- **Always:**
  - Keep `scripts/workflow-journal.js` slug/date validation (`<yyyymmdd>-<kebab-case-task-name>`) and symlink/containment safety checks intact.
  - Preserve human approval checkpoints in `engineering-spec-driven-development`, `engineering-planning-and-task-breakdown`, and `engineering-leader`.
  - Regenerate `.codex/agents/*.toml` via `node scripts/sync-codex-agents.js` and shared references via `node scripts/sync-shared-references.js` after editing sources.
- **Ask first:**
  - Any breaking change to `scripts/workflow-journal.js` CLI interface or JSON event schema (existing journals under `changelogs/*/workflow.md` must remain readable).
  - Adding any runtime dependency or changing `plugin.json` manifest versions.
- **Never:**
  - Introduce `changelogs/active/` or `changelogs/archive/` subdirectories or require moving completed runs.
  - Edit `.codex/agents/*.toml` or `skills/*/references/shared/` by hand.
  - Auto-select an old `changelogs/` directory without explicit user run ID or confirmation.

## Out of Scope (Deferred)

- Building an automated analytics/aggregation CLI over `changelogs/*/` metrics (this change establishes the uniform data layout for future evaluation).
- Modifying historical `workflow.md` JSON event text in `changelogs/20261215-retire-command-wrappers/workflow.md` beyond link updates if needed (keep `workflow-journal.js read` valid).
- Re-running live Codex/Claude Code host behavioral checks (`20261215-retire-command-wrappers` NO-GO host checks remain tracked separately until quota/CLI availability).

## Open Questions

None — all three design choices (unified `changelogs/<yyyymmdd>-<task-name>/` for both `engineering-leader` and direct skills, flat directory structure without `active/`/`archive/`, and full lowercase normalization including existing `changelogs/` and removal of `tasks/`) were confirmed prior to drafting.
