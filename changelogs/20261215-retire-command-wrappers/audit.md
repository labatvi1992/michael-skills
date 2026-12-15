# Retirement Audit: Slash-Command Wrappers

- Run ID: `20261215-retire-command-wrappers`
- Branch: `feature/optimize-workflow`
- Base ref: `65ec4da8e97bdeedc112b733cd6017eab8b1c577e20a1bcc436f75577664bb5d` (`origin/main`)
- Candidate branch: `feature/optimize-workflow` (squashed on `65ec4da`)
- Release readiness verdict: **NO-GO (Blocked)** — missing live Codex native rerun on cutover candidate and missing Claude Code CLI install/discovery evidence.

## Artifacts

- [Plan](plan.md)
- [Checklist](todo.md)
- [Run journal](workflow.md)
- [Workflow evaluation](../../evals/workflow/README.md)

## Deterministic Gates (Post-Cutover Candidate)

Environment: Linux, Node.js `v24.22.0`, Python 3, Bash + `jq`.

| Check | Result | Observed output |
|-------|--------|-----------------|
| `node scripts/validate-skills.js` | PASS | 26 skills and 6 personas checked — 0 error(s), 0 warning(s) |
| `node scripts/validate-versions.js` | PASS | All plugin manifests use version `0.7.0` |
| `node scripts/validate-reference-links.js` | PASS | 26 skills checked — 0 error(s) |
| `node scripts/sync-shared-references.js --check` | PASS | 20 shared-reference copies match |
| `node scripts/sync-codex-agents.js --check` | PASS | 6 Codex agent files match |
| Codex TOML parse (`python3 tomllib`) | PASS | 6 Codex agent TOML files parsed |
| JSON manifest parse (`python3 json`) | PASS | 5 plugin/marketplace JSON files valid |
| `node scripts/validate-artifact-paths.js` | PASS | 8 files checked — 0 error(s) |
| `node --test scripts/*-test.js scripts/lib/*-test.js` | PASS | 417 passed, 0 failed |
| `node scripts/run-evals.js --min-rank1 95` | PASS | 170 checks passed; rank-1 rate `100%` (112/112) |
| `bash hooks/session-start-test.sh` | PASS | `session-start JSON payload OK` |
| `bash hooks/sdd-cache-test.sh` | PASS | 66 passed, 0 failed |
| `bash hooks/simplify-ignore-test.sh` | PASS | 77 passed, 0 failed |

## Cross-Host Verification Matrix

| Host / version | Scope checked | Result | Evidence and blockers |
|----------------|---------------|--------|-----------------------|
| Antigravity CLI `1.5.31` | Manifest validation, isolated clean install, upgrade from pre-cutover wrapper snapshot, discovery, headless execution | PARTIAL / BLOCKED | `agy plugin validate . --json` passed with 26 skills, 6 agents, 0 `commands` warnings (1 expected `AGENTS.md` warning). Isolated `HOME` `agy plugin install` clean install and upgrade over the pre-cutover wrapper snapshot replaced the old installation with 26 skills, 6 agents, and no `commands/` or `.claude/commands/`. `agy agents` listed all 6 agents. Headless `agy -p` failed to complete because `Bash` permission was auto-denied (`denied_actions: [{"action":"command","display_name":"Bash"}]`). |
| OpenAI Codex CLI `0.177.4` | Native `engineering-leader` start/resume, `WF-03` archive discovery, plugin install | UNVERIFIED / BLOCKED | `codex exec` returned usage limit (`Dec 16th, 2026 12:34 AM`); `codex plugin list` hung/was cancelled. Native workflow cases from the cutover candidate were not run. |
| Claude Code (`claude`) | `claude plugin validate .`, `claude plugin install`, skill/agent discovery | UNVERIFIED / BLOCKED | `claude` CLI is not installed in this environment (`which claude` not found). |

## Rollback Reference

- **Baseline (`origin/main`):** `65ec4da`
- **Rollback steps:**
  1. Revert the squashed `feature/optimize-workflow` commit (or reset to `65ec4da`, which retains the pre-workflow baseline, `.claude/commands/`, `commands/`, and `scripts/validate-commands*`).
  2. If retaining the managed workflow without wrapper removal, restore `.claude/commands/`, `commands/`, `.claude-plugin/plugin.json` `"commands"` registration, and `scripts/validate-commands*` + CI parity/TOML steps from git history before re-evaluating release readiness.

## Process Improvement Follow-Up

- **Finding:** Host CLI availability (`claude` absent) and live model quota (`codex` limit until 00:34 AM) blocked Checkpoint B/C host verification after Task 5 deterministic checks already passed.
- **Follow-up:** Run host CLI presence and quota preflight before starting a cross-host cutover phase, and add isolated clean-install/upgrade checks to CI or release checklists for every supported host CLI.
- **Next recheck:** Re-run `evals/workflow/README.md` native Codex cases (`WF-01`–`WF-07`, including archive-only vs active-plus-archive `WF-03`), Claude Code `claude plugin validate .` + `claude plugin install` + discovery, and interactive Antigravity skill/leader verification before lifting the **NO-GO** release block.
