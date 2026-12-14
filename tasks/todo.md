# Tasks: Rename `agent-skills` References to `michael-skills`

Source plan: `tasks/plan.md`

## Task 1: Update `.agents/plugins/marketplace.json`, `scripts/validate-versions.js`, and `scripts/validate-versions-test.js`

**Description:** Update `.agents/plugins/marketplace.json` plugin entry name from `"agent-skills"` to `"michael-skills"`, update `scripts/validate-versions-test.js` first (RED), and update `scripts/validate-versions.js` (GREEN) to enforce `"michael-skills"` in `.agents/plugins/marketplace.json`.

**Acceptance criteria:**
- [x] `.agents/plugins/marketplace.json` registers plugin `"name": "michael-skills"` with `"source": { "source": "local", "path": "./" }`
- [x] `scripts/validate-versions.js` validates `"michael-skills"` in `.agents/plugins/marketplace.json`
- [x] `scripts/validate-versions-test.js` tests pass and cover missing/invalid `"michael-skills"` entries

**Verification:**
- [x] Tests pass: `node --test scripts/validate-versions-test.js`
- [x] Validator passes: `node scripts/validate-versions.js`

**Dependencies:** None

**Files likely touched:**
- `.agents/plugins/marketplace.json`
- `scripts/validate-versions.js`
- `scripts/validate-versions-test.js`

**Estimated scope:** Small (3 files)

---

## Task 2: Update `plugin.json`, `.claude-plugin/*.json`, `.codex-plugin/plugin.json`, and CI install step

**Description:** Update the plugin `"name"` field from `"agent-skills"` to `"michael-skills"` in `plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, and `.codex-plugin/plugin.json`, and update the `test-install` job in `.github/workflows/test-plugin-install.yml` to install `michael-skills@michael-skills`.

**Acceptance criteria:**
- [x] All four plugin/marketplace manifest files use `"name": "michael-skills"` while preserving version `0.7.0`
- [x] `.github/workflows/test-plugin-install.yml` installs `michael-skills@michael-skills --scope user`
- [x] `agy plugin validate .` and isolated `codex plugin add michael-skills@michael-skills` succeed

**Verification:**
- [x] Validator passes: `node scripts/validate-versions.js`
- [x] Antigravity check: `agy plugin validate .` and isolated `agy plugin install .` succeed
- [x] Codex check: isolated `codex plugin marketplace add . && codex plugin add michael-skills@michael-skills --json` succeeds

**Dependencies:** Task 1

**Files likely touched:**
- `plugin.json`
- `.claude-plugin/plugin.json`
- `.claude-plugin/marketplace.json`
- `.codex-plugin/plugin.json`
- `.github/workflows/test-plugin-install.yml`

**Estimated scope:** Medium (5 files)

---

## Checkpoint: Manifests & Packaging (After Tasks 1–2)
- [x] `node scripts/validate-versions.js` and `node --test scripts/validate-versions-test.js` pass
- [x] `agy plugin validate .` passes with 0 errors
- [x] Isolated `codex` and `agy` installs succeed under plugin name `michael-skills`

---

## Task 3: Update Claude slash commands (`a11y`, `build`, `code-simplify`, `constraints`, `plan`) to `michael-skills:`

**Description:** Replace `agent-skills:` skill namespace prefixes with `michael-skills:` in the first five Claude Code slash-command files while preserving YAML frontmatter and artifact paths.

**Acceptance criteria:**
- [x] No `agent-skills` references remain in `.claude/commands/{a11y,build,code-simplify,constraints,plan}.md`
- [x] YAML frontmatter descriptions remain identical to their `commands/*.toml` counterparts

**Verification:**
- [x] Command parity passes: `node scripts/validate-commands.js`
- [x] Artifact paths pass: `node scripts/validate-artifact-paths.js`

**Dependencies:** Task 2

**Files likely touched:**
- `.claude/commands/a11y.md`
- `.claude/commands/build.md`
- `.claude/commands/code-simplify.md`
- `.claude/commands/constraints.md`
- `.claude/commands/plan.md`

**Estimated scope:** Medium (5 files)

---

## Task 4: Update remaining Claude slash commands (`review`, `ship`, `spec`, `test`) and `scripts/validate-commands.js`

**Description:** Replace `agent-skills:` skill namespace prefixes with `michael-skills:` in the remaining four Claude Code slash-command files and update the header comment in `scripts/validate-commands.js`.

**Acceptance criteria:**
- [x] No `agent-skills` references remain in `.claude/commands/*.md` or `scripts/validate-commands.js`
- [x] Command parity and artifact-path checks remain clean

**Verification:**
- [x] Command parity passes: `node scripts/validate-commands.js`
- [x] Artifact paths pass: `node scripts/validate-artifact-paths.js`

**Dependencies:** Task 3

**Files likely touched:**
- `.claude/commands/review.md`
- `.claude/commands/ship.md`
- `.claude/commands/spec.md`
- `.claude/commands/test.md`
- `scripts/validate-commands.js`

**Estimated scope:** Medium (5 files)

---

## Task 5: Update `hooks/session-start.sh`, `hooks/session-start-test.sh`, and `hooks/SDD-CACHE.md`

**Description:** Update `hooks/session-start-test.sh` first (RED) to expect `michael-skills loaded.` in `additionalContext`, update `hooks/session-start.sh` messages and comment (GREEN), and update the install-path example in `hooks/SDD-CACHE.md`.

**Acceptance criteria:**
- [x] `hooks/session-start.sh` emits `michael-skills` in its `SessionStart` context and fallback messages
- [x] `hooks/session-start-test.sh` asserts `michael-skills loaded.` and passes
- [x] `hooks/SDD-CACHE.md` uses `michael-skills` / `~/michael-skills` in the external-plugin example

**Verification:**
- [x] Hook tests pass: `bash hooks/session-start-test.sh && bash hooks/sdd-cache-test.sh`

**Dependencies:** Task 2

**Files likely touched:**
- `hooks/session-start.sh`
- `hooks/session-start-test.sh`
- `hooks/SDD-CACHE.md`

**Estimated scope:** Small (3 files)

---

## Checkpoint: Runtime Commands & Hooks (After Tasks 3–5)
- [x] `node scripts/validate-commands.js` passes
- [x] `node scripts/validate-artifact-paths.js` passes
- [x] `bash hooks/session-start-test.sh && bash hooks/sdd-cache-test.sh && bash hooks/simplify-ignore-test.sh` passes

---

## Task 6: Update eval runner and sync/command test prefixes to `michael-skills-`

**Description:** Update temp-directory prefixes and file-header comments from `agent-skills` to `michael-skills` in `scripts/run-evals.js`, `scripts/run-evals-test.js`, `scripts/sync-codex-agents-test.js`, `scripts/sync-shared-references-test.js`, and `scripts/validate-commands-test.js`.

**Acceptance criteria:**
- [x] No `agent-skills` references remain in these five script/test files
- [x] Tier-2 evals and updated unit tests pass

**Verification:**
- [x] Tests pass: `node --test scripts/run-evals-test.js scripts/sync-codex-agents-test.js scripts/sync-shared-references-test.js scripts/validate-commands-test.js`
- [x] Evals pass: `node scripts/run-evals.js --min-rank1 95`

**Dependencies:** Task 4

**Files likely touched:**
- `scripts/run-evals.js`
- `scripts/run-evals-test.js`
- `scripts/sync-codex-agents-test.js`
- `scripts/sync-shared-references-test.js`
- `scripts/validate-commands-test.js`

**Estimated scope:** Medium (5 files)

---

## Task 7: Update remaining script test prefixes and `using-agent-skills` fixture to `michael-skills`

**Description:** Update temp-directory prefixes from `agent-skills-` to `michael-skills-` in `scripts/floor-guard-reference-test.js`, `scripts/quality-gate-test.js`, `scripts/validate-artifact-paths-test.js`, and `scripts/validate-reference-links-test.js`, and rename `using-agent-skills` → `using-michael-skills` across `scripts/validate-reference-links-test.js`, `evals/cases/engineering-skill-discovery.json`, and `evals/fixtures/using-agent-skills/` → `evals/fixtures/using-michael-skills/`.

**Acceptance criteria:**
- [x] All temp-dir prefixes in `scripts/*-test.js` use `michael-skills-`
- [x] `evals/fixtures/using-michael-skills` exists and `evals/cases/engineering-skill-discovery.json` + `scripts/validate-reference-links-test.js` reference `using-michael-skills`

**Verification:**
- [x] Tests pass: `node --test scripts/floor-guard-reference-test.js scripts/quality-gate-test.js scripts/validate-artifact-paths-test.js scripts/validate-reference-links-test.js`
- [x] Evals pass: `node scripts/run-evals.js --min-rank1 95`

**Dependencies:** Task 6

**Files likely touched:**
- `scripts/floor-guard-reference-test.js`
- `scripts/quality-gate-test.js`
- `scripts/validate-artifact-paths-test.js`
- `scripts/validate-reference-links-test.js`
- `evals/cases/engineering-skill-discovery.json` + `evals/fixtures/using-michael-skills/`

**Estimated scope:** Medium (5 items)

---

## Task 8: Update `README.md`, `CLAUDE.md`, `CONTRIBUTING.md`, setup guides, and `docs/getting-started.md`

**Description:** Update `agent-skills` / `Agent Skills` project names, install commands, plugin paths (`~/.gemini/config/plugins/michael-skills/`), and slash-command prefixes (`/michael-skills:...`) to `michael-skills` / `Michael Skills` in `README.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `docs/antigravity-setup.md`, `docs/codex-setup.md`, and `docs/getting-started.md`. Keep external LinkedIn URLs and Codex's Agent Skills concept intact.

**Acceptance criteria:**
- [x] All setup commands, plugin paths, headings (`# Michael Skills`, `# Contributing to Michael Skills`), and namespaced skill examples use `michael-skills` / `Michael Skills`
- [x] External LinkedIn URL in `README.md` remains untouched
- [x] `node scripts/validate-artifact-paths.js` passes

**Verification:**
- [x] Artifact paths pass: `node scripts/validate-artifact-paths.js`
- [x] Manual check: verify markdown links resolve in all modified files

**Dependencies:** Task 5

**Files likely touched:**
- `README.md`
- `CLAUDE.md`
- `CONTRIBUTING.md`
- `docs/antigravity-setup.md`
- `docs/codex-setup.md`
- `docs/getting-started.md`

**Estimated scope:** Medium (6 files)

---

## Task 9: Update remaining docs, `engineering-skill-discovery`, and `SPEC.md`

**Description:** Replace `agent-skills` / `Agent Skills` project references with `michael-skills` / `Michael Skills` in `docs/adoption-guide.md`, `docs/comparison.md`, `docs/developer-onboarding.md`, `docs/skill-anatomy.md`, `skills/engineering-skill-discovery/SKILL.md`, and `SPEC.md`, preserving the external LinkedIn URL/article title in `docs/comparison.md` and `Agent Skills specification` (`agentskills.io`).

**Acceptance criteria:**
- [x] Project/package references across all updated docs, `engineering-skill-discovery`, and `SPEC.md` use `michael-skills` / `Michael Skills`
- [x] External LinkedIn URL, cited article title, and `Agent Skills specification` remain verbatim
- [x] `node scripts/validate-artifact-paths.js`, `node scripts/validate-skills.js`, and `bash hooks/session-start-test.sh` pass

**Verification:**
- [x] Validators pass: `node scripts/validate-artifact-paths.js && node scripts/validate-skills.js && bash hooks/session-start-test.sh`
- [x] Residual audit: `rg --hidden -i "agent-skills" --glob '!.git/**'` finds only external LinkedIn URL/title

**Dependencies:** Task 8

**Files likely touched:**
- `docs/adoption-guide.md`
- `docs/comparison.md`
- `docs/developer-onboarding.md`
- `docs/skill-anatomy.md`
- `skills/engineering-skill-discovery/SKILL.md`
- `SPEC.md`

**Estimated scope:** Medium (6 files)

---

## Checkpoint: Complete (After Tasks 6–9)
- [x] `node scripts/validate-skills.js` passes (0 errors, 0 warnings)
- [x] `node scripts/validate-versions.js` passes
- [x] `node scripts/validate-commands.js` passes
- [x] `node scripts/validate-artifact-paths.js` passes
- [x] `node scripts/validate-reference-links.js` passes
- [x] `node scripts/sync-shared-references.js --check` passes
- [x] `node scripts/sync-codex-agents.js --check` passes
- [x] `node --test scripts/*-test.js scripts/lib/*-test.js` passes
- [x] `node scripts/run-evals.js --min-rank1 95` passes
- [x] Hook tests pass (`session-start-test.sh`, `sdd-cache-test.sh`, `simplify-ignore-test.sh`)
- [x] `agy plugin validate .` and isolated `agy` + `codex` plugin installs succeed with `michael-skills`
- [x] Local markdown link check passes with 0 broken links
