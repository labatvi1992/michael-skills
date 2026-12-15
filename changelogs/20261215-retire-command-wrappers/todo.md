# Tasks: Retire Slash-Command Wrappers

> Archived from `tasks/todo.md`. Links use archive locations where applicable. See [audit record](audit.md) for blockers and release status.

Source plan: changelogs/20261215-retire-command-wrappers/plan.md

## Replacement

### Task 1 — Preserve managed delivery behavior

- [x] Compare `/spec`, `/plan`, `/build`, and `/build auto` with the leader and existing skills. Move any still-required guard into its owning workflow.
- Acceptance: Exact spec and plan provenance, human approvals, single-task and full approved-plan execution, TDD, unrelated-edit protection, and restart evidence remain reachable through direct entry points.
- Verify: Run persona lint and profile parity. Use WF-01 through WF-05 with no wrapper files in the Codex fixture.
- Files: Leader source and generated profile, spec and planning skills, and incremental implementation skill as needed. Dependencies: None.

### Task 2 — Preserve release and specialist workflows

- [x] Provide direct routes for release readiness, accessibility, and performance. Keep specialist dispatch in the primary session.
- Acceptance: A required failed check or missing mandatory coverage blocks GO. GO names the verified revision and records rollback. Audit routes preserve scope, inputs, and the distinction between measured and source-only findings.
- Verify: Exercise WF-06 through the direct shipping skill and exercise the direct audit routes on applicable fixtures. Check specialist and shared-reference parity when sources change.
- Files: Shipping skill, agent guide, orchestration reference, and specialist persona sources if needed. Dependencies: None.

### Checkpoint A

- [x] A wrapper-free native Codex fixture completes start, wait, and resume through Act. Stale approval blocks implementation.
- [x] The release and specialist replacement routes have observable evidence.

## Migration

### Task 3 — Publish the user migration guide

- [x] Make the managed workflow the primary example across the getting-started and host setup guides.
- Acceptance: Every retired wrapper has a discoverable replacement. Install, resume, and helper discovery work from the documented entry point. The guide separates the pack's wrappers from native host skill syntax and built-in controls.
- Verify: Check the full migration table and links. Confirm Codex guidance against the native pilot. Exercise equivalent host routes on Claude Code and Antigravity when those tests are available.
- Files: `README.md`, `docs/getting-started.md`, `docs/codex-setup.md`, `docs/antigravity-setup.md`. Dependencies: Tasks 1 and 2.

### Task 4 — Switch contributor and reference guidance

- [x] Replace active wrapper recommendations in repository rules, contributor docs, remaining skills, and generated references. Split the docs, skill sources, and generated files into reviewable changes.
- Acceptance: Active instructions point to the managed workflow, a direct skill, or a specialist. Historical mentions and examples about external projects retain their context.
- Verify: Search tracked files for old wrapper invocations and directory references. Review each remaining match and run skill, reference-link, and sync checks.
- Files: `AGENTS.md`, `CLAUDE.md`, onboarding/adoption docs, and the active matched references. Dependencies: Tasks 1–3.

### Task 5 — Retarget regression coverage

- [ ] Keep artifact validation for the skills, persona, docs, and active workflow paths. Adapt wrapper-specific cases to check the replacement behavior.
- Acceptance: Tests still detect stale spec/plan bindings, skipped approvals, failed Check, and publishing/ready-state mistakes relevant to the workflow. Historical archives remain outside active spec discovery.
- Verify: Run targeted artifact-path and journal tests and the native cases in [workflow evaluation](../../evals/workflow/README.md). Test with only archived specs present and with a valid active spec alongside an archive.
- Files: Artifact validator and tests, workflow evals, and the relevant spec-discovery coverage. Dependencies: Tasks 1–3.

### Task 6 — Consolidate the completed spec archive

- [x] Retarget links to the dated archive copies and retire the superseded root copies of the completed specs. Preserve the live planning slots until this migration completes.
- Acceptance: Historical spec, plan, and checklist retain their source refs and remain readable. The completed workflow journal points to its own plan and checklist. A fresh run selects only a valid active spec or reports that it needs one.
- Verify: Check links and source refs in both archive directories. Run artifact-path and stale-spec verification before and after archive cutover.
- Files: `SPEC.md`, `SPEC-optimize-workflow.md`, archived records and their journal/index links. Dependencies: Tasks 3–5.

### Checkpoint B

- [x] Repo consumers and help pages point to supported routes.
- [ ] Archive links and active-spec selection pass.
- [ ] Claude Code and Antigravity host evidence is captured before claiming their cutover is ready.

## Cutover

### Task 7 — Remove registered wrappers

- [x] Retire the ten Claude Code and Antigravity command pairs and remove their package registration. Review deletions in small matching pairs grouped by workflow or audit.
- Acceptance: Neither wrapper directory nor its manifest registration is shipped. Plugin skill and agent discovery, hooks, and Codex profile generation still work.
- Verify: Check manifest schema and package contents. After installing or upgrading from a wrapper-bearing version, verify host discovery and absence of obsolete entries.
- Files: `.claude/commands/`, `commands/`, `.claude-plugin/plugin.json`. Dependencies: Checkpoint B.

### Task 8 — Retire wrapper-only checks and close

- [x] Remove command parity and Antigravity wrapper TOML parse checks. Preserve Codex TOML parsing, artifact, persona, routing, and hook gates. Record the cutover verification and close this run into its dated archive.
- Acceptance: CI contains no steps referring to removed files or validators. Cross-host installation and replacement evidence is recorded, with a rollback target. The final report records any unavailable host as unverified.
- Verify: Run the deterministic repo gates, check obsolete references, repeat the native Codex start/resume from the cutover candidate, and verify clean install and upgrade on affected hosts. Record the checked ref in the workflow journal.
- Files: CI workflow, wrapper-only validator and tests, eval instructions, and the retirement audit record. Dependencies: Tasks 5–7.

### Checkpoint C

- [ ] Candidate install, upgrade, and regression checks pass or clearly block release for missing host evidence.
- [x] The archive contains the final plan, checklist, verification, and rollback reference.
