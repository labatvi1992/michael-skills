# Using michael-skills with Antigravity CLI (agy)

The `michael-skills` package can be installed as a native plugin in the Antigravity CLI (`agy`), giving the agent access to structured workflows and personas.

## Setup

### Native Plugin Installation (Recommended)

Antigravity CLI has a first-class [plugin system](https://www.agy.dev/docs/plugins/) that registers skills and agents. The repository also carries legacy command TOMLs, but affected `agy` releases do not expose their converted wrappers; see [Lifecycle Workflows and Command Compatibility](#lifecycle-workflows-and-command-compatibility).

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

## Lifecycle Workflows and Command Compatibility

Use the native plugin skills directly while that importer limitation applies:

| Intended wrapper | Direct Antigravity invocation | Notes |
|------------------|-------------------------------|-------|
| `/spec` | `/michael-skills:engineering-spec-driven-development` | Writes a structured spec before code |
| `/constraints` | `/michael-skills:engineering-constraint-driven-development` | Defines and enforces the project's quality bar |
| `/planning` | `/michael-skills:engineering-planning-and-task-breakdown` | Antigravity's built-in `/planning` command is a separate plan-mode control |
| `/build` | `/michael-skills:engineering-incremental-implementation` | Also invoke `/michael-skills:engineering-test-driven-development`; wrapper-only `/build auto` orchestration is unavailable |
| `/test` | `/michael-skills:engineering-test-driven-development` | Runs the red-green-refactor workflow |
| `/review` | `/michael-skills:engineering-code-review-and-quality` | Runs the five-axis review workflow |
| `/code-simplify` | `/michael-skills:engineering-code-simplification` | Simplifies without changing behavior |
| `/ship` | `/michael-skills:engineering-shipping-and-launch` | The wrapper's automatic persona fan-out is unavailable; invoke specialist agents separately |
| `/webperf` | Select `engineering-web-performance-auditor` from `/agents` | This workflow is a persona, not a skill |
| `/a11y` | `/michael-skills:engineering-accessibility` | Audits an interface for WCAG 2.2 AA and remediates the violations found |

Do not add YAML frontmatter to the TOML files as a workaround. Strict TOML parsers reject leading `---` frontmatter without changing Antigravity's conversion behavior.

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

Then start a fresh session and type `/michael-skills:` to inspect the namespaced skill catalog. If the validator reports that commands were converted but `/build` returns `No matches`, use the direct invocations above; reinstalling or adding a TOML `name` field does not resolve the known importer limitation.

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
- `engineering-security-auditor.md`
- `engineering-test-specialist.md`

You can invoke these personas directly within your session or when delegating tasks using subagents.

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
