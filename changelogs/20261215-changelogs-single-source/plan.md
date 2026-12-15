# Implementation Plan: Changelogs as Single Source of Truth & Lowercase `spec.md`

Source spec: changelogs/20261215-changelogs-single-source/spec.md

## Overview

Move all workflow specification, planning, task tracking, and run-journal artifacts into a single flat `changelogs/<yyyymmdd>-<task-name>/` directory per change, standardize spec filenames to lowercase (`spec.md`, `spec-<module>.md`, `capability-map.md`, `docs/spec.md`), retire root `SPEC*` and `tasks/` paths, and normalize existing `michael-skills` changelog records to match.

## Architecture Decisions

- **Unified run directory for all entry points:** Both `engineering-leader` and direct invocations of `engineering-spec-driven-development` / `engineering-planning-and-task-breakdown` read and write `changelogs/<yyyymmdd>-<task-name>/{spec.md,plan.md,todo.md,workflow.md}` (plus `capability-map.md` and `spec-<module>.md` in Phase 0). External spec tools, `docs/spec.md`, and project-designated issue trackers remain supported overrides, while plans/checklists still resolve to `changelogs/<run-id>/` by default.
- **Flat structure with explicit run selection:** Keep `changelogs/` flat without `active/` or `archive/` subdirectories so links never break and every run stays mineable as a process-eval dataset. Completed runs (`Act/completed`, `Act/cancelled`, or `Status: implemented` with zero unchecked tasks) are never auto-reused; new work starts a fresh run folder, and resume/revision requires an explicit `<run-id>`.
- **Enforced lowercase schema in CI:** Update `scripts/validate-artifact-paths.js` to accept `changelogs/<run-id>/{spec,spec-<module>,capability-map,plan,todo}.md` (plus placeholder tokens like `<yyyymmdd>-<task-name>`) and `docs/spec.md`, while rejecting legacy `SPEC.md`, `docs/SPEC.md`, `SPEC-<change>.md`, `spec/SPEC-*.md`, `tasks/plan.md`, `tasks/todo.md`, and uppercase `SPEC*` filenames inside active workflow files.
- **Clean migration of existing repo artifacts:** Rename historical specs (`changelogs/20261214-codex-support/SPEC.md` and `changelogs/20261215-optimize-workflow/SPEC-optimize-workflow.md`) to lowercase `spec.md`, update all internal links, verify `tasks/{plan,todo}.md` are fully captured in `changelogs/20261215-retire-command-wrappers/`, and delete root `tasks/`.

## Dependency Order

```text
Task 1 (Validator + tests, TDD) ──┬──→ Task 3 (CLAUDE.md + docs) ──→ Checkpoint A
Task 2 (Skills + leader + TOML) ──┘
                                       ↓
Task 4 (Evals + fixtures + scorecard) ──→ Task 5 (Normalize changelogs + drop tasks/) ──→ Checkpoint B
```

## Task List

### Phase 1: Core Rules & Validation

- [x] [Task 1: Retarget artifact path validator and tests](todo.md#task-1--retarget-artifact-path-validator-and-tests)
- [x] [Task 2: Update spec, planning, and leader workflows](todo.md#task-2--update-spec-planning-and-leader-workflows)
- [x] [Task 3: Align repository guidance and setup docs](todo.md#task-3--align-repository-guidance-and-setup-docs)

#### Checkpoint A — Core Convention & Docs Ready
- [x] `validate-artifact-paths.js` enforces lowercase `changelogs/<yyyymmdd>-<task-name>/` across skills, `engineering-leader`, `CLAUDE.md`, and docs.
- [x] Skill lint, Codex subagent sync, reference links, and Tier-2 routing (`>= 95%` rank-1) pass.

### Phase 2: Evals, Fixtures & Repository Cleanup

- [x] [Task 4: Retarget eval cases, fixtures, and workflow scorecard](todo.md#task-4--retarget-eval-cases-fixtures-and-workflow-scorecard)
- [x] [Task 5: Normalize existing changelogs specs and remove root tasks/](todo.md#task-5--normalize-existing-changelogs-specs-and-remove-root-tasks)

#### Checkpoint B — Full Repository Verification
- [x] All deterministic repo gates, link/anchor checks, and `agy plugin validate .` pass with zero errors.
- [x] Root `tasks/` is removed, historical `changelogs/` specs are lowercase `spec.md`, and `spec.md` is marked `Status: implemented`.

[Implementation checklist](todo.md)

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Validator pattern accepts arbitrary `changelogs/` typos or misses legacy `SPEC.md` | High | Write red-first tests in `scripts/validate-artifact-paths-test.js` covering invalid slugs, uppercase `SPEC.md`, `tasks/plan.md`, `spec/SPEC-*.md`, and valid placeholders before changing the regex. |
| Editing skill descriptions drops Tier-2 routing below 95% | Med | Run `node scripts/run-evals.js --min-rank1 95` immediately after Task 2 and keep `SKILL.md` frontmatter trigger vocabulary intact. |
| Renaming historical specs in `changelogs/` breaks relative links or anchor checks | Med | Update all links in `changelogs/20261215-optimize-workflow/` and `changelogs/20261215-retire-command-wrappers/`, then run repo-wide link + anchor verification. |
| Removing root `tasks/` discards unarchived state from `20261215-retire-command-wrappers` | High | Diff `tasks/{plan,todo}.md` against `changelogs/20261215-retire-command-wrappers/{plan,todo}.md` before `git rm` to confirm parity. |
| Removing `SPEC.md` / `tasks/` breaks `evals/fixtures/` tests or `validate-reference-links` | Med | Update `evals/fixtures/managed-workflow/`, `evals/fixtures/incremental-implementation/`, and `validate-reference-links` test fixtures, then run the full test suite. |

## Open Questions

None.
