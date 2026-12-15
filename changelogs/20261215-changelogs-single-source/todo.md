# Tasks: Changelogs as Single Source of Truth & Lowercase `spec.md`

Source plan: changelogs/20261215-changelogs-single-source/plan.md

## Phase 1: Core Rules & Validation

### Task 1 — Retarget artifact path validator and tests

- [x] Update `scripts/validate-artifact-paths-test.js` first (RED) to require lowercase `changelogs/<yyyymmdd>-<task-name>/{spec,spec-<module>,capability-map,plan,todo}.md` and `docs/spec.md`, and reject `SPEC.md`, `docs/SPEC.md`, `SPEC-<change>.md`, `spec/SPEC-*.md`, `tasks/plan.md`, `tasks/todo.md`, invalid run IDs, and uppercase `SPEC` filenames under `changelogs/`. Update `scripts/validate-artifact-paths.js` (GREEN) and update the non-reference path example in `scripts/validate-reference-links.js` / `scripts/validate-reference-links-test.js`.
- Acceptance: `validate-artifact-paths-test.js` catches every legacy root/`tasks/`/uppercase path and accepts canonical `changelogs/<run-id>/` patterns and `docs/spec.md`; `validate-reference-links-test.js` passes without relaxed assertions.
- Verify: `node --test scripts/validate-artifact-paths-test.js scripts/validate-reference-links-test.js`
- Files: `scripts/validate-artifact-paths-test.js`, `scripts/validate-artifact-paths.js`, `scripts/validate-reference-links.js`, `scripts/validate-reference-links-test.js`. Dependencies: None.

### Task 2 — Update spec, planning, and leader workflows

- [x] Update `skills/engineering-spec-driven-development/SKILL.md`, `skills/engineering-planning-and-task-breakdown/SKILL.md`, and `agents/engineering-leader.md` to use `changelogs/<yyyymmdd>-<task-name>/` (`spec.md`, `capability-map.md`, `spec-<module>.md`, `plan.md`, `todo.md`) and lowercase `docs/spec.md` for both managed and direct skill runs, with flat active-vs-completed discovery and explicit run-ID resume rules. Regenerate `.codex/agents/engineering-leader.toml`.
- Acceptance: No active skill or persona creates or defaults to root `SPEC*` or `tasks/`; completed-run boundaries and provenance checks (`Source spec:`, `Source plan:`) remain intact; Codex profile matches `agents/engineering-leader.md`.
- Verify: `node scripts/validate-skills.js && node scripts/sync-codex-agents.js --check && node scripts/validate-reference-links.js && node scripts/run-evals.js --min-rank1 95` and Python `tomllib` parse on `.codex/agents/*.toml`.
- Files: `skills/engineering-spec-driven-development/SKILL.md`, `skills/engineering-planning-and-task-breakdown/SKILL.md`, `agents/engineering-leader.md`, `.codex/agents/engineering-leader.toml`. Dependencies: None.

### Task 3 — Align repository guidance and setup docs

- [x] Update `CLAUDE.md`, `docs/getting-started.md`, `docs/adoption-guide.md`, `docs/codex-setup.md`, and `docs/antigravity-setup.md` so all active workflow examples, session-handoff prompts, and artifact tables use `changelogs/<yyyymmdd>-<task-name>/{spec.md,plan.md,todo.md,workflow.md}` and lowercase `spec.md`.
- Acceptance: All 8 guarded files pass `validate-artifact-paths.js` with zero legacy `SPEC.md` or `tasks/` artifact instructions.
- Verify: `node scripts/validate-artifact-paths.js` and local link/anchor check across `CLAUDE.md` and `docs/`.
- Files: `CLAUDE.md`, `docs/getting-started.md`, `docs/adoption-guide.md`, `docs/codex-setup.md`, `docs/antigravity-setup.md`. Dependencies: Tasks 1 and 2.

### Checkpoint A

- [x] `node scripts/validate-artifact-paths.js` and `node --test scripts/validate-artifact-paths-test.js` pass against the updated skills, persona, `CLAUDE.md`, and docs.
- [x] `validate-skills.js`, `sync-codex-agents.js --check`, `validate-reference-links.js`, and `run-evals.js --min-rank1 95` pass.

## Phase 2: Evals, Fixtures & Repository Cleanup

### Task 4 — Retarget eval cases, fixtures, and workflow scorecard

- [x] Update `evals/cases/engineering-spec-driven-development.json`, `evals/cases/engineering-planning-and-task-breakdown.json`, `evals/fixtures/managed-workflow/`, `evals/fixtures/incremental-implementation/`, and `evals/workflow/README.md` to use lowercase `spec.md` and `changelogs/<yyyymmdd>-<task-name>/` (`changelogs/20261215-trim-label/{spec,plan,todo}.md`, `changelogs/20261215-csv-export/plan.md`), and update `WF-03` for flat completed-vs-active run isolation.
- Acceptance: Eval cases, fixtures, and scorecard match the `changelogs/` single-source convention; baseline fixture tests pass.
- Verify: `node --test evals/fixtures/managed-workflow/label.test.js` and `node scripts/run-evals.js --min-rank1 95` and `node --test scripts/run-evals-test.js`.
- Files: `evals/cases/engineering-spec-driven-development.json`, `evals/cases/engineering-planning-and-task-breakdown.json`, `evals/fixtures/managed-workflow/`, `evals/fixtures/incremental-implementation/`, `evals/workflow/README.md`. Dependencies: Tasks 1–3.

### Task 5 — Normalize existing changelogs specs and remove root tasks/

- [x] Rename `changelogs/20261214-codex-support/SPEC.md` -> `spec.md` and `changelogs/20261215-optimize-workflow/SPEC-optimize-workflow.md` -> `spec.md`, update internal links in `changelogs/20261215-optimize-workflow/` and `changelogs/20261215-retire-command-wrappers/plan.md`, verify `tasks/{plan,todo}.md` parity with `changelogs/20261215-retire-command-wrappers/` and remove root `tasks/`, then mark `changelogs/20261215-changelogs-single-source/spec.md` as `Status: implemented`.
- Acceptance: Zero root `SPEC*` or `tasks/` directories remain; every run directory in `changelogs/` uses lowercase `spec.md`; repo-wide link/anchor check and all deterministic repo gates pass.
- Verify: Repo-wide link/anchor check (0 errors), `node scripts/validate-skills.js`, `node scripts/validate-versions.js`, `node scripts/validate-reference-links.js`, `node scripts/sync-shared-references.js --check`, `node scripts/sync-codex-agents.js --check`, `node scripts/validate-artifact-paths.js`, `node --test scripts/*-test.js scripts/lib/*-test.js`, `node scripts/run-evals.js --min-rank1 95`, all 3 hook tests, `agy plugin validate . --json`, and `node scripts/workflow-journal.js read 20261215-retire-command-wrappers`.
- Files: `changelogs/20261214-codex-support/spec.md`, `changelogs/20261215-optimize-workflow/`, `changelogs/20261215-retire-command-wrappers/plan.md`, `tasks/`, `changelogs/20261215-changelogs-single-source/`. Dependencies: Tasks 1–4.

### Checkpoint B

- [x] Full deterministic repository suite, link/anchor check, and `agy plugin validate .` pass with zero errors.
- [x] Five-axis review of the final diff completes cleanly with no remaining legacy root `SPEC.md` or `tasks/` paths.
