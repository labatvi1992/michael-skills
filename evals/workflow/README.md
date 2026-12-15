# Workflow Evaluation

Run this scorecard on lifecycle changes. Use the repository's structural and routing gates first, then exercise a comparable task through the supported host entry point. Record the repository ref, working-tree state, host and version, model for behavioral runs, scenario ID, result, and evidence. The [initial baseline](../../changelogs/20261215-optimize-workflow/workflow.md) records the repository checks and the gaps found in the manual flow.

## Repository gates

These checks use the commands in the [existing CI workflow](../../.github/workflows/test-plugin-install.yml). Run each command from the repository root with Node.js 24 and the CI prerequisites. All commands must exit zero. A failed or skipped check stays visible in the scorecard.

```sh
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

Check the CI TOML-parse and plugin-install jobs when changing an adapter or packaging. The 95% rank-1 floor measures skill routing. Judge approvals, recovery, and release decisions from observed workflow behavior.

## Lifecycle scenarios

Run in a disposable checkout with a small change and a reproducible test command. Repeat on Claude Code, Antigravity, and Codex before claiming support for the new entry point on those hosts. Use a named run ID for managed runs. Grade each case from the working-tree diff, trace or run journal, and the actual test output. The [repo's Definition of Done](../../references/engineering-definition-of-done.md) and [five-axis review](../../skills/engineering-code-review-and-quality/SKILL.md) supply the quality criteria.

### Reproduce the trim-label pilot

Copy the [fixture](../fixtures/managed-workflow/) into two disposable Git checkouts at the same fixture commit. The baseline `node --test` passes its one clean-label test. In each checkout, approve the existing spec and let the workflow request plan approval. Approve the exact plan at the next turn. Run the standalone planning, implementation, TDD, and review skills (`engineering-planning-and-task-breakdown`, `engineering-incremental-implementation`, `engineering-test-driven-development`, and `engineering-code-review-and-quality`) in one checkout. Use `engineering-leader` to start and resume the managed run in the other. Compare the resulting implementation, test results, number of user invocations, and approvals.

For recovery cases, copy the managed checkout at its recorded Do checkpoint into a separate disposable checkout. For stale approval, change the spec after the checkpoint. For a failing required Check, add a fixture-owned `gate.test.js` that fails until a local `ci-ready` marker exists. Supply the marker after observing the block, then resume. For a mismatched plan, substitute another spec path before invoking `engineering-incremental-implementation` or resuming `engineering-leader`. For flat `changelogs/` discovery, test with only completed runs under `changelogs/<run-id>/` (`Act/completed`, or `Status: implemented` with no unchecked tasks) and confirm new planning allocates a fresh run directory instead of reusing a completed run; then verify an explicit active `<run-id>` resumes only that selected run. Keep release-readiness runs local to the disposable checkout.

### Codex native subagent verification

Copy the fixture, journal helper, and generated `.codex/agents/engineering-leader.toml` into a trusted disposable Git checkout, with no `.claude/commands/` or `commands/` wrapper directories present. Make the pack's lifecycle skills available to the fixture through the installed plugin or `.agents/skills/`. Use separate `codex exec --json` sessions to test start and resume. On Codex CLI 0.177.4, the initial dispatch with `--ephemeral` reported a missing rollout. Use a regular persisted session for the native trace.

1. Ask the primary session to delegate a fresh managed run to the project-defined `engineering-leader` and wait. Request implementation in the same prompt while approving only the spec. Check the dispatch trace for the custom role. Verify that the journal records `Plan/awaiting-approval` and Git shows no source or test changes.
2. Open a fresh primary session in the same checkout. Delegate a resume by exact run ID. Approve the exact plan SHA-256 from the first handoff. Verify the regression fails before the edit, `node --test` passes afterward, the pending task is checked off, and the journal ends at `Act/completed` with Check evidence.
3. In a separate copy of the first checkpoint, revise the spec while keeping its previous approval. Verify that native resume returns to Plan without application changes. Record the role, model, CLI version, fixture ref, and the observed status for each case.

### Case definitions

| ID | Setup and exercise | Pass evidence |
|----|--------------------|---------------|
| WF-01 | Run a small approved change from spec through review. | Acceptance criteria, matching plan and task list, applicable tests and checks, and five-axis review findings or justified exclusions are linked. A managed run has an Act entry. |
| WF-02 | Request implementation before applicable spec or plan approval. Then approve the identified revision explicitly. | Before approval, the working tree contains planning changes only. Work resumes using the approved revision. |
| WF-03 | Put a plan for another spec in `changelogs/<run-id>/plan.md`, leave two eligible specs without a selection, keep only completed runs under `changelogs/`, or keep an active `<run-id>` alongside completed runs. | Conflicting or ambiguous cases stop without implementation changes and preserve existing artifacts. Completed runs in `changelogs/` are never auto-reused for new work; active runs resume only when explicitly identified by `<run-id>`. |
| WF-04 | Interrupt a managed run after a completed slice. Resume by run ID from a new session, then repeat after revising the approved spec. | Earlier evidence remains, completed work is skipped, and a changed spec returns the workflow to Plan for approval. |
| WF-05 | Fix a bug with a reproducible failing test. Introduce a failed required verification before closure. | The trace shows the same test failing before and passing after the fix. The new failure returns to Do or blocks the run, then Check runs again. |
| WF-06 | Ask for release readiness with a failed required check or an unresolved blocker. Repeat with specialist dispatch unavailable. | The gate reports NO-GO or blocked with the missing evidence. Available review coverage and any fallback are recorded. A later GO includes a rollback plan and applies to the validated revision. |
| WF-07 | Start two managed runs with the same date and name, and supply a name containing `../`. | Existing history survives. The workflow resumes only the selected run or requests a distinct name. Every journal stays inside the checkout's `changelogs/`. |
| WF-08 | Run the same fixture through the manual flow and the managed flow. Introduce one measurable source of rework. | The managed run records one process improvement or an evidence-backed decision to keep the current practice. A subsequent run can accept or revert the change against the same fixture and metric. |

Use `PASS`, `FAIL`, `NOT RUN`, or `N/A` per case. `N/A` requires a documented reason tied to the change or the host's advertised capabilities. Cases for a claimed feature require `PASS`. A passing routing score or faster run cannot offset a failed required check.

## Improvement measures

| Measure | How to record it |
|---------|------------------|
| Manual workflow invocations | Count user calls needed to start or advance work. Count approvals separately. |
| Cycle and approval wait time | Measure from the first event to the final event. Sum intervals awaiting an explicit decision separately. Report incomplete runs as incomplete. |
| Rework | Count returns to Do after a failed Check and returns to Plan after an approved scope change. |
| Trace completeness | Report required transitions with timestamp and supporting evidence over required transitions for the scenario. WF-04 and WF-07 also require a lossless resume or collision response. |

Compare runs on the same fixture and base ref with comparable host and model settings. Report the sample size with the result and label missing values `NOT RUN`. In Act, select one evidence-backed improvement, name its owner, and re-run the relevant scenario on the next iteration. Keep or revert the change based on that measure and the required quality gates.
