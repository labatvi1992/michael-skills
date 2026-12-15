# Using michael-skills with OpenAI Codex

The `michael-skills` package ships native **OpenAI Codex** plugin and marketplace manifests (`.codex-plugin/plugin.json` and `.agents/plugins/marketplace.json`) alongside an on-demand custom subagent generator (`scripts/sync-agents.js`), giving Codex CLI and Codex App access to all 26 lifecycle skills and 6 workflow/review personas without keeping duplicate TOML copies in Git.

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

Use `engineering-leader` for a managed change and invoke a `$engineering-*` skill for focused work. For example, `$engineering-spec-driven-development` prepares a spec, `$engineering-test-driven-development` guides a bug fix, and `$engineering-code-review-and-quality` reviews a change. For release readiness, ask the primary session to use `$engineering-shipping-and-launch` against the checked revision.

For targeted audits, ask the primary session to invoke `engineering-web-performance-auditor` or `engineering-accessibility-auditor`. The latter pairs with `$engineering-accessibility` for remediation. [Wrapper migration guide](getting-started.md#migrate-from-slash-command-wrappers)

---

## Skills & Discovery

Codex loads only each skill's `name` and `description` from `skills/*/SKILL.md` at session start and pulls in the full `SKILL.md` body and `references/` on demand:

- **Implicit activation:** Describing a task ("write a spec for billing", "review this diff for security issues", "debug this failing test") routes to the matching skill from its `description`.
- **Explicit activation:** Mention `$<skill-name>` (for example `$engineering-test-driven-development`) to force a specific workflow.

---

## Specialized Agent Personas (`.codex/agents/*.toml`)

The repository keeps `agents/*.md` as the sole tracked source of truth (Claude Code and Antigravity plugins consume `agents/*.md` directly). Because Codex requires TOML custom subagents and `.codex-plugin/plugin.json` distributes `./skills/` only, `.codex/agents/` is gitignored and generated on demand with `node scripts/sync-agents.js` for:

- `engineering-code-reviewer.toml`
- `engineering-leader.toml`
- `engineering-security-auditor.toml`
- `engineering-test-specialist.toml`
- `engineering-web-performance-auditor.toml`
- `engineering-accessibility-auditor.toml`

Key design details:
- **Trusted workspace required:** Codex loads project-local `.codex/agents/*.toml` roles only when the project directory is marked trusted in your Codex config (`trust_level = "trusted"`).
- **Parent sandbox inheritance:** Generated `.toml` profiles omit `sandbox_mode` so each subagent inherits the active Codex session's sandbox and approval policy.
- **On-demand generation:** Never edit generated `.toml` copies by hand or commit them to Git. Inside a checkout of this repo, run `node scripts/sync-agents.js` to populate local `.codex/agents/*.toml` (gitignored).
- **Using personas outside this checkout:** Install the TOML subagents directly into your global Codex directory or another repository without overwriting your existing custom agents:
  ```bash
  node scripts/sync-agents.js --out ~/.codex/agents
  # Or target a specific project:
  node scripts/sync-agents.js --out /path/to/your-project/.codex/agents
  ```

### Managed Workflow

For native dispatch, ask the primary Codex session to delegate to the custom subagent `engineering-leader` and wait for its handoff. Use the generated profile from a trusted checkout or your agent directory. Provide the pack's `scripts/workflow-journal.js` path if it lives outside the target checkout. [OpenAI's custom agent documentation](https://learn.chatgpt.com/docs/agent-configuration/subagents#custom-agents)

To start, give the subagent the task name. When it pauses for approval, approve the identified artifact revision in the primary session. To continue in a new session, delegate a resume using the full run ID and relay the exact approval. Both managed runs and direct `$engineering-spec-driven-development` / `$engineering-planning-and-task-breakdown` invocations keep all artifacts (`changelogs/<yyyymmdd>-<task-name>/spec.md`, `changelogs/<yyyymmdd>-<task-name>/plan.md`, `changelogs/<yyyymmdd>-<task-name>/todo.md`, and `changelogs/<yyyymmdd>-<task-name>/workflow.md`) in the same flat run directory. In a session without custom persona dispatch, ask the primary session to apply `agents/engineering-leader.md` directly. [Start and resume examples](getting-started.md#managed-workflow)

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
node scripts/sync-agents.js --verify
python3 -c "import glob, os, subprocess, tempfile, tomllib
with tempfile.TemporaryDirectory() as d:
    subprocess.run(['node', 'scripts/sync-agents.js', '--out', d], check=True)
    files = sorted(glob.glob(os.path.join(d, '*.toml')))
    [tomllib.load(open(p, 'rb')) for p in files]
    print(f'{len(files)} TOML files OK')"
```
