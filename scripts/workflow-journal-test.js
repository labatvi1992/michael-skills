'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const CLI = path.join(__dirname, 'workflow-journal.js');
const ID = '20261215-update-reports';
const START = {
  phase: 'Plan',
  outcome: 'started',
  evidence: ['Fixture task approved for planning'],
  nextAction: 'Select the source spec',
};
const FAILURE = {
  phase: 'Check',
  outcome: 'failed',
  evidence: ['node --test: exit 1'],
  nextAction: 'Return to Do and address the test failure',
};

function makeRepo(t) {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'michael-skills-workflow-'));
  t.after(() => fs.rmSync(workspace, { recursive: true, force: true }));
  const root = path.join(workspace, 'repo');
  fs.mkdirSync(root);
  for (const args of [['init', '-q'], ['-c', 'user.name=Workflow Test', '-c', 'user.email=workflow@example.test', 'commit', '--allow-empty', '-qm', 'baseline']]) {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
  }
  const changelogs = path.join(root, 'changelogs');
  return { workspace, root, changelogs, journal: path.join(changelogs, ID, 'workflow.md') };
}

function cli(cwd, action, id = ID, input) {
  return spawnSync(process.execPath, [CLI, action, id], {
    cwd,
    encoding: 'utf8',
    input: input === undefined ? '' : JSON.stringify(input),
  });
}

function readResult(result) {
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('starts at the Git root and resumes by full ID in a separate process', (t) => {
  const { root, journal } = makeRepo(t);
  const subdir = path.join(root, 'src');
  fs.mkdirSync(subdir);

  const started = readResult(cli(subdir, 'start', ID, START));
  assert.equal(started.path, `changelogs/${ID}/workflow.md`);
  assert.match(started.baseRef, /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/);
  assert.deepEqual(readResult(cli(root, 'read')).events, [started.event]);

  const before = fs.readFileSync(journal, 'utf8');
  const appended = readResult(cli(root, 'append', ID, FAILURE));
  const resumed = readResult(cli(subdir, 'read'));

  assert.equal(resumed.events.length, 2);
  assert.deepEqual(resumed.events[0], started.event);
  assert.deepEqual(resumed.events[1], appended.event);
  assert.equal(Object.hasOwn(appended, 'events'), false);
  assert.deepEqual(resumed.events[1].evidence, FAILURE.evidence);
  assert.equal(resumed.events[1].nextAction, FAILURE.nextAction);
  assert.equal(new Date(resumed.events[1].timestamp).toISOString(), resumed.events[1].timestamp);
  assert.ok(fs.readFileSync(journal, 'utf8').startsWith(before));
});

test('rejects an existing run ID and keeps the original journal unchanged', (t) => {
  const { root, journal } = makeRepo(t);
  readResult(cli(root, 'start', ID, START));
  const before = fs.readFileSync(journal);

  const duplicate = cli(root, 'start', ID, { ...START, nextAction: 'Overwritten' });

  assert.equal(duplicate.status, 1);
  assert.match(duplicate.stderr, /already exists/);
  assert.deepEqual(fs.readFileSync(journal), before);
});

test('rejects path traversal and invalid calendar dates before creating a directory', (t) => {
  const { root, changelogs } = makeRepo(t);

  for (const invalid of ['20261215-../outside', '20261215-with\\separator', '20260229-real', '20261215-UPPER', '20261215-two--hyphens']) {
    const rejected = cli(root, 'start', invalid, START);
    assert.equal(rejected.status, 1, invalid);
    assert.match(rejected.stderr, /run ID/);
  }
  assert.equal(fs.existsSync(changelogs), false);
});

test('rejects a linked changelogs directory without writing to its destination', (t) => {
  const { root, workspace, changelogs } = makeRepo(t);
  const outside = path.join(workspace, 'outside');
  fs.mkdirSync(outside);
  fs.symlinkSync(outside, changelogs, 'junction');

  const result = cli(root, 'start', ID, START);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /changelogs.*directory/);
  assert.deepEqual(fs.readdirSync(outside), []);
});

test('rejects a linked run directory and a hard-linked journal', (t) => {
  const { root, workspace, changelogs, journal } = makeRepo(t);
  const outside = path.join(workspace, 'outside');
  fs.mkdirSync(outside);
  fs.mkdirSync(changelogs);
  fs.symlinkSync(outside, path.dirname(journal), 'junction');
  assert.equal(cli(root, 'append', ID, FAILURE).status, 1);
  assert.deepEqual(fs.readdirSync(outside), []);

  fs.rmSync(path.dirname(journal));
  readResult(cli(root, 'start', ID, START));
  const externalFile = path.join(outside, 'linked.md');
  fs.linkSync(journal, externalFile);
  const before = fs.readFileSync(externalFile);
  const result = cli(root, 'append', ID, FAILURE);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /regular file with a single link/);
  assert.deepEqual(fs.readFileSync(externalFile), before);
});

test('refuses to append after a partial event and preserves the evidence', (t) => {
  const { root, journal } = makeRepo(t);
  readResult(cli(root, 'start', ID, START));
  fs.appendFileSync(journal, '    {"timestamp":');
  const before = fs.readFileSync(journal);

  const result = cli(root, 'append', ID, FAILURE);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /malformed journal/);
  assert.deepEqual(fs.readFileSync(journal), before);
});

test('invalid events and missing runs do not consume the run ID', (t) => {
  const { root, changelogs } = makeRepo(t);

  assert.equal(cli(root, 'append', ID, FAILURE).status, 1);
  for (const invalid of [FAILURE, { ...START, evidence: ['\n'] }, { ...START, extra: 'unexpected' }]) {
    const result = cli(root, 'start', ID, invalid);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /event/);
  }
  assert.equal(fs.existsSync(changelogs), false);
  readResult(cli(root, 'start', ID, START));
});
