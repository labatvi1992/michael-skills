#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { afterEach, test } = require('node:test');

const SCRIPT = path.join(__dirname, 'sync-agents.js');
const sandboxes = [];

function makeSandbox() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'michael-skills-sync-agents-test-'));
  const scriptsDir = path.join(root, 'scripts');
  fs.mkdirSync(path.join(scriptsDir, 'lib'), { recursive: true });
  if (fs.existsSync(SCRIPT)) {
    fs.copyFileSync(SCRIPT, path.join(scriptsDir, 'sync-agents.js'));
  }
  fs.copyFileSync(path.join(__dirname, 'lib', 'skill-lint.js'), path.join(scriptsDir, 'lib', 'skill-lint.js'));
  sandboxes.push(root);
  return root;
}

function makeTempDir(prefix = 'michael-skills-sync-agents-out-') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  sandboxes.push(dir);
  return dir;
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

function run(root, args = [], options = {}) {
  return spawnSync(process.execPath, [path.join(root, 'scripts', 'sync-agents.js'), ...args], {
    cwd: options.cwd || root,
    env: options.env ? { ...process.env, ...options.env } : process.env,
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
      '- Invoke via release workflow.',
      '',
    ].join('\n'),
  );

  const result = run(root);

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /Synced 1 Codex agent file\(s\)/);
  assert.equal(exists(root, '.codex/agents/README.toml'), false);
  assert.equal(exists(root, '.codex/agents/engineering-code-reviewer.toml'), true);

  const raw = readFile(root, '.codex/agents/engineering-code-reviewer.toml');
  assert.equal(
    raw,
    [
      '# Generated from agents/engineering-code-reviewer.md by scripts/sync-agents.js — do not edit by hand.',
      'name = "engineering-code-reviewer"',
      'description = "Senior code reviewer for five-axis checks."',
      "developer_instructions = '''",
      '# Senior Code Reviewer',
      '',
      'Evaluate correctness and security.',
      '',
      '## Composition',
      '',
      '- Invoke via release workflow.',
      "'''",
      '',
    ].join('\n'),
  );
  assert.doesNotMatch(raw, /\bsandbox_mode\b/);
});

test('--check passes when repo-local TOML files match and fails when missing, stale, or unused', () => {
  const root = makeSandbox();
  writeFile(
    root,
    'agents/engineering-security-auditor.md',
    '---\nname: engineering-security-auditor\ndescription: Security auditor.\n---\n\n# Security Auditor\n\nAudit code.\n',
  );

  let checkResult = run(root, ['--check']);
  assert.equal(checkResult.status, 1);
  assert.match(checkResult.stdout, /missing\s+\.codex\/agents\/engineering-security-auditor\.toml/);

  assert.equal(run(root).status, 0);
  checkResult = run(root, ['--check']);
  assert.equal(checkResult.status, 0, checkResult.stdout + checkResult.stderr);
  assert.match(checkResult.stdout, /1 Codex agent file\(s\) match\./);

  writeFile(root, '.codex/agents/engineering-security-auditor.toml', 'name = "tampered"\n');
  checkResult = run(root, ['--check']);
  assert.equal(checkResult.status, 1);
  assert.match(checkResult.stdout, /stale\s+\.codex\/agents\/engineering-security-auditor\.toml/);

  assert.equal(run(root).status, 0);
  writeFile(root, '.codex/agents/obsolete-agent.toml', 'name = "obsolete-agent"\n');
  checkResult = run(root, ['--check']);
  assert.equal(checkResult.status, 1);
  assert.match(checkResult.stdout, /unused\s+\.codex\/agents\/obsolete-agent\.toml/);

  assert.equal(run(root).status, 0);
  assert.equal(exists(root, '.codex/agents/obsolete-agent.toml'), false);
  assert.equal(run(root, ['--check']).status, 0);
});

test('--out exports to a custom directory without deleting pre-existing user files and avoids writing into repo .codex/', () => {
  const root = makeSandbox();
  const outDir = makeTempDir();
  writeFile(
    root,
    'agents/engineering-code-reviewer.md',
    '---\nname: engineering-code-reviewer\ndescription: Code reviewer.\n---\n\n# Code Reviewer\n\nReview changes.\n',
  );
  writeFile(outDir, 'my-custom-agent.toml', 'name = "my-custom-agent"\n');
  writeFile(outDir, 'notes.md', '# Personal notes\n');

  const callerCwd = makeTempDir('michael-skills-caller-cwd-');
  const relOut = path.relative(callerCwd, outDir);
  const result = run(root, ['--out', relOut], { cwd: callerCwd });

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(exists(root, '.codex'), false);
  assert.equal(exists(outDir, 'engineering-code-reviewer.toml'), true);
  assert.equal(readFile(outDir, 'my-custom-agent.toml'), 'name = "my-custom-agent"\n');
  assert.equal(readFile(outDir, 'notes.md'), '# Personal notes\n');
});

test('--out=<dir> supports tilde home expansion and --check --out ignores unrelated custom files', () => {
  const root = makeSandbox();
  const fakeHome = makeTempDir('michael-skills-fake-home-');
  writeFile(
    root,
    'agents/engineering-test-specialist.md',
    '---\nname: engineering-test-specialist\ndescription: Test specialist.\n---\n\n# Test Specialist\n\nCheck tests.\n',
  );
  writeFile(fakeHome, '.codex/agents/custom-user-agent.toml', 'name = "custom-user-agent"\n');

  const env = { HOME: fakeHome, USERPROFILE: fakeHome };
  const result = run(root, ['--out=~/.codex/agents'], { env });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(exists(fakeHome, '.codex/agents/engineering-test-specialist.toml'), true);
  assert.equal(readFile(fakeHome, '.codex/agents/custom-user-agent.toml'), 'name = "custom-user-agent"\n');

  const checkOk = run(root, ['--check', '--out', '~/.codex/agents'], { env });
  assert.equal(checkOk.status, 0, checkOk.stdout + checkOk.stderr);

  writeFile(fakeHome, '.codex/agents/engineering-test-specialist.toml', 'name = "stale"\n');
  const checkStale = run(root, ['--out', '~/.codex/agents', '--check'], { env });
  assert.equal(checkStale.status, 1);
  assert.match(checkStale.stdout, /stale\s+.*engineering-test-specialist\.toml/);
});

test('--out refuses to overwrite a symlinked target file or symlinked output directory', () => {
  const root = makeSandbox();
  const outDir = makeTempDir();
  const outsideFile = path.join(makeTempDir('michael-skills-outside-'), 'secret.txt');
  fs.writeFileSync(outsideFile, 'do-not-overwrite\n');
  writeFile(
    root,
    'agents/engineering-code-reviewer.md',
    '---\nname: engineering-code-reviewer\ndescription: Code reviewer.\n---\n\n# Code Reviewer\n\nReview changes.\n',
  );

  const symlinkTarget = path.join(outDir, 'engineering-code-reviewer.toml');
  fs.symlinkSync(outsideFile, symlinkTarget);

  const fileResult = run(root, ['--out', outDir]);
  assert.equal(fileResult.status, 1);
  assert.match(fileResult.stderr, /symlink/i);
  assert.equal(fs.readFileSync(outsideFile, 'utf8'), 'do-not-overwrite\n');

  const realTargetDir = makeTempDir('michael-skills-real-target-');
  const symlinkDir = path.join(makeTempDir('michael-skills-link-parent-'), 'linked-agents');
  fs.symlinkSync(realTargetDir, symlinkDir);

  const dirResult = run(root, ['--out', symlinkDir]);
  assert.equal(dirResult.status, 1);
  assert.match(dirResult.stderr, /symlink/i);
  assert.equal(fs.existsSync(path.join(realTargetDir, 'engineering-code-reviewer.toml')), false);
});

test('--verify validates personas and TOML generation in memory without writing files to disk', () => {
  const root = makeSandbox();
  writeFile(
    root,
    'agents/engineering-leader.md',
    '---\nname: engineering-leader\ndescription: Managed workflow lead.\n---\n\n# Engineering Leader\n\nLead the run.\n',
  );

  const ok = run(root, ['--verify']);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /Verified 1 Codex agent definition\(s\)/);
  assert.equal(exists(root, '.codex'), false);

  writeFile(root, 'agents/broken-agent.md', '# Missing frontmatter\n');
  const bad = run(root, ['--verify']);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /missing or malformed YAML frontmatter/i);
  assert.equal(exists(root, '.codex'), false);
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
      '# Generated from agents/edge-agent.md by scripts/sync-agents.js — do not edit by hand.',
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

test('rejects persona errors and invalid CLI flags or combinations', () => {
  const root = makeSandbox();
  writeFile(root, 'agents/wrong-name.md', '---\nname: other-name\ndescription: Desc.\n---\n\n# Body\n');

  let result = run(root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /wrong-name\.md.*does not match/i);

  writeFile(root, 'agents/wrong-name.md', '---\nname: wrong-name\ndescription: Desc.\n---\n\n   \n');
  result = run(root);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /persona body is empty/i);

  writeFile(root, 'agents/wrong-name.md', '---\nname: wrong-name\ndescription: Desc.\n---\n\n# Body\n');
  for (const badArgs of [
    ['--bogus'],
    ['--out'],
    ['--out='],
    ['--out', '--check'],
    ['--verify', '--check'],
    ['--verify', '--out', 'custom'],
    ['extra-positional'],
  ]) {
    result = run(root, badArgs);
    assert.equal(result.status, 1, `expected exit 1 for args: ${badArgs.join(' ')}`);
    assert.match(result.stderr, /Usage:/);
  }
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
