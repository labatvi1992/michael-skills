# Implementation Plan: Retire Slash-Command Wrappers

> Archived from `tasks/plan.md`. Links use archive locations where applicable. See [audit record](audit.md) for verification coverage, host blockers, and rollback targets.

## Overview

Retire the ten command pairs distributed under `.claude/commands/` and `commands/`. Make `engineering-leader` the documented entry point for managed changes. Keep direct skills and specialist personas available for single-purpose work. Confirm the replacement behavior on each host before removing its supported wrappers.

This plan uses the requested retirement scope directly. The [previous workflow spec](../20261215-optimize-workflow/spec.md) is a completed record. Its compatibility promise applies until the migration cutover.

## Architecture Decisions

- Use the existing managed persona and skills. A user starts or resumes a run by name or full run ID, with approval of the applicable spec and plan revisions. Preserve one verified task at a time and the option to finish all approved tasks in one invocation. Apply TDD, plan provenance, clean task boundaries, and the project's verification floor.
- Keep release-readiness decisions in the primary session through `engineering-shipping-and-launch`. Preserve the required review coverage, exact revision, NO-GO on blockers, and rollback evidence for GO. Use specialist personas directly for targeted audits.
- Use active spec and task paths for current work. Archive completed files with the corresponding `workflow.md` or earlier initiative's date and slug. Preserve their source Git ref and relative links. Exclude historical artifacts from automatic active-spec selection. External trackers remain project-designated.
- Treat wrapper removal as a breaking interface change. Announce the mapping before removing the entry points, then make the cutover and its rollback independent of unrelated changes. Use the existing plugin installation checks and keep the release decision with the user.

## Entry Point Migration

| Retired entry point | Supported route |
|---------------------|-----------------|
| `/spec`, `/plan` or Antigravity `/planning`, `/build`, `/build auto` | Start or resume `engineering-leader`. Use the spec, planning, incremental implementation, or TDD skills directly for an isolated step. |
| `/test`, `/review`, `/code-simplify` | Use `engineering-test-driven-development`, `engineering-code-review-and-quality`, or `engineering-code-simplification` directly. |
| `/constraints` | Use `engineering-constraint-driven-development` directly. |
| `/ship` | Request release readiness in the primary session. Use the shipping skill and the applicable code, security, and test specialist reviews. Pass the revision and verdict to the managed run when one exists. |
| `/webperf`, `/a11y` | Request the web performance or accessibility specialist directly. Use `engineering-accessibility` to apply its audit and remediation process. Preserve the distinction between measured findings and source-only observations. |

This inventory covers the repository's wrappers. Host-native controls, skill invocation syntax, command-line test and build instructions, and plugin hooks remain part of the supported workflows.

## Archived Artifacts

| Pre-retirement source | Historical copy |
|----------------------|-----------------|
| `SPEC.md` | [Codex support spec](../20261214-codex-support/spec.md) |
| `SPEC-optimize-workflow.md` | [Managed workflow spec](../20261215-optimize-workflow/spec.md) |
| `tasks/plan.md` | [Managed workflow plan](../20261215-optimize-workflow/plan.md) |
| `tasks/todo.md` | [Managed workflow checklist](../20261215-optimize-workflow/todo.md) |

The two task slots held completed work. Their copies were made before allocating the slots to this plan. The historical workflow journal links to those copies. At cutover, remove the superseded root spec copies once their remaining consumers and historical links are migrated. On completing this retirement, archive its own plan, checklist, and evidence together.

## Dependency Order

1. Prepare the managed lifecycle and the direct release/audit replacements.
2. Publish the migration instructions in the repo and update the contributor surface. Retarget artifact validation and behavioral cases to the replacement flow.
3. Verify Codex native start/resume and the Claude Code and Antigravity replacement routes. Record any unavailable evidence at the release gate.
4. Cut over package registration, wrapper files, and wrapper-only checks. Consolidate the historical spec locations and repeat the install and lifecycle checks from the candidate tree.

## Checkpoints

- **Replacement ready.** Codex runs to Act with the wrapper directories absent from its disposable fixture. The same fixture stops on stale approval. Release-readiness and targeted audits retain their documented outcomes.
- **Migration ready.** Setup guides cover all three hosts. Repo consumers point to the managed persona, direct skills, or the shipping workflow. Historical references resolve to archives or pinned source revisions.
- **Cutover ready.** Clean-install and upgrade checks pass on each affected host. Existing deterministic validations and native Codex workflow cases pass. Record the rollback commit and the host results in the run journal before any release decision.

[Implementation checklist](todo.md)

## Risks and Mitigations

| Risk | Mitigation |
|------|------------|
| Removing the wrappers drops a guard that only they currently describe | Compare wrapper instructions with the replacement skill and persona behavior. Exercise mismatched inputs, explicit approval, scoped task verification, and release blocking before cutover. |
| The installed pack resolves a role or helper differently from a source checkout | Check discovery and helper access from isolated installs. Document the existing primary-session route for a host where it is the supported option. |
| Existing installs retain stale command registrations after upgrade | Test a clean install and an upgrade from a wrapper-bearing revision. Record any required refresh or reinstall step in the migration guide. |
| Historical links point to a new active task or a deleted wrapper | Link to the archived copy or pin the original Git object. Check archive links separately from the active artifact selector. |
| Required CI checks disappear with their wrapper-oriented job | Preserve artifact, persona, install, and hook coverage. Keep existing status-check names where required by the repository's merge rules. |

## Rollback

Revert the dedicated wrapper and registration cutover if install, discovery, or required behavior regresses. Keep the archive snapshots and migration instructions available. Verify both wrapper surfaces, manifest installation, and the documented managed route on the restored ref.

## Approval

Approved on 2026-12-15. Approval covers the migration order and the wrapper cutover after its checkpoints.
