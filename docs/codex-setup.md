# Using michael-skills with OpenAI Codex

The `michael-skills` package ships native **OpenAI Codex** plugin and marketplace manifests (`.codex-plugin/plugin.json` and `.agents/plugins/marketplace.json`) alongside generated custom subagent definitions (`.codex/agents/*.toml`), giving Codex CLI and Codex App access to all 26 lifecycle skills and 5 review personas.

## Requirements

- **Codex CLI `>= v0.142.0`** (or a Codex App release with matching repo-root plugin support). Because `skills/` stays at the repository root alongside Claude Code and Antigravity, `.agents/plugins/marketplace.json` registers the plugin with `"source": { "source": "local", "path": "./" }`. Earlier Codex CLI releases rejected `"./"` as a local plugin source path.

## Setup

### Codex Plugin & Marketplace Installation (Recommended)

This repository includes both `.codex-plugin/plugin.json` (pointing `"skills": "./skills/"`) and `.agents/plugins/marketplace.json` (registering `michael-skills` inside the `michael-skills` marketplace).

**Install from GitHub:**

```bash
codex plugin marketplace add labatvi1992/michael-skills
codex plugin add michael-skills@michael-skills
```

**Install from a local clone:**

1. Clone the repository:
   ```bash
   git clone https://github.com/labatvi1992/michael-skills.git
   ```
2. Add the local marketplace and install `michael-skills`:
   ```bash
   codex plugin marketplace add ./michael-skills
   codex plugin add michael-skills@michael-skills
   ```
   Or interactively via `/plugins` in Codex CLI / **Plugins** in the Codex App sidebar.

> **Note:** Codex plugin installation is the supported V1 distribution path. Do not duplicate `skills/` under `.agents/skills/` or create symlinks (which break Git for Windows checkouts).

Once installed, verify with `codex plugin list`, then start a session and run `/skills` (or invoke `$engineering-spec-driven-development` / `michael-skills:engineering-spec-driven-development`) to confirm all 26 `engineering-*` skills are discoverable.

---

## Lifecycle Workflows and Skill Mapping

Codex CLI (`>= 0.117.0`) deprecated and removed personal custom prompts (`~/.codex/prompts/*.md`) in favor of **Agent Skills** (`$skill-name`). Accordingly, `michael-skills` does not ship legacy custom prompts or duplicate wrapper skills. Invoke the underlying `$engineering-*` skill directly — or let Codex route to it automatically from your request:

| Lifecycle command | Direct Codex invocation | Notes |
|-------------------|-------------------------|-------|
| `/spec` | `$engineering-spec-driven-development` | Writes `SPEC.md` (or `SPEC-<change>.md` delta spec) before code |
| `/constraints` | `$engineering-constraint-driven-development` | Defines and enforces the project's quality bar in `CONSTRAINTS.md` |
| `/plan` / `/planning` | `$engineering-planning-and-task-breakdown` | Breaks `SPEC.md` into `tasks/plan.md` and `tasks/todo.md` |
| `/build` | `$engineering-incremental-implementation` + `$engineering-test-driven-development` | Implement one verified vertical slice at a time; for `/build auto` behavior, ask Codex to generate/approve `tasks/plan.md` once and then execute every task test-driven with per-task commits |
| `/test` | `$engineering-test-driven-development` | Runs the red-green-refactor workflow (and Prove-It pattern for bug fixes) |
| `/review` | `$engineering-code-review-and-quality` | Runs the five-axis review workflow |
| `/code-simplify` | `$engineering-code-simplification` | Simplifies without changing behavior |
| `/ship` | `$engineering-shipping-and-launch` | Run pre-launch checklist and fan out `engineering-code-reviewer`, `engineering-security-auditor`, and `engineering-test-specialist` subagents in parallel before synthesizing Go/No-Go + rollback plan |
| `/webperf` | Spawn `engineering-web-performance-auditor` subagent | Performance audit (pair with `$engineering-performance-optimization` for fixes) |
| `/a11y` | `$engineering-accessibility` + spawn `engineering-accessibility-auditor` subagent | WCAG 2.2 AA audit and remediation |

---

## Skills & Discovery

Codex loads only each skill's `name` and `description` from `skills/*/SKILL.md` at session start and pulls in the full `SKILL.md` body and `references/` on demand:

- **Implicit activation:** Describing a task ("write a spec for billing", "review this diff for security issues", "debug this failing test") routes to the matching skill from its `description`.
- **Explicit activation:** Mention `$<skill-name>` (for example `$engineering-test-driven-development`) to force a specific workflow.

---

## Specialized Agent Personas (`.codex/agents/*.toml`)

The repository ships generated Codex custom subagent profiles in `.codex/agents/`, synced from the canonical Markdown definitions in `agents/`:

- `.codex/agents/engineering-code-reviewer.toml`
- `.codex/agents/engineering-security-auditor.toml`
- `.codex/agents/engineering-test-specialist.toml`
- `.codex/agents/engineering-web-performance-auditor.toml`
- `.codex/agents/engineering-accessibility-auditor.toml`

Key design details:
- **Trusted workspace required:** Codex loads project-local `.codex/agents/*.toml` roles only when the project directory is marked trusted in your Codex config (`trust_level = "trusted"`).
- **Parent sandbox inheritance:** All 5 `.toml` files intentionally omit `sandbox_mode` so each subagent inherits the active Codex session's sandbox and approval policy across all Codex CLI versions.
- **Single source of truth:** Never edit `.codex/agents/*.toml` by hand. Edit `agents/*.md` and regenerate with `node scripts/sync-codex-agents.js`.
- **Using personas outside this checkout:** Codex discovers project-local `.codex/agents/*.toml` when working inside a trusted repo that contains them; to make these 5 personas available across all your projects, copy `.codex/agents/*.toml` into `~/.codex/agents/`.

---

## Project Rules (`AGENTS.md`) and Hooks Compatibility

### Project Rules (`AGENTS.md`)

Codex reads `AGENTS.md` from your project root on every session. Create a concise `AGENTS.md` in your own project describing your tech stack, test/build commands, and boundaries (see `$engineering-context-prepare`).

This repository's root `AGENTS.md` configures contributors working on `michael-skills` itself. Do not copy or symlink it into your own projects; the reusable assets are the skills in `skills/`. See [Repo-scoped files](../CONTRIBUTING.md#repo-scoped-files).

### Lifecycle Hooks

The optional scripts under `hooks/` (`session-start.sh`, `sdd-cache-pre.sh`, `sdd-cache-post.sh`, `simplify-ignore.sh`) target Claude Code's hook envelope and tool names (`WebFetch`, `Read`, `Edit`, `Write`, `CLAUDE_PROJECT_DIR`). No `.codex/hooks.json` is wired in V1; Codex natively routes skills from `SKILL.md` descriptions without needing a session-start router hook.

---

## Verification & Validation (Contributors)

When contributing changes to Codex manifests or personas in this repo, run:

```bash
node scripts/validate-versions.js
node scripts/sync-codex-agents.js --check
python3 -c "import glob, tomllib; files = sorted(glob.glob('.codex/agents/*.toml')); [tomllib.load(open(p, 'rb')) for p in files]; print(f'{len(files)} TOML files OK')"
```
