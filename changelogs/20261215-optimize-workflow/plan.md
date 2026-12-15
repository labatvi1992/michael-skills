# Implementation Plan: Managed Engineering Workflow — V1

> Archived prior to command-wrapper retirement on `feature/optimize-workflow` (base `65ec4da`). Links and source paths use archive locations where applicable.

Source spec: changelogs/20261215-optimize-workflow/spec.md

## Overview

Implement the approved [workflow delta](spec.md) in small increments. First fix the existing command handoffs, then add the local run journal and plug it into `engineering-leader`. Close with release-readiness coverage and a measured pilot using the [workflow scorecard](../../evals/workflow/README.md).

The previous rename plan and checklist were complete. Their original contents remain at `65ec4da:tasks/plan.md` and `65ec4da:tasks/todo.md`.

## Architecture Decisions

- Keep `SPEC.md`, `tasks/plan.md`, and `tasks/todo.md` as the default paths. Select the active spec explicitly when ambiguous. Bind a spec-driven plan to its selected path and bind the task list to the plan. Let the project use its designated tracker.
- Keep `engineering-leader` in the existing persona layer. The persona and its generated Codex profile use the existing skills. The primary session retains user approval and specialist dispatch through its existing shipping entry point.
- Implement a small, standalone Node.js journal helper for the filesystem boundary. Its start, read, and append operations own slug and date validation, containment checks, exclusive run creation, and persisted event validation. Run it from the target checkout using the installed or cloned pack's helper path. The persona owns workflow decisions, approval validity, and the next action. The repo's current Node.js toolchain already supports testing this boundary without a model call.
- Record the approved spec and plan revisions separately from checklist progress. Link a Check or GO decision to the actual checked revision. On a stale approval, go back to Plan. On a failed required check, return to Do or record a blocker when the state cannot be reconciled.
- Maintain one writer per managed run. Use an exclusive create to avoid replacing a same-day run. Require an explicit run ID to resume. Cover unsafe and incomplete filesystem states with Node fixture tests and the user's actual workflow with host scenarios.

## Dependency Order

```text
Task 1 Select the spec → Task 2 Bind the plan → Task 3 Verify build inputs
Task 4 Persist run state can start independently.
Tasks 3 and 4 → Task 5 Connect the persona.
Task 6 Resolve the release-check fallback can start independently.
Tasks 5 and 6 → Task 7 Document host entry points → Task 8 Run and score the pilot.
```

## Task List

### Checkpoint A — Artifact handoff

1. [Select the spec without overwriting existing work](todo.md#task-1-select-the-spec).
2. [Bind the plan and task list to their inputs](todo.md#task-2-bind-the-plan).
3. [Verify the binding before either build mode starts](todo.md#task-3-verify-build-inputs).

Checkpoint evidence includes both command adapters passing the path and parity checks and a wrong-spec fixture rejected before edits. Complete the artifact workflow in at least one available host or record that case as unrun with its blocker.

### Checkpoint B — Resumable managed workflow

4. [Persist a run journal](todo.md#task-4-persist-the-run-journal).
5. [Connect the journal and PDCA to engineering-leader](todo.md#task-5-connect-the-persona).
6. [Unify the release-check fallback](todo.md#task-6-resolve-the-release-check-fallback).

Checkpoint evidence includes deterministic journal regressions, generated profile parity, and observed evidence of resume and failed verification where a host is available.

### Checkpoint C — Adoption and evaluation

7. [Document invocation and recovery on each host](todo.md#task-7-document-host-entry-points).
8. [Run and score the pilot](todo.md#task-8-run-and-score-the-pilot).

Run the complete scorecard and compare equivalent runs. Release claims apply to hosts with observed passing behavior. Preserve test results and the next process improvement in the changelog.

## Risks and Mitigations

| Risk | Mitigation |
|------|------------|
| Two similarly named specs or stale planning files direct edits to the wrong task | Require selection and verify provenance before writes. Test an ambiguous delta, a stale plan, and an incomplete unrelated plan. |
| Invalid slug, duplicate run ID, or a path that resolves outside the checkout | Keep filesystem validation in the helper. Exercise actual temp-repo paths and confirm that existing contents remain intact. |
| Agent loses context between sessions or its approval is applied to a new revision | Store approved revisions and completed task evidence in the journal. Exercise a real restart and a spec revision change. |
| Plugin exposes a persona or helper differently on each host | Use the checked-in source as a fallback with explicit setup. Check adapter discovery before advertising native support. |
| An apparent speedup hides skipped quality checks or host/model variance | Compare the same fixture, ref, host and model. Count invocations separately from approvals. Record unavailable cases and preserve all required checks. |

## Approval

The user approved the specification and the eight-task implementation plan on 2026-12-15.
