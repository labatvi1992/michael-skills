# Spec: OpenAI Codex Support — V1

> Archived from `65ec4da:SPEC.md`. Links and source paths use archive locations where applicable.

## Objective

Extend `michael-skills` (`labatvi1992/michael-skills`) to officially support **OpenAI Codex** (Codex CLI and Codex App) as a third first-class platform alongside **Claude Code** and **Antigravity**.

Codex users should be able to install `michael-skills` natively as a Codex plugin/marketplace package, discover and invoke all 26 lifecycle skills (`$engineering-*`), delegate reviews/audits to all 5 specialist personas via `.codex/agents/*.toml`, and follow clear Codex-specific setup and command-mapping documentation — while keeping `skills/*/SKILL.md` and `agents/*.md` as portable single sources of truth enforced by CI.

## Tech Stack

- **Skills & Personas:** Vendor-neutral Markdown + YAML frontmatter (`skills/*/SKILL.md`, `agents/*.md`) conforming to the [Agent Skills specification](https://agentskills.io)
- **Codex Packaging:** `.codex-plugin/plugin.json` and `.agents/plugins/marketplace.json` (JSON)
- **Codex Subagents:** `.codex/agents/*.toml` (TOML, generated from `agents/*.md`; `sandbox_mode` is intentionally omitted so subagents inherit the parent Codex session sandbox across all Codex CLI versions)
- **Tooling & Tests:** Zero-dependency Node.js (`v24`, `node:test`, `node:assert/strict`) for validators, sync scripts, and unit tests; Python 3 (`tomllib`, Python 3.11+) for TOML parsing in CI; Bash + `jq` for existing hook tests
- **CI:** GitHub Actions (`.github/workflows/test-plugin-install.yml` across `ubuntu-latest`, `macos-latest`, `windows-latest`)

## Commands

```bash
# Tier 1 structural validation (skills + personas)
node scripts/validate-skills.js

# Plugin manifest version & Codex manifest validation
node scripts/validate-versions.js

# Codex subagent TOML generation & CI parity check
node scripts/sync-codex-agents.js
node scripts/sync-codex-agents.js --check

# Command parity and artifact-path validation
node scripts/validate-commands.js
node scripts/validate-artifact-paths.js

# Reference links and shared-reference copies
node scripts/validate-reference-links.js
node scripts/sync-shared-references.js --check

# Unit tests for validators, sync scripts, and eval runner
node --test scripts/*-test.js scripts/lib/*-test.js

# Tier 2 trigger & routing evals
node scripts/run-evals.js --min-rank1 95

# TOML validation across Antigravity commands and Codex subagents
python3 -c "import glob, sys, tomllib; files = sorted(glob.glob('commands/*.toml') + glob.glob('.codex/agents/*.toml')); [tomllib.load(open(p, 'rb')) for p in files]; print(f'{len(files)} TOML files parsed')"

# Hook regression tests
bash hooks/session-start-test.sh && bash hooks/sdd-cache-test.sh && bash hooks/simplify-ignore-test.sh
```

## Project Structure

New and updated repository surfaces for Codex support:

```text
.codex-plugin/
  plugin.json                         # Codex plugin manifest (points skills -> ./skills/)
.agents/
  plugins/
    marketplace.json                  # Codex local/repo marketplace catalog (points -> ./)
.codex/
  agents/                             # Generated TOML subagent adapters (from agents/*.md)
    engineering-accessibility-auditor.toml
    engineering-code-reviewer.toml
    engineering-security-auditor.toml
    engineering-test-specialist.toml
    engineering-web-performance-auditor.toml
scripts/
  sync-codex-agents.js                # Generator + --check parity validator for .codex/agents/*.toml
  sync-codex-agents-test.js           # Unit tests for sync-codex-agents.js
  validate-versions.js                # Extended to validate .codex-plugin/plugin.json & .agents/plugins/marketplace.json
  validate-versions-test.js           # Extended unit tests for Codex manifests
docs/
  codex-setup.md                      # Codex plugin install, $skill mapping, subagents, hooks note
  getting-started.md                  # Updated for Claude Code, Antigravity, and Codex
  adoption-guide.md                   # Updated for Claude Code, Antigravity, and Codex
  agents.md                           # Updated with Codex .codex/agents/*.toml interop
  advanced-per-agent-configuration.md # Updated with Codex configuration & generator guidance
  comparison.md                       # Updated tooling reach & summary
  developer-onboarding.md             # Updated layer table & verification loop
README.md                             # Added Codex Quick Start, Project Structure row, platform refs
CONTRIBUTING.md                       # Updated Supported Platforms policy (3 platforms) & repo-scoped notes
AGENTS.md                             # Updated supported platforms & Codex adapter layout
CLAUDE.md                             # Updated supported platforms & Codex adapter layout
.claude-plugin/plugin.json            # Updated description for Claude Code, Antigravity, and Codex
.claude-plugin/marketplace.json       # Updated description for Claude Code, Antigravity, and Codex
skills/engineering-context-prepare/SKILL.md # Note AGENTS.md applies to both Antigravity and Codex
hooks/session-start.sh                # Comment update reflecting native skill routing across all 3 platforms
.github/workflows/test-plugin-install.yml # Added Codex manifest, TOML, and sync-codex-agents --check checks
```

## Code Style

Zero-dependency CommonJS Node.js (`'use strict'`), using `node:fs`, `node:path`, `node:test`, and `node:assert/strict`, matching existing generators such as `scripts/sync-shared-references.js` and `scripts/validate-versions.js`.

```js
#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { parseFrontmatter, stripFencedCodeBlocks } = require('./lib/skill-lint');

function renderCodexAgentToml({ name, description, body }) {
  // Escape TOML basic/multiline string delimiters deterministically
  return [
    '# Generated from agents/' + name + '.md by scripts/sync-codex-agents.js — do not edit by hand.',
    `name = ${JSON.stringify(name)}`,
    `description = ${JSON.stringify(description)}`,
    `developer_instructions = '''\n${body.trim()}\n'''`,
    '',
  ].join('\n');
}
```

Key conventions:
- Generated files must be deterministic (sorted file traversal, LF line endings, trailing newline) and have a `--check` mode for CI.
- No external npm dependencies (`package.json` stays absent).
- Cross-platform path handling (`path.join`, POSIX-normalized output in error messages, tested on Ubuntu, macOS, and Windows in CI).
- Keep all repository docs, skills, personas, and manifests in English (per `CONTRIBUTING.md`).

## Testing Strategy

- **Unit tests (`node --test`):**
  - `scripts/sync-codex-agents-test.js`: Verify TOML generation from `agents/*.md` fixtures, proper escaping of quotes/backslashes/triple-quotes in `description` and `developer_instructions`, `--check` pass on clean sync, `--check` non-zero exit on missing/stale/orphan `.codex/agents/*.toml`, and safe handling of edge cases.
  - `scripts/validate-versions-test.js`: Verify version parity checks cover `.codex-plugin/plugin.json` and structural validation of `.agents/plugins/marketplace.json` (missing, malformed, mismatched version, invalid plugin entry).
- **CI integration checks (`.github/workflows/test-plugin-install.yml`):**
  - `node scripts/validate-versions.js`
  - `node scripts/sync-codex-agents.js --check`
  - Python `tomllib` parse + required key assertions (`name`, `description`, `developer_instructions` as non-empty strings) for every `.codex/agents/*.toml`
  - JSON validation of `.codex-plugin/plugin.json` (required `name`, `version`, `description`, `skills` pointing to existing `./skills/` directory; `interface.shortDescription` ≤ 30 chars if present; any relative paths resolve) and `.agents/plugins/marketplace.json` (`name`, `plugins[]` referencing `michael-skills` and `./`)
  - Existing `validate-skills.js`, `validate-commands.js`, `validate-artifact-paths.js`, `validate-reference-links.js`, `sync-shared-references.js --check`, `run-evals.js --min-rank1 95`, and `claude plugin validate .` must remain green across all OS matrix runners.

## Boundaries

- **Always:**
  - Keep `skills/*/SKILL.md` frontmatter strictly limited to the 6 Agent Skills specification fields (`name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`).
  - Keep `agents/*.md` as the single source of truth for personas; never edit `.codex/agents/*.toml` manually without regenerating via `scripts/sync-codex-agents.js`.
  - Keep `plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, and `.codex-plugin/plugin.json` on the exact same semantic version (`0.7.0`).
  - Keep all skills, personas, docs, and generated TOML files in English.
  - Preserve `validate-artifact-paths.js`, `validate-commands.js`, and `claude plugin validate .` compatibility.
- **Ask first:**
  - Adding any new npm dependencies or introducing a `package.json`.
  - Changing `skills/*/SKILL.md` descriptions in ways that could shift Tier-2 routing scores.
  - Adding new wrapper skills under `skills/` (explicitly out of scope for V1).
  - Moving `skills/` out of the repo root (e.g., into `plugins/michael-skills/`), which would break existing Claude Code and Antigravity install paths.
- **Never:**
  - Create legacy Codex custom prompts (`~/.codex/prompts/*.md` or a repo `prompts/` directory — deprecated/removed in Codex CLI ≥ 0.117.0).
  - Create duplicate copies of `skills/` under `.agents/skills/` or symlinks (symlinks break Git for Windows checkouts; Codex plugin manifest `"skills": "./skills/"` is the chosen distribution path).
  - Add `.codex/hooks.json` or Codex-specific hook workarounds in V1 (hooks stay Claude-optional and documented as such).
  - Instruct users to copy this repository's root `AGENTS.md` or `CLAUDE.md` into their own projects.
  - Modify `scripts/run-evals.js` Tier-3 `claude` CLI execution path.

## Success Criteria

1. `.codex-plugin/plugin.json` and `.agents/plugins/marketplace.json` exist, pass schema/path/version validation in `validate-versions.js` and CI, and keep `claude plugin validate .` passing.
2. `.codex/agents/*.toml` contains valid, parsed TOML definitions for all 5 personas in `agents/*.md`, generated deterministically by `scripts/sync-codex-agents.js`, and `node scripts/sync-codex-agents.js --check` passes.
3. No legacy Codex custom prompts (`prompts/`) or `.agents/skills/` duplicates exist; `docs/codex-setup.md` provides complete Codex Plugin/Marketplace installation instructions, a 10-command `$engineering-*` invocation mapping table (covering `/spec`..`/a11y`, `/build auto`, and `/ship` parallel subagent fan-out), `.codex/agents/*.toml` usage, and the hooks compatibility note.
4. `CONTRIBUTING.md`, `README.md`, `AGENTS.md`, `CLAUDE.md`, `.claude-plugin/*.json`, `skills/engineering-context-prepare/SKILL.md`, and `docs/*` consistently reflect three supported platforms (Claude Code, Antigravity, Codex).
5. All existing and new validators, unit tests (`node --test`), Tier-2 evals (`node scripts/run-evals.js --min-rank1 95`), TOML parsing, and hook tests exit 0 without warnings or skipped assertions.

## Out of Scope (Deferred)

- Direct non-plugin `.agents/skills/` or `~/.agents/skills/` installation workflows and symlinks (V1 targets Codex Plugin/Marketplace only).
- Thin command-alias wrapper skills (`$spec`, `$plan`, `$build`, `$ship`, etc.) under `skills/` (deferred to V2 if `$engineering-*` direct invocation proves too verbose; would require Tier-2 collision management).
- Codex lifecycle hooks adapter (`.codex/hooks.json`) for `session-start`, `sdd-cache`, and `simplify-ignore` (Codex hook payloads and tool names differ from Claude Code; deferred to V2).
- `codex exec` executor support for Tier-3 behavioral evals in `scripts/run-evals.js` (Tier-3 stays on `claude` CLI in V1).
- Per-skill `agents/openai.yaml` interface/MCP metadata inside `skills/<name>/` (no skills currently require MCP wiring via `openai.yaml`).

## Open Questions

None — resolved by human confirmation:
1. Omit `sandbox_mode` in all 5 `.codex/agents/*.toml` files so subagents inherit the parent session sandbox policy across all Codex CLI versions.
2. Keep `skills/` at repo root, use `"source": { "source": "local", "path": "./" }` in `.agents/plugins/marketplace.json`, and document `Codex CLI >= v0.142.0` as the minimum version requirement in `docs/codex-setup.md`.
