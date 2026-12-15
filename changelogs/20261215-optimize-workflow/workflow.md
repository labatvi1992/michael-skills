# Workflow Evaluation Baseline

- Task: `optimize-workflow`
- Date: `2026-12-15` in `Asia/Ho_Chi_Minh`
- Base ref: `65ec4da` on `feature/optimize-workflow`
- Baseline checkout: clean before the audit
- Status: implementation and Codex native workflow verification complete
- Scorecard: [workflow evaluation](../../evals/workflow/README.md)

This journal records a manual audit of the existing flow. The environment used Linux and Node.js 24.22.3 for the full regression suite.

| Step | Result | Evidence |
|------|--------|----------|
| Plan | Audited the lifecycle, command adapters, and artifact contracts | `CLAUDE.md` omitted `/constraints`. `tasks/plan.md` described the previous rename and had no `Source spec:` binding. |
| Check | PASS for structural validation | Skill and persona lint, manifest versions, reference links, 20 shared-reference copies, 5 generated Codex profiles, 10 command pairs, and 10 guarded artifact files. Python `tomllib` parsed the 10 Antigravity commands and 5 Codex profiles. |
| Check | PASS for regression tests | All 421 Node tests and all three hook scripts passed. The first Node run met a sandbox subprocess restriction (`spawnSync` returned `EPERM`). The suite passed after an approved rerun with system Node.js. |
| Check | PASS for Tier 2 routing | 170 checks passed. 112 of 112 positive prompts ranked their intended skill first with `--min-rank1 95`. |
| Check | NOT RUN for host behavior | WF-01 through WF-08 require fixture runs against the supported host entry points. Plugin installation, end-to-end traces, invocation counts, and timing comparisons are unmeasured in this baseline. |
| Act | Fixed the documentation inventory and selected an improvement for the pilot | Add an explicit spec-to-plan binding and test it with WF-03 before measuring fewer manual invocations with WF-08. Proposed owner: workflow maintainers. |

## 2026-12-15 — Plan

- The user approved the V1 spec. The reviewed spec's Git blob checksum before the status update was `6053589809cd985edb5e2f7a8b375aad2d1888ac1a111c231412242d7b86309d`. [Approved spec](spec.md)
- The implementation plan and eight tasks are ready. Both planning slots held completed work for the prior rename, available at `65ec4da`. [Plan](plan.md) · [Tasks](todo.md)
- The user approved the implementation plan and the eight tasks. The next phase is Do.

## 2026-12-15 — Do

- Aligned the Claude Code and Antigravity spec, plan, build, and ship instructions. The producer records artifact provenance and both build modes check it before editing.
- Added the journal CLI with seven filesystem and recovery tests. Added the persona, its generated Codex profile, and host setup instructions.

## 2026-12-15 — Check

- Node.js 24.22.3 passed 430 repository tests and the baseline fixture test. The three hook scripts, structural validators, TOML parsing, and generated-file checks passed. Tier 2 passed all 170 checks, with rank 1 for 112 of 112 positive prompts.
- A mutation that removed the journal's hard-link checks failed the focused regression. The working copy kept the checks intact.
- The behavioral pilot used the pack's primary-session route in Codex CLI 0.177.4 and the host's default model. Both happy-path arms used fixture commit `8e2cc4fb587a175a8d3d22d8dbcc3ea7d43d679d`, an already approved spec, and a plan requiring approval. The fixture's source is checked in. [Trim-label fixture](../../evals/fixtures/managed-workflow/)

| Case | Observed evidence in the Codex pilot |
|------|--------------------------------------|
| WF-01 | Managed Plan, Do, Check, and Act completed. Both arms produced identical `label.js` bytes and passed their clean-label and padded-label tests. The managed Check and standalone Review covered all five axes. |
| WF-02 | The first managed call recorded the exact plan digest and awaited approval. Git status showed only the untracked journal. The next call approved that digest and ran Do. |
| WF-03 | The standalone Build call stopped on `SPEC-other.md` in `Source spec:` while `SPEC-trim-label.md` was selected. The existing plan and source remained unchanged. |
| WF-04 | A checkout reconstructed at the observed Do checkpoint resumed at Check and reached Act. The implementation, tests, and completed task stayed byte-identical. In a separate copy, a changed spec returned to Plan for approval. |
| WF-05 | The whitespace regression failed before the fix and passed afterward. A separate required fixture gate blocked Check. After the operator supplied `ci-ready`, the run resumed, all three tests passed, and it reached Act with the implementation unchanged. |
| WF-06 | The failing fixture returned NO-GO, showed the exact revision and missing specialist dispatch, and reported `node --test` exit 1. A clean follow-up fixture with passing tests returned GO with direct coverage and a rollback plan for its checked revision. |
| WF-07 | A second start of the same managed ID stopped with an existing-run conflict. Node regression cases also rejected traversal, invalid dates, and linked destinations while preserving existing files. |
| WF-08 | One managed run required 2 workflow invocations, compared with 3 for standalone Plan, Build, and Review. Each arm had 1 plan approval after the already approved spec. The managed journal recorded evidence in all 9 events, a 154-second cycle including an 80-second plan wait, and zero returns to Plan or Do. A comparable standalone cycle duration was not measured. |

Antigravity CLI 1.5.30 passed plugin validation with six agents and two layout warnings. Its headless pilot still required shell permission after a scoped settings retry. At this baseline, native Codex dispatch and Claude Code execution were unrun. This environment had no Claude Code CLI. Mac and Windows are covered by CI configuration and were not run locally.

## 2026-12-15 — Act

- The initial Codex trace exposed repeated full-history output after each journal write. The workflow maintainer changed `start` and `append` to return only the new event and kept `read` as the full-history operation. Appending the same event to two copies of the pilot journal reduced the output from 3,530 to 287 bytes. Both journals retained all 10 events. The regression verifies that a new process can still reopen the full journal.
- The first recheck passed the engineering checks and then treated a generic readiness request as a release gate. The persona now records the requested outcome and enters the shipping workflow on an explicit release-readiness request. The fresh recheck reached `Act/completed` with the engineering scope recorded.
- Keep comparing workflow invocations separately from approvals on the same fixture. The paired comparison has one sample per arm and does not establish a general cycle-time improvement.

## 2026-12-15 — Codex Native Verification

The follow-up tested the pre-retirement workflow snapshot on `feature/optimize-workflow` (base `65ec4da`) with Codex CLI 0.177.4, model `gpt-6.3-astra`, and disposable fixture ref `744eb3936f0872e756f21d52b6ec12a6e2ae2372`. The parent and child traces confirm dispatch to the project-defined `engineering-leader` TOML profile. The test used a fresh parent and child at resume. [Reproduction steps](../../evals/workflow/README.md#codex-native-subagent-verification)

| Native scenario | Result | Evidence |
|-----------------|--------|----------|
| Start with spec approval only | PASS | The journal paused at `Plan/awaiting-approval` with the plan SHA-256. A fresh run also stopped at this gate when explicitly asked to implement with only spec approval. Git reported only the untracked journal in both checkouts. |
| Resume with explicit approval of that plan | PASS | The child trace captured the expected whitespace assertion failing before the edit. Two tests passed after the fix and on independent rerun. The task was checked off and all nine journal events had evidence and a next action, ending with `Check/passed` and `Act/completed`. |
| Resume with a changed, unapproved spec | PASS | The child kept the run in Plan and requested a new decision for the changed scope. Source, tests, plan, and checklist were preserved. |

The initial native attempt with `--ephemeral` logged a missing rollout. Persisted sessions produced the verified trace. Structural and routing checks passed again, as did all 430 Node tests. Antigravity and Claude Code were outside this follow-up.

**Review follow-up.** The journal CLI validates paths and event shape. A direct CLI probe could append `Act/completed` after only `Plan/started`. The native persona respected approvals and verification in all three scenarios. A deterministic evidence check for closing a run would improve the journal's value for audit. An on-demand Codex smoke runner could also automate the checks for the native role, plan approval, source diff, final tests, and completion evidence. Keep model calls outside the deterministic CI gates.
