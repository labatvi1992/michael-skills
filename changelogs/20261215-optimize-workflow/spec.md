# Spec Delta: Managed Engineering Workflow — V1

> Archived prior to command-wrapper retirement on `feature/optimize-workflow` (base `65ec4da`). Links and source paths use archive locations where applicable.

Status: implemented

## Objective

Let contributors start or resume a quality-driven change by invoking `engineering-leader` once per session. Keep human decisions at the existing approval points and store enough evidence to resume a run, explain a release decision, and measure the effect of process changes. Use the [workflow evaluation](../../evals/workflow/README.md) to compare the managed and manual flows.

Assumptions for V1 are a local Markdown journal, one active managed run per checkout, and direct invocation of the persona by the user or the primary session. Separate work can use separate worktrees. Existing standalone commands remain available.

## Current Behavior

| Finding | Impact and evidence |
|---------|---------------------|
| The lifecycle and command inventory had different scopes. | `CLAUDE.md` listed nine of ten wrappers. Its inventory now includes `/constraints` and distinguishes project policy and specialist workflows from the default sequence. Antigravity's `/planning` control and direct skill calls, and Codex's direct `$engineering-*` calls, have separate setup guidance. Pre-retirement Claude inventory · Antigravity adapter · Codex adapter |
| Artifact path validation and artifact selection check different properties. | CI accepts the established mixed-case paths. It checks allowed path references and cannot prove that two artifacts describe the same change. The generic `/plan` wrapper omits `Source spec:`, while `/build auto` requires it on an existing plan. The completed rename plan at `65ec4da:tasks/plan.md` illustrates the ambiguity of picking by filename. [Artifact validator](../../scripts/validate-artifact-paths.js) · Retired plan wrapper · Retired build wrapper |
| `/spec` can choose the root filename for unrelated work when it already exists. | Both adapters group unrelated requests with first-time specs and then instruct the agent to save at the root. A work-specific selection prevents accidental reuse or overwrite. Retired Claude spec wrapper · Retired Antigravity spec wrapper |
| The ship wrapper gives conflicting instructions for unavailable dispatch. | The fallback calls for sequential reviews while the final rule forbids them. An explicit fallback outcome lets the primary session record what coverage was actually obtained. Retired ship wrapper |
| Current evidence covers repo structure and skill routing. | It takes a host run to establish whether approvals, cross-session recovery, and process improvements work in practice. [Measured baseline](workflow.md) |

## New Behavior

### Artifact selection

| Artifact | Canonical path or reference | Handoff rule |
|----------|-----------------------------|--------------|
| Project spec | `SPEC.md` | First baseline spec. Preserve it when defining an unrelated change. |
| Work-specific spec | `SPEC-<change>.md` or a selected `spec/SPEC-<module>.md` | Choose the exact path for the run. Read `docs/SPEC.md` and existing `spec/` conventions when explicitly selected and supported by the project. |
| Plan | `tasks/plan.md` | Write `Source spec: <repo-relative-path>` for spec-driven plans. Match the selected spec before any build mode consumes the plan. Pre-existing files without a binding require explicit selection and verification before reuse in a managed run. Preserve unfinished work for another task. |
| Task list | `tasks/todo.md` or the designated external tracker | Bind the checklist to the plan. When using a tracker, record an ordered index in the plan and apply the same verification criteria. |
| Run journal | `changelogs/<yyyymmdd>-<task-name>/workflow.md` | Store paths, revisions, decisions, and results. Read the current artifacts from their original locations. |

Retain exact casing to preserve current callers and cross-platform checks. Align the producer and consumer instructions on both command surfaces and in the corresponding skills. Use the path validator to guard names and a workflow scenario to guard selection. When several specs fit, require an explicit choice before editing a plan or implementation.

### PDCA and `engineering-leader`

| Phase | Agent behavior | Exit evidence |
|-------|----------------|---------------|
| **Plan** | Apply the existing spec and planning skills. Read `CONSTRAINTS.md` if the project has one and apply the project's Definition of Done. Select the artifacts and identify the approval checkpoints. | Selected spec and plan, acceptance criteria and verification commands, applicable approvals recorded against their revisions. |
| **Do** | Use incremental implementation and TDD. Execute approved tasks in dependency order and update progress at verified checkpoints. | Completed task IDs, implementation references, and focused test results. |
| **Check** | Run the required repo gates and five-axis review. For release readiness, hand the exact revision to the primary session to run the existing shipping workflow and collect a recorded verdict. | Verification and review results for the tested revision, blockers, release verdict and rollback plan when applicable. |
| **Act** | Return failed verification to Do. Return a scope change to Plan and refresh the applicable approvals. After a successful Check, record one improvement with an owner and a validation measure, or record the evidence for keeping the current practice. | A documented follow-up and a scenario to check on the next run, or a justified decision to keep the current process. |

Place the persona in `agents/engineering-leader.md` and generate its Codex profile with `node scripts/sync-codex-agents.js`. The persona owns the run journal and applies the existing skills. The primary session relays decisions when the persona runs as a subagent. Existing `/ship` dispatch stays with the primary session. For an unavailable host capability, use the documented primary-session route, record the review coverage obtained, and leave the decision blocked if mandatory coverage is missing. A GO applies to the checked revision and reports readiness. Deployment, merge, and publication require their own authorization.

### Run journal and recovery

- Use the task start date in the project's local timezone and a kebab-case slug made of lowercase letters, digits, and single hyphens. Reject invalid slugs before path construction. Verify that the resolved journal path stays inside the checkout's `changelogs/` directory, including when an existing path is a symbolic link.
- Create the run directory exclusively. If that run ID already exists, resume explicitly or use a distinct slug. Resume by full run ID, retaining its original date. Only one session writes a given journal at a time.
- Append one dated event for each stage transition or material decision. Each event identifies phase, outcome, evidence references, and next action. Store the base ref and the selected artifact revisions. Record the applicable approval and the verified implementation revision separately. Keep subsequent checklist progress independent of the approved plan content.
- On resume, read the last event and compare its references with the current checkout. Preserve the journal and completed slices. If a selected artifact changed, validate the new state and re-enter Plan when approval is stale. Record a blocker if the run's state cannot be reconciled safely.
- Keep elapsed and approval wait time, manual invocation counts, and rework based on recorded events. Store paths and sanitized result summaries. Exclude secrets, full transcripts, and sensitive tool output.

## Success Criteria

1. A contributor can discover every maintained command, identify the default lifecycle and optional workflows, and find the supported invocation for their host.
2. The spec, plan, and build flow agrees on paths, protects unrelated work, and can demonstrate correct selection and approval with WF-01 through WF-03.
3. A managed run persists under the requested journal path, resumes without replaying a completed slice, and handles a duplicate or invalid run ID. WF-04 and WF-07 pass on each host advertising the persona.
4. Bug verification and release decisions retain the existing quality bar. Failed checks and missing mandatory coverage stay visible with a next action. WF-05 and WF-06 pass where those capabilities are supported.
5. Run all existing repository gates and record WF-08 with its fixture, sample size, and observed measurements. Adopt a process improvement only after its scenario still clears the gates. [Commands and scoring](../../evals/workflow/README.md)

## Boundaries

- Keep the current standalone wrappers, the approval gates of the underlying skills, and the platform's no-nested-persona rule. Record any host limitation in its setup guide.
- Use the repository's Markdown and generated TOML conventions. Use the existing zero-dependency Node.js tooling for deterministic regressions and the existing host eval approaches for behavioral evidence.
- Defer cross-repository reporting, hosted telemetry, and concurrent writers for one checkout. Revisit them if the pilot identifies a measured need.
