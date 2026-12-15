#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { afterEach, test } = require('node:test');

const VALIDATOR = path.join(__dirname, 'validate-artifact-paths.js');
const sandboxes = [];

function makeSandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'michael-skills-validate-artifact-paths-test-'));
  const scriptsDir = path.join(root, 'scripts');
  fs.mkdirSync(scriptsDir, { recursive: true });
  fs.copyFileSync(VALIDATOR, path.join(scriptsDir, 'validate-artifact-paths.js'));
  sandboxes.push(root);
  return root;
}

function writeFile(root, relativePath, content) {
  const file = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function run(root) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'validate-artifact-paths.js')], {
    cwd: root,
    encoding: 'utf8',
  });
}

afterEach(() => {
  for (const root of sandboxes.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('passes when skills and managed persona share lowercase changelogs artifact paths', () => {
  const root = makeSandbox();
  writeFile(root, 'skills/engineering-spec-driven-development/SKILL.md', 'Write `changelogs/<yyyymmdd>-<task-name>/spec.md`.\n');
  writeFile(root, 'skills/engineering-planning-and-task-breakdown/SKILL.md', 'Save `changelogs/<yyyymmdd>-<task-name>/plan.md` and `changelogs/<yyyymmdd>-<task-name>/todo.md`.\n');
  writeFile(root, 'agents/engineering-leader.md', 'Read `changelogs/<run-id>/spec.md`, `changelogs/<run-id>/plan.md`, and `changelogs/<run-id>/todo.md`.\n');

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /3 files checked — 0 error\(s\) — PASSED/);
});

test('rejects legacy root SPEC.md and tasks/ paths as well as unapproved layouts', () => {
  const root = makeSandbox();
  writeFile(root, 'skills/engineering-spec-driven-development/SKILL.md', 'Save the spec to `SPEC.md` or `docs/features/[feature-name]/spec.md`.\n');
  writeFile(root, 'skills/engineering-planning-and-task-breakdown/SKILL.md', 'Save the plan to `tasks/plan.md` and `tasks/todo.md`.\n');
  writeFile(root, 'agents/engineering-leader.md', 'Read `SPEC-change.md` and `docs/SPEC.md`.\n');

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /SPEC\.md/);
  assert.match(result.stdout, /docs\/features\/\[feature-name\]\/spec\.md/);
  assert.match(result.stdout, /tasks\/plan\.md/);
  assert.match(result.stdout, /tasks\/todo\.md/);
  assert.match(result.stdout, /SPEC-change\.md/);
  assert.match(result.stdout, /docs\/SPEC\.md/);
  assert.match(result.stdout, /6 error\(s\) — FAILED/);
});

test('reports the offending file and line number', () => {
  const root = makeSandbox();
  writeFile(root, 'skills/engineering-planning-and-task-breakdown/SKILL.md', 'Intro line.\nSave the plan to `plan.md` in the root.\n');

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /engineering-planning-and-task-breakdown\/SKILL\.md/);
  assert.match(result.stdout, /L2:/);
});

test('accepts the lowercase docs/spec.md alternate project spec location', () => {
  const root = makeSandbox();
  writeFile(root, 'agents/engineering-leader.md', 'Look for an explicit project spec at `docs/spec.md`.\n');

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /1 files checked — 0 error\(s\) — PASSED/);
});

test('accepts lowercase capability maps and module specs under changelogs and rejects uppercase or spec/ paths', () => {
  const root = makeSandbox();
  writeFile(
    root,
    'skills/engineering-spec-driven-development/SKILL.md',
    'Use `changelogs/<yyyymmdd>-<task-name>/capability-map.md`, `changelogs/<yyyymmdd>-<task-name>/spec-<module>.md`, and `changelogs/20261215-portal/spec-billing.md`.\n' +
    'Reject legacy or uppercase paths: `spec/SPEC-billing.md`, `spec/capability-map.md`, `changelogs/20261215-portal/SPEC.md`, `changelogs/portal/spec.md`.\n',
  );

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /L2: spec\/SPEC-billing\.md/);
  assert.match(result.stdout, /L2: spec\/capability-map\.md/);
  assert.match(result.stdout, /L2: changelogs\/20261215-portal\/SPEC\.md/);
  assert.match(result.stdout, /L2: changelogs\/portal\/spec\.md/);
  assert.match(result.stdout, /4 error\(s\) — FAILED/);
});

test('guards artifact references in CLAUDE.md, setup guides, and adoption guide', () => {
  const root = makeSandbox();
  writeFile(root, 'CLAUDE.md', 'Generate `tasks/plan.md`.\n');
  writeFile(root, 'docs/getting-started.md', 'Write `SPEC.md`.\n');
  writeFile(root, 'docs/codex-setup.md', 'Read `changelogs/bad-folder/spec.md`.\n');
  writeFile(root, 'docs/antigravity-setup.md', 'Read `changelogs/20261215-run/SPEC.md`.\n');
  writeFile(root, 'docs/adoption-guide.md', 'Read `tasks/todo.md`, then write `specs/[name]/spec.md`.\n');

  const result = run(root);

  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /CLAUDE\.md/);
  assert.match(result.stdout, /docs\/getting-started\.md/);
  assert.match(result.stdout, /docs\/codex-setup\.md/);
  assert.match(result.stdout, /docs\/antigravity-setup\.md/);
  assert.match(result.stdout, /docs\/adoption-guide\.md/);
  assert.match(result.stdout, /6 error\(s\) — FAILED/);
});

test('ignores non-artifact markdown references (no false positives)', () => {
  const root = makeSandbox();
  writeFile(
    root,
    'skills/engineering-spec-driven-development/SKILL.md',
    'See `SKILL.md` and `references/engineering-testing-patterns.md`. Save the plan to `changelogs/<yyyymmdd>-<task-name>/plan.md`.\n',
  );

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /1 files checked — 0 error\(s\) — PASSED/);
});

test('does not mistake the tail of an unrelated filename for an artifact path', () => {
  const root = makeSandbox();
  writeFile(
    root,
    'skills/engineering-planning-and-task-breakdown/SKILL.md',
    'Attach `test-plan.md` and `release_todo.md`. Save the plan to `changelogs/<yyyymmdd>-<task-name>/plan.md`.\n',
  );

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /1 files checked — 0 error\(s\) — PASSED/);
});

test('skips guarded files that do not exist', () => {
  const root = makeSandbox();
  writeFile(root, 'skills/engineering-spec-driven-development/SKILL.md', 'Save the spec as `changelogs/<yyyymmdd>-<task-name>/spec.md`.\n');

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /1 files checked — 0 error\(s\) — PASSED/);
});

test('keeps historical files under changelogs outside the active workflow scan', () => {
  const root = makeSandbox();
  writeFile(root, 'changelogs/20260101-completed/plan.md', 'Historical task plan referred to `planning/plan.md`.\n');
  writeFile(root, 'agents/engineering-leader.md', 'Use `changelogs/<yyyymmdd>-<task-name>/spec.md` and `changelogs/<yyyymmdd>-<task-name>/plan.md`.\n');

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /1 files checked — 0 error\(s\) — PASSED/);
});

test('engineering-spec-driven-development uses changelogs/<yyyymmdd>-<task-name>/ for capability map and module specs', () => {
  const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'engineering-spec-driven-development', 'SKILL.md'), 'utf8');

  assert.match(skill, /changelogs\/<yyyymmdd>-<task-name>\/capability-map\.md/);
  assert.match(skill, /changelogs\/<yyyymmdd>-<task-name>\/spec-identity\.md/);
  assert.doesNotMatch(skill, /spec\/SPEC-identity\.md/);
  assert.doesNotMatch(skill, /at the project root and each module/);
});

test('flat changelogs discovery requires explicit run selection and rejects auto-reusing completed runs', () => {
  const specSkill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'engineering-spec-driven-development', 'SKILL.md'), 'utf8');
  const leader = fs.readFileSync(path.join(__dirname, '..', 'agents', 'engineering-leader.md'), 'utf8');

  assert.match(specSkill, /changelogs\/<yyyymmdd>-<task-name>\/spec\.md/);
  assert.match(specSkill, /Status: implemented/);
  assert.match(leader, /changelogs\/<run-id>\/plan\.md/);
  assert.match(leader, /Source spec:/);
  assert.match(leader, /Source plan:/);
});
