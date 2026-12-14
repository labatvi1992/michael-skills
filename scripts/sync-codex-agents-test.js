#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { afterEach, test } = require('node:test');

const SCRIPT = path.join(__dirname, 'sync-codex-agents.js');
const sandboxes = [];

function makeSandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'michael-skills-sync-codex-agents-test-'));
  const scriptsDir = path.join(root, 'scripts');
  fs.mkdirSync(path.join(scriptsDir, 'lib'), { recursive: true });
  fs.copyFileSync(SCRIPT, path.join(scriptsDir, 'sync-codex-agents.js'));
  fs.copyFileSync(path.join(__dirname, 'lib', 'skill-lint.js'), path.join(scriptsDir, 'lib', 'skill-lint.js'));
  sandboxes.push(root);
  return root;
}

function writeFile(root, relativePath, content) {
  const file = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function readFile(root, relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function exists(root, relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

function run(root, ...args) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'sync-codex-agents.js'), ...args], {
    cwd: root,
    encoding: 'utf8',
  });
}

afterEach(() => {
  for (const root of sandboxes.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('generates .codex/agents/*.toml from agents/*.md without sandbox_mode and ignores README.md', () => {
  const root = makeSandbox();
  writeFile(root, 'agents/README.md', '# Personas\n\nIndex file.\n');
  writeFile(
    root,
    'agents/engineering-code-reviewer.md',
    [
      '---',
      'name: engineering-code-reviewer',
      'description: Senior code reviewer for five-axis checks.',
      '---',
      '',
      '# Senior Code Reviewer',
      '',
      'Evaluate correctness and security.',
      '',
      '## Composition',
      '',
      '- Invoke via `/ship`.',
      '',
    ].join('\n'),
  );

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /Synced 1 Codex agent files\./);
  assert.equal(exists(root, '.codex/agents/README.toml'), false);
  assert.equal(exists(root, '.codex/agents/engineering-code-reviewer.toml'), true);

  const raw = readFile(root, '.codex/agents/engineering-code-reviewer.toml');
  assert.equal(
    raw,
    [
      '# Generated from agents/engineering-code-reviewer.md by scripts/sync-codex-agents.js — do not edit by hand.',
      'name = "engineering-code-reviewer"',
      'description = "Senior code reviewer for five-axis checks."',
      "developer_instructions = '''",
      '# Senior Code Reviewer',
      '',
      'Evaluate correctness and security.',
      '',
      '## Composition',
      '',
      '- Invoke via `/ship`.',
      "'''",
      '',
    ].join('\n'),
  );
  assert.doesNotMatch(raw, /\bsandbox_mode\b/);
});

test('--check passes when generated TOML files match and fails when missing, stale, or unused', () => {
  const root = makeSandbox();
  writeFile(
    root,
    'agents/engineering-security-auditor.md',
    '---\nname: engineering-security-auditor\ndescription: Security auditor.\n---\n\n# Security Auditor\n\nAudit code.\n',
  );

  let checkResult = run(root, '--check');
  assert.equal(checkResult.status, 1);
  assert.match(checkResult.stdout, /missing\s+\.codex\/agents\/engineering-security-auditor\.toml/);

  assert.equal(run(root).status, 0);
  checkResult = run(root, '--check');
  assert.equal(checkResult.status, 0, checkResult.stdout + checkResult.stderr);
  assert.match(checkResult.stdout, /1 Codex agent files match\./);

  writeFile(root, '.codex/agents/engineering-security-auditor.toml', 'name = "tampered"\n');
  checkResult = run(root, '--check');
  assert.equal(checkResult.status, 1);
  assert.match(checkResult.stdout, /stale\s+\.codex\/agents\/engineering-security-auditor\.toml/);

  assert.equal(run(root).status, 0);
  writeFile(root, '.codex/agents/obsolete-agent.toml', 'name = "obsolete-agent"\n');
  checkResult = run(root, '--check');
  assert.equal(checkResult.status, 1);
  assert.match(checkResult.stdout, /unused\s+\.codex\/agents\/obsolete-agent\.toml/);

  assert.equal(run(root).status, 0);
  assert.equal(exists(root, '.codex/agents/obsolete-agent.toml'), false);
  assert.equal(run(root, '--check').status, 0);
});

test('escapes triple single quotes, double quotes, and backslashes via multiline basic string fallback', () => {
  const root = makeSandbox();
  const body = [
    '# Edge Cases',
    '',
    'Backslash \\ path `C:\\temp\\file` and "quoted" text.',
    "Contains '''triple single quotes''' and \"\"\"triple double quotes\"\"\"!",
    'Ends with single quote \' and double quote "',
  ].join('\n');

  writeFile(
    root,
    'agents/edge-agent.md',
    `---\nname: edge-agent\ndescription: 'Handles "quotes" and \\slashes\\.'\n---\n\n${body}\n`,
  );

  const result = run(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);

  const raw = readFile(root, '.codex/agents/edge-agent.toml');
  assert.equal(
    raw,
    [
      '# Generated from agents/edge-agent.md by scripts/sync-codex-agents.js — do not edit by hand.',
      'name = "edge-agent"',
      'description = "Handles \\"quotes\\" and \\\\slashes\\\\."',
      'developer_instructions = """',
      '# Edge Cases',
      '',
      'Backslash \\\\ path `C:\\\\temp\\\\file` and \\"quoted\\" text.',
      'Contains \'\'\'triple single quotes\'\'\' and \\"\\"\\"triple double quotes\\"\\"\\"!',
      'Ends with single quote \' and double quote \\"',
      '"""',
      '',
    ].join('\n'),
  );
});

test('rejects persona with missing frontmatter, mismatched name, empty body, or unknown CLI flag', () => {
  const root = makeSandbox();
  writeFile(root, 'agents/wrong-name.md', '---\nname: other-name\ndescription: Desc.\n---\n\n# Body\n');

  let result = run(root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /wrong-name\.md.*does not match/i);

  writeFile(root, 'agents/wrong-name.md', '# No frontmatter\n');
  result = run(root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /missing or malformed YAML frontmatter/i);

  writeFile(root, 'agents/wrong-name.md', '---\nname: wrong-name\ndescription: Desc.\n---\n\n   \n');
  result = run(root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /persona body is empty/i);

  result = run(root, '--bogus');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Usage:/);
});

test('normalizes CRLF line endings to LF so output stays identical across platforms', () => {
  const root = makeSandbox();
  writeFile(
    root,
    'agents/simple-agent.md',
    '---\r\nname: simple-agent\r\ndescription: Simple persona.\r\n---\r\n\r\n# Simple\r\n\r\nLine two.\r\n',
  );

  assert.equal(run(root).status, 0);
  const raw = readFile(root, '.codex/agents/simple-agent.toml');
  assert.equal(raw.includes('\r'), false);
  assert.match(raw, /developer_instructions = '''\n# Simple\n\nLine two\.\n'''\n$/);
});
