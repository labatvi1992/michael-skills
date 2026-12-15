# Tasks: Managed Engineering Workflow — V1

> Archived prior to command-wrapper retirement on `feature/optimize-workflow` (base `65ec4da`). Links and source paths use archive locations where applicable.

Source plan: changelogs/20261215-optimize-workflow/plan.md

## Task 1: Select the spec

- [x] Use the root spec for a first baseline and a work-specific path for an existing project. Preserve existing artifacts and surface ambiguous choices before editing.
- Acceptance: Both spec adapters and the spec skill describe the same behavior for an existing baseline, a module, and more than one eligible delta.
- Verification: Run `node scripts/validate-artifact-paths.js` and `node scripts/validate-commands.js`. Inspect the required evidence for scorecard case WF-03.
- Dependencies: None.
- Files: `.claude/commands/spec.md`, `commands/spec.toml`, `skills/engineering-spec-driven-development/SKILL.md`.
- Scope: M.

## Task 2: Bind the plan

- [x] Make both plan producers write the selected repo-relative spec path. Bind the default task checklist to the plan and preserve the project's external-tracker route.
- Acceptance: Spec-driven plans record `Source spec:` and default checklists record `Source plan:`. A conflicting incomplete plan or checklist keeps its content.
- Verification: Add a targeted artifact validator regression where useful. Run `node --test scripts/validate-artifact-paths-test.js` and `node scripts/validate-artifact-paths.js`. Check scorecard cases WF-01 and WF-03.
- Dependencies: Task 1.
- Files: `.claude/commands/plan.md`, `commands/planning.toml`, `skills/engineering-planning-and-task-breakdown/SKILL.md`, `scripts/validate-artifact-paths.js`, `scripts/validate-artifact-paths-test.js`.
- Scope: M.

## Task 3: Verify build inputs

- [x] Verify the selected spec and task source before either build mode edits implementation. Preserve explicitly verified legacy and external task flows.
- Acceptance: Both adapters stop on ambiguity or a mismatch before source edits. Valid single-slice and approved autonomous entry points still proceed. Legacy provenance is verified expressly before adoption.
- Verification: Run command parity and artifact-path checks. Exercise a matching plan, missing binding, mismatched plan, and pending user approval in scorecard cases WF-01 through WF-03.
- Dependencies: Task 2.
- Files: `.claude/commands/build.md`, `commands/build.toml`.
- Scope: S.

## Checkpoint A

- [x] Artifact and command checks pass.
- [x] Observed producer-to-consumer behavior and approval cases are recorded with evidence or an explicit host limitation.

## Task 4: Persist the run journal

- [x] Implement deterministic start, read and append for `changelogs/<yyyymmdd>-<task-name>/workflow.md`.
- Acceptance: Run creation is exclusive. Duplicate or invalid IDs, escaping paths, missing journals, and malformed state fail without replacing an existing journal. A subprocess can reopen the full ID on a subsequent run and append a validated event.
- Verification: Implement red-first Node tests for creation, resume, ID validation, symlink handling, collisions, and preservation of prior events. Wire the suite into existing Ubuntu and cross-platform CI. Run `node --test scripts/workflow-journal-test.js`.
- Dependencies: None.
- Files: `scripts/workflow-journal.js`, `scripts/workflow-journal-test.js`, `.github/workflows/test-plugin-install.yml`.
- Scope: M.

## Task 5: Connect the persona

- [x] Add `engineering-leader`, connect it to the journal, and generate its Codex profile.
- Acceptance: The persona applies Plan, Do, Check, and Act through existing skills. Approval is tied to the relevant revision. Resume retains completed slices. Missing authorization, stale evidence, and check failures produce the prescribed transition or blocker. Specialist dispatch stays in the primary session.
- Verification: Run `node scripts/validate-skills.js`, `node scripts/sync-codex-agents.js --check`, and parse the generated TOML. Exercise scorecard cases WF-02, WF-04, WF-05, and WF-07.
- Dependencies: Tasks 3 and 4.
- Files: `agents/engineering-leader.md`, `.codex/agents/engineering-leader.toml`, `docs/agents.md`, `references/engineering-orchestration-patterns.md`, `AGENTS.md`.
- Scope: M.

## Task 6: Resolve the release-check fallback

- [x] Align both shipping adapters on the outcome when specialist dispatch is unavailable and identify the reviewed revision in the result.
- Acceptance: A required failure or uncovered mandatory review blocks GO. A valid GO records its matching revision and rollback plan. Reports state the review coverage actually obtained.
- Verification: Validate both adapters and exercise scorecard case WF-06 in a disposable fixture. Check that an absent review is visible alongside available check evidence.
- Dependencies: None.
- Files: `.claude/commands/ship.md`, `commands/ship.toml`.
- Scope: S.

## Checkpoint B

- [x] Journal regressions, agent lint, TOML parsing, and generation parity pass.
- [x] Observed resume, failed Check, and release-readiness results are recorded with available coverage.

## Task 7: Document host entry points

- [x] Document invocation, resume, helper availability, and capability boundaries for Claude Code, Antigravity, and Codex.
- Acceptance: The user can find the entry point and start or resume with the full run ID. Docs describe the supported manual route on hosts without native dispatch or persona discovery.
- Verification: Check links and command inventory. Validate local host actions where available and record the installation or discovery result on the scorecard.
- Dependencies: Tasks 5 and 6.
- Files: `CLAUDE.md`, `README.md`, `docs/getting-started.md`, `docs/antigravity-setup.md`, `docs/codex-setup.md`.
- Scope: M.

## Task 8: Run and score the pilot

- [x] Run the repository gates and score WF-01 through WF-08. Compare the managed and standalone flows on an equivalent fixture.
- Acceptance: Preserve the tested revision, host and model settings, required checks, case outcomes, sample size, and evidence. Record the selected improvement and the metric to recheck. Distinguish an unavailable run from a passing result.
- Verification: Run all commands in [Repository gates](../../evals/workflow/README.md#repository-gates), the CI-equivalent adapter checks, and the available host scenarios. Review the final diff and scorecard against the approved spec and Definition of Done.
- Dependencies: Tasks 1–7.
- Files: `evals/workflow/README.md`, `changelogs/20261215-optimize-workflow/workflow.md`.
- Scope: S plus evaluation runs.

## Checkpoint C

- [x] Repository gates and five-axis review complete.
- [x] Scorecard shows each scenario outcome and the release-readiness evidence for available hosts. Unrun host cases are explicit in the [pilot journal](workflow.md#2026-12-15--check).
