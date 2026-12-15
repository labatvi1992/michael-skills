#!/usr/bin/env node
/**
 * validate-artifact-paths.js
 *
 * Guards the managed workflow against silent artifact-path drift.
 *
 * The spec and planning skills write artifacts under changelogs/<run-id>/ that
 * engineering-leader reads back. Keep their active paths consistent with the
 * workflow documentation and enforce lowercase spec filenames.
 *
 * This validator enforces one canonical set of spec/plan/todo/capability-map
 * artifact paths across every file in the pipeline. Changing the convention
 * means updating ARTIFACT_ALLOWLIST / CHANGELOG_ARTIFACT *and* every guarded
 * file in the same change; CI fails until they agree.
 *
 * Scope is deliberately narrow: only spec/plan/todo/capability-map artifacts,
 * only the files that define the pipeline. It is not a general markdown path
 * linter.
 *
 * Exit codes: 0 = all clear, 1 = one or more drifted paths.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// Alternate project-level spec location when explicitly configured by a project.
const ARTIFACT_ALLOWLIST = new Set([
  'docs/spec.md',
]);

// Canonical per-run artifact paths under changelogs/<yyyymmdd>-<task-name>/ (or
// placeholder tokens in documentation and skills). Lowercase filenames only.
const CHANGELOG_ARTIFACT = /^changelogs\/(?:[1-9]\d{3}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])-[a-z0-9]+(?:-[a-z0-9]+)*|<[a-z0-9-]+>(?:-<[a-z0-9-]+>)*)\/(?:spec|spec-(?:[a-z0-9]+(?:-[a-z0-9]+)*|<[a-z0-9-]+>)|capability-map|plan|todo)\.md$/;

// Include the active workflow and its documentation. Historical files directly
// under changelogs/ are outside this scan.
const GUARDED_FILES = [
  'skills/engineering-spec-driven-development/SKILL.md',
  'skills/engineering-planning-and-task-breakdown/SKILL.md',
  'agents/engineering-leader.md',
  'CLAUDE.md',
  'docs/getting-started.md',
  'docs/adoption-guide.md',
  'docs/codex-setup.md',
  'docs/antigravity-setup.md',
];

// Matches a path-like token ending in a spec/capability-map/plan/todo artifact
// filename, including directory prefixes with placeholders like
// changelogs/<yyyymmdd>-<task-name>/spec.md or docs/features/[feature-name]/spec.md.
// Case-insensitive so SPEC.md and spec.md are both caught, then checked against
// the lowercase canonical rules.
const ARTIFACT_RE = /(?<![A-Za-z0-9._[\]-])(?:(?:[A-Za-z0-9._[\]-]+|<[a-z0-9-]+>(?:-<[a-z0-9-]+>)*)\/)*(?:spec(?:-(?:[A-Za-z0-9][A-Za-z0-9._-]*|<[a-z0-9-]+>))?|capability-map|plan|todo)\.md(?![A-Za-z0-9._/-])/gi;

function findViolations(relPath) {
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs)) return null; // skipped

  const violations = [];
  const lines = fs.readFileSync(abs, 'utf8').split(/\r?\n/);
  lines.forEach((line, i) => {
    const matches = line.match(ARTIFACT_RE);
    if (!matches) return;
    for (const match of matches) {
      if (!ARTIFACT_ALLOWLIST.has(match) && !CHANGELOG_ARTIFACT.test(match)) {
        violations.push({ line: i + 1, match });
      }
    }
  });
  return violations;
}

function main() {
  console.log('Checking spec/plan/todo artifact paths...\n');

  let checked = 0;
  let errors = 0;

  for (const relPath of GUARDED_FILES) {
    const violations = findViolations(relPath);
    if (violations === null) continue; // file not present, skip
    checked++;

    if (violations.length === 0) {
      console.log(`  ✓  ${relPath}`);
    } else {
      console.log(`  ✗  ${relPath}`);
      for (const { line, match } of violations) {
        console.log(`       L${line}: ${match} — not an approved spec/plan/todo artifact path`);
        errors++;
      }
    }
  }

  const status = errors > 0 ? 'FAILED' : 'PASSED';
  console.log(`\n${checked} files checked — ${errors} error(s) — ${status}`);

  if (errors > 0) {
    console.log('\nThe workflow expects canonical lowercase artifact paths under changelogs/<yyyymmdd>-<task-name>/ (or docs/spec.md).');
    console.log('Either use an approved path, or update the convention across every guarded file');
    console.log('and update ARTIFACT_ALLOWLIST / CHANGELOG_ARTIFACT in the same change.');
    process.exit(1);
  }
}

main();
