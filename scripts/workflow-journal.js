#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const PHASES = ['Plan', 'Do', 'Check', 'Act'];
const FIELDS = ['phase', 'outcome', 'evidence', 'nextAction'];

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).replace(/\r?\n$/, '');
}

function validateRunId(id) {
  const match = /^([1-9]\d{3})(\d{2})(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*$/.exec(id);
  if (!match || match[0] !== id) throw new Error('invalid run ID; use <yyyymmdd>-<kebab-case-task-name>');

  const date = `${match[1]}-${match[2]}-${match[3]}`;
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(date)) {
    throw new Error('invalid calendar date in run ID');
  }
}

function isSummary(value) {
  return typeof value === 'string' && value.trim() !== '' && !/[\x00-\x1f\x7f\u2028\u2029]/u.test(value);
}

function validateEvent(event) {
  if (!event || typeof event !== 'object' || Object.keys(event).length !== FIELDS.length ||
      FIELDS.some((key) => !Object.hasOwn(event, key))) {
    throw new Error('event must contain phase, outcome, evidence, and nextAction');
  }
  if (!PHASES.includes(event.phase) || typeof event.outcome !== 'string' ||
      !/^[a-z]+(?:-[a-z]+)*$/.test(event.outcome)) {
    throw new Error('invalid event phase or outcome');
  }
  if (!Array.isArray(event.evidence) || !event.evidence.length || !event.evidence.every(isSummary) || !isSummary(event.nextAction)) {
    throw new Error('event requires single-line evidence summaries and a next action');
  }
  return event;
}

function readInput() {
  let event;
  try {
    event = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    throw new Error('provide one JSON event on stdin');
  }
  return { timestamp: new Date().toISOString(), ...validateEvent(event) };
}

function isStart(event) {
  return event.phase === 'Plan' && event.outcome === 'started';
}

function journalHeader(id, baseRef) {
  return [`# Workflow journal: ${id}`, '', `Base ref: ${baseRef}`, '', '## Events', ''];
}

function eventLine(event) {
  return `    ${JSON.stringify(event)}\n`;
}

function parseJournal(contents, id) {
  const lines = contents.split(/\r?\n/);
  const baseRef = /^Base ref: ([a-f0-9]{40}(?:[a-f0-9]{24})?)$/.exec(lines[2])?.[1];
  const header = journalHeader(id, baseRef);
  if (!baseRef || lines.pop() !== '' || header.some((line, index) => line !== lines[index])) {
    throw new Error('malformed journal header or partial event');
  }

  const events = lines.slice(header.length).map((line) => {
    try {
      if (!line.startsWith('    {')) throw new Error('invalid event line');
      const { timestamp, ...event } = JSON.parse(line);
      if (new Date(timestamp).toISOString() !== timestamp) throw new Error('invalid timestamp');
      validateEvent(event);
      return { timestamp, ...event };
    } catch {
      throw new Error('malformed journal event');
    }
  });
  if (!events.length || !isStart(events[0]) || events.slice(1).some(isStart)) {
    throw new Error('malformed journal start event');
  }
  return { baseRef, events };
}

function requireDirectory(directory, label) {
  if (!fs.lstatSync(directory).isDirectory() || fs.realpathSync(directory) !== directory) {
    throw new Error(`${label} must be a direct directory inside the checkout`);
  }
}

function createJournal(journalFile, id, event) {
  const baseRef = git('rev-parse', '--verify', 'HEAD');
  const runDirectory = path.dirname(journalFile);
  const changelogs = path.dirname(runDirectory);
  try {
    fs.mkdirSync(changelogs);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
  requireDirectory(changelogs, 'changelogs');
  try {
    fs.mkdirSync(runDirectory);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error(`run ${id} already exists; read the full ID or choose a distinct name`);
    throw error;
  }
  requireDirectory(runDirectory, 'run directory');
  fs.writeFileSync(journalFile, `${journalHeader(id, baseRef).join('\n')}\n${eventLine(event)}`, { flag: 'wx' });
  return { baseRef };
}

function readOrAppend(journalFile, id, event) {
  const runDirectory = path.dirname(journalFile);
  requireDirectory(path.dirname(runDirectory), 'changelogs');
  requireDirectory(runDirectory, 'run directory');
  const previous = fs.lstatSync(journalFile);
  if (!previous.isFile() || previous.nlink !== 1) {
    throw new Error('journal must be a regular file with a single link');
  }

  const { O_RDONLY, O_RDWR, O_APPEND, O_NOFOLLOW = 0 } = fs.constants;
  const handle = fs.openSync(journalFile, (event ? O_RDWR | O_APPEND : O_RDONLY) | O_NOFOLLOW);
  try {
    const opened = fs.fstatSync(handle);
    if (opened.dev !== previous.dev || opened.ino !== previous.ino || opened.nlink !== 1 ||
        fs.realpathSync(journalFile) !== journalFile) {
      throw new Error('journal changed while opening it');
    }
    const journal = parseJournal(fs.readFileSync(handle, 'utf8'), id);
    if (event) fs.appendFileSync(handle, eventLine(event));
    return journal;
  } finally {
    fs.closeSync(handle);
  }
}

function main([action, id, ...rest]) {
  if (!['start', 'read', 'append'].includes(action) || !id || rest.length) {
    throw new Error('usage: node workflow-journal.js <start|read|append> <run-id> (start and append read a JSON event from stdin)');
  }
  validateRunId(id);
  const event = action === 'read' ? null : readInput();
  if (event && isStart(event) !== (action === 'start')) {
    throw new Error('the first event must be Plan/started; use a different outcome for append');
  }

  const root = fs.realpathSync(git('rev-parse', '--show-toplevel'));
  const relative = `changelogs/${id}/workflow.md`;
  const journalFile = path.join(root, relative);
  const { baseRef, events } = action === 'start' ? createJournal(journalFile, id, event) : readOrAppend(journalFile, id, event);
  console.log(JSON.stringify({ id, path: relative, baseRef, ...(event ? { event } : { events }) }));
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(`workflow-journal: ${error.message}`);
  process.exitCode = 1;
}
