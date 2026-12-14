# Implementation Plan: Rename `agent-skills` References to `michael-skills`

## Overview

Rename the plugin identifier and all internal package/namespace/documentation references from `agent-skills` to `michael-skills` across manifests, Claude Code slash commands, hooks, test/eval scripts, CI workflows, and documentation, while preserving external URLs, third-party standard names (`Agent Skills specification`), and unrelated historical test fixture names.

## Architecture Decisions

- **Preserve external URLs and third-party standard names:** The external LinkedIn article URL and title (`"Superpowers vs Agent-Skills: Faster Shipping, Safer Reasoning"`) in `README.md` and `docs/comparison.md`, plus references to the open [Agent Skills specification](https://agentskills.io) (`Agent Skills spec`, `Agent Skills specification`) and Codex's Agent Skills concept, stay verbatim so no external links break or misattribute third-party terms.
- **Align plugin name and display name (`michael-skills` / `Michael Skills`):** Updating `"name"` in `plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.codex-plugin/plugin.json`, and `.agents/plugins/marketplace.json` to `"michael-skills"` (and `"displayName"` / project headings from `"Agent Skills"` to `"Michael Skills"`) makes Claude Code, Antigravity, and Codex naming consistent (`michael-skills@michael-skills`, `/michael-skills:...`, `michael-skills:engineering-*`).
- **Update validators and tests together via TDD (bottom-up):** Update `scripts/validate-versions-test.js`, `scripts/validate-versions.js`, `hooks/session-start-test.sh`, and `hooks/session-start.sh` in matched slices so every increment leaves CI checks green.
- **Rename internal fixtures and historical spec references too:** Rename `evals/fixtures/using-agent-skills` → `evals/fixtures/using-michael-skills` (along with `evals/cases/engineering-skill-discovery.json` and `scripts/validate-reference-links-test.js`) and update `agent-skills` → `michael-skills` in `SPEC.md`.

## Scope Classification

| Category | Action | Files |
|---|---|---|
| Codex & root manifests + version validator | Rename `agent-skills` / `Agent Skills` → `michael-skills` / `Michael Skills` | `.agents/plugins/marketplace.json`, `scripts/validate-versions.js`, `scripts/validate-versions-test.js`, `plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.codex-plugin/plugin.json` |
| CI plugin install check | Rename selector to `michael-skills@michael-skills` | `.github/workflows/test-plugin-install.yml` |
| Claude Code slash commands & validator comment | Rename `agent-skills:` prefix → `michael-skills:` | `.claude/commands/{a11y,build,code-simplify,constraints,plan,review,ship,spec,test}.md`, `scripts/validate-commands.js` |
| Hooks & hook test | Rename `agent-skills` prefix/payload → `michael-skills` | `hooks/session-start.sh`, `hooks/session-start-test.sh`, `hooks/SDD-CACHE.md` |
| Eval & test prefixes + `using-agent-skills` fixture | Rename `'agent-skills-...'` → `'michael-skills-...'` and `using-agent-skills` → `using-michael-skills` | `scripts/run-evals.js`, `scripts/run-evals-test.js`, `scripts/sync-codex-agents-test.js`, `scripts/sync-shared-references-test.js`, `scripts/validate-commands-test.js`, `scripts/floor-guard-reference-test.js`, `scripts/quality-gate-test.js`, `scripts/validate-artifact-paths-test.js`, `scripts/validate-reference-links-test.js`, `evals/cases/engineering-skill-discovery.json`, `evals/fixtures/using-michael-skills/` |
| Docs, skills, policy & spec | Rename project/package/display references → `michael-skills` / `Michael Skills` | `README.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `skills/engineering-skill-discovery/SKILL.md`, `SPEC.md`, `docs/antigravity-setup.md`, `docs/codex-setup.md`, `docs/getting-started.md`, `docs/adoption-guide.md`, `docs/comparison.md`, `docs/developer-onboarding.md`, `docs/skill-anatomy.md` |
| Excluded (external only) | Do not rename | External LinkedIn URL/title (`README.md`, `docs/comparison.md`), `Agent Skills specification` (`agentskills.io` / `skill-lint*`), Codex `Agent Skills` feature name (`docs/codex-setup.md`) |

## Task List

### Phase 1: Manifests, Validators, and CI

- [x] Task 1: Update `.agents/plugins/marketplace.json`, `scripts/validate-versions.js`, and `scripts/validate-versions-test.js`
- [x] Task 2: Update `plugin.json`, `.claude-plugin/*.json`, `.codex-plugin/plugin.json`, and CI install step

### Checkpoint: Manifests & Packaging
- [x] `node scripts/validate-versions.js` and `node --test scripts/validate-versions-test.js` pass
- [x] `agy plugin validate .` passes and isolated `codex plugin` + `agy plugin` installs load `michael-skills`

### Phase 2: Commands, Hooks, and Test Helpers

- [x] Task 3: Update Claude slash commands (`a11y`, `build`, `code-simplify`, `constraints`, `plan`) to `michael-skills:`
- [x] Task 4: Update remaining Claude slash commands (`review`, `ship`, `spec`, `test`) and `scripts/validate-commands.js`
- [x] Task 5: Update `hooks/session-start.sh`, `hooks/session-start-test.sh`, and `hooks/SDD-CACHE.md`

### Checkpoint: Runtime Commands & Hooks
- [x] `node scripts/validate-commands.js`, `node scripts/validate-artifact-paths.js`, and hook regression tests pass

### Phase 3: Scripts, Fixtures, and Documentation

- [x] Task 6: Update eval runner and sync/command test prefixes to `michael-skills-`
- [x] Task 7: Update remaining script test prefixes and `using-agent-skills` fixture to `michael-skills`
- [x] Task 8: Update `README.md`, `CLAUDE.md`, `CONTRIBUTING.md`, setup guides, and `docs/getting-started.md`
- [x] Task 9: Update remaining docs, `engineering-skill-discovery`, and `SPEC.md`

### Checkpoint: Complete
- [x] Residual `rg --hidden -i "agent-skills" --glob '!.git/**'` audit shows only external LinkedIn URL/title (`README.md`, `docs/comparison.md`)
- [x] All validators, unit tests (`node --test`), Tier-2 evals, hook tests, markdown link check, `agy plugin validate .` / isolated install, and isolated `codex` install pass

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Plugin name matching marketplace name (`michael-skills@michael-skills`) causes unexpected conflict in Claude Code, Antigravity, or Codex CLI | High | Test `agy plugin validate .`, isolated `agy plugin install .`, and isolated `codex plugin marketplace add .` + `codex plugin add michael-skills@michael-skills` immediately at Checkpoint 1 |
| Blind global replacement corrupts the external LinkedIn URL/title in `README.md` and `docs/comparison.md` or `Agent Skills specification` | Medium | Explicitly preserve external URLs/titles and `Agent Skills specification` (`agentskills.io`) and verify link integrity at the final checkpoint |
| Changing `hooks/session-start.sh` or `skills/engineering-skill-discovery/SKILL.md` breaks CI hook payload test | Low | Update `hooks/session-start-test.sh` first (RED → GREEN) in Task 5 and re-run `bash hooks/session-start-test.sh` after Task 9 |
| Changing `scripts/validate-versions.js` breaks `.agents/plugins/marketplace.json` validation during transition | Medium | Update `validate-versions-test.js`, `validate-versions.js`, and `.agents/plugins/marketplace.json` together in Task 1 |

## Open Questions

None — resolved by user confirmation to rename all project/display/fixture references as well.
