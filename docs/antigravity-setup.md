# Using michael-skills with Antigravity CLI (agy)

The `michael-skills` package can be installed as a native plugin in the Antigravity CLI (`agy`), giving the agent access to structured workflows and personas.

## Setup

### Native Plugin Installation (Recommended)

Antigravity CLI has a first-class [plugin system](https://www.agy.dev/docs/plugins/) that registers skills and agents.

**Install from the remote repository:**

```bash
agy plugin install https://github.com/labatvi1992/michael-skills.git
```

**Install from a local clone:**

1. Clone the repository:
   ```bash
   git clone https://github.com/labatvi1992/michael-skills.git
   ```
2. Install the plugin using `agy`:
   ```bash
   agy plugin install /path/to/michael-skills
   ```

This will validate the plugin and install it into your global Antigravity configuration directory (`~/.gemini/config/plugins/michael-skills/`).

> **Note:** on current agy releases the plugin lands under `~/.gemini/config/plugins/`, not the legacy `~/.gemini/antigravity-cli/plugins/` path used by older versions. If you don't see the plugin at the legacy path, check `~/.gemini/config/plugins/michael-skills/` first.

Once installed, verify the active plugin:
```bash
agy plugin list
```

---

## Lifecycle Workflows

Start or resume a [managed run](#managed-workflow) for a change that spans multiple phases. For a single phase, invoke a namespaced skill such as `/michael-skills:engineering-spec-driven-development`, `/michael-skills:engineering-test-driven-development`, or `/michael-skills:engineering-shipping-and-launch`. Select the relevant persona for a focused review or audit. The built-in `/planning` control still selects the host's planning mode. [Wrapper migration guide](getting-started.md#migrate-from-slash-command-wrappers)

---

## Skills & Discovery

Antigravity automatically discovers skills inside the plugin's `skills/` directory. 
* Antigravity matches user tasks and intents to relevant skills on-demand.
* If a task matches a skill, the agent will load the skill and prompt you for permission before executing.

---

## Verification & Validation

To validate that your local plugin is correctly structured and contains all skills, run:
```bash
agy plugin validate /path/to/michael-skills
```

Start a fresh session and type `/michael-skills:` to inspect the namespaced skill catalog. Run `agy agents` to check persona discovery.

---

## How It Works

### 1. On-Demand Skill Activation
Antigravity CLI automatically discovers the `SKILL.md` files located in the `skills/` directory of the installed plugin. Using the trigger descriptions in each skill's frontmatter, the agent will dynamically activate the appropriate workflow when it detects matching developer intent.

For example, when you ask the agent to:
- **Design a new system** &rarr; It will suggest/activate `engineering-spec-driven-development`.
- **Implement a feature** &rarr; It will activate `engineering-incremental-implementation` and `engineering-test-driven-development`.
- **Fix a bug** &rarr; It will activate `engineering-debugging-and-error-recovery`.

### 2. Specialized Agent Personas
The plugin registers reusable subagent definitions from the `agents/` directory:
- `engineering-code-reviewer.md`
- `engineering-leader.md`
- `engineering-security-auditor.md`
- `engineering-test-specialist.md`

You can invoke these personas directly within your session or when delegating tasks using subagents.

### Managed Workflow

Check `agy agents` for `engineering-leader` after installing the pack. Ask the primary session to start or resume the workflow with that persona. Both managed runs and direct skill calls store run artifacts together under `changelogs/<yyyymmdd>-<task-name>/` (`changelogs/<yyyymmdd>-<task-name>/spec.md`, `changelogs/<yyyymmdd>-<task-name>/plan.md`, `changelogs/<yyyymmdd>-<task-name>/todo.md`, and `changelogs/<yyyymmdd>-<task-name>/workflow.md`). Provide the absolute path to `scripts/workflow-journal.js` from your pack checkout if the installed persona cannot locate the helper. If persona dispatch is unavailable, give the primary session `agents/engineering-leader.md` and ask it to apply the workflow directly. [Start and resume examples](getting-started.md#managed-workflow)

---

## Configuration & Customization

### Project-Specific Enforcements (`AGENTS.md`)
To enforce strict skill compliance (e.g. requiring a spec or plan before writing code), create a project-specific `AGENTS.md` in the root of your workspace. Describe your project's conventions, test commands, and required skill workflows there.

This repository's root `AGENTS.md` and `CLAUDE.md` configure agents contributing to Michael Skills itself. Do not copy or link them into your project or global agent configuration; the reusable assets are the skills in `skills/`. See [Repo-scoped files](../CONTRIBUTING.md#repo-scoped-files).

### Sandbox Mode
If you want to run skills or scripts with limited terminal permissions (for safety when running third-party validation tests), launch the CLI with:

```bash
agy --sandbox
```

---

## Usage Tips

1. **Keep plugins up-to-date:** You can update the CLI or check for newer plugin versions using:
   ```bash
   agy update
   ```
2. **Review before execution:** When agents execute complex refactoring tasks using these skills, use `Ctrl+r` to enter the **Artifact Review** screen to review, edit, or approve code before it is committed.
3. **Control permissions:** You can use the `--dangerously-skip-permissions` flag only in trusted local projects where you want to bypass manual tool approval prompts.
