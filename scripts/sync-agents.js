#!/usr/bin/env node
/**
 * sync-agents.js
 *
 * Generates Codex custom subagent definitions (`*.toml`) on demand from the
 * canonical persona definitions in `agents/*.md` (excluding `README.md`).
 *
 * Modes:
 * - default (no flags): writes `<repo>/.codex/agents/*.toml` (gitignored) and prunes obsolete files there
 * - `--out <dir>`: writes `<persona>.toml` files to `<dir>` without deleting pre-existing files
 * - `--check [--out <dir>]`: verifies generated files at `<repo>/.codex/agents` or `<dir>`
 * - `--verify`: validates `agents/*.md` and TOML rendering in memory with zero disk writes
 *
 * Exit codes: 0 = synced/valid/matching, 1 = mismatch, invalid input, or CLI usage error
 */

'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { frontmatterYamlErrors, parseFrontmatter } = require('./lib/skill-lint');

const ROOT = path.resolve(__dirname, '..');
const USAGE = 'Usage: node scripts/sync-agents.js [--out <dir>] [--check] | --verify';

function toPosix(root, file) {
  return path.relative(root, file).split(path.sep).join('/');
}

function stripFrontmatterBody(content) {
  const match = content.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n/);
  if (!match) return null;
  return content.slice(match[0].length).replace(/\r\n/g, '\n').trim();
}

function isForbiddenTomlControlChar(code) {
  return (code >= 0x00 && code <= 0x08) || (code >= 0x0b && code <= 0x1f) || code === 0x7f;
}

function hasForbiddenLiteralChars(text) {
  for (let i = 0; i < text.length; i++) {
    if (isForbiddenTomlControlChar(text.charCodeAt(i))) {
      return true;
    }
  }
  return false;
}

function formatTomlBasicString(value) {
  return JSON.stringify(value.replace(/\r\n/g, '\n'));
}

function escapeTomlMultilineBasic(text) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const code = text.charCodeAt(i);
    if (ch === '\\') {
      out += '\\\\';
    } else if (ch === '"') {
      out += '\\"';
    } else if (code === 0x08) {
      out += '\\b';
    } else if (code === 0x0c) {
      out += '\\f';
    } else if (isForbiddenTomlControlChar(code)) {
      out += `\\u${code.toString(16).padStart(4, '0')}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function formatDeveloperInstructions(body) {
  if (!body.includes("'''") && !hasForbiddenLiteralChars(body)) {
    return `'''\n${body}\n'''`;
  }
  return `"""\n${escapeTomlMultilineBasic(body)}\n"""`;
}

function renderCodexAgentToml({ name, description, body }) {
  return [
    `# Generated from agents/${name}.md by scripts/sync-agents.js — do not edit by hand.`,
    `name = ${formatTomlBasicString(name)}`,
    `description = ${formatTomlBasicString(description)}`,
    `developer_instructions = ${formatDeveloperInstructions(body)}`,
    '',
  ].join('\n');
}

function loadPersonas(agentsDir) {
  if (!fs.existsSync(agentsDir)) return [];
  const files = fs.readdirSync(agentsDir)
    .filter((file) => file.endsWith('.md') && !/^readme\.md$/i.test(file))
    .sort();

  return files.map((fileName) => {
    const stem = fileName.slice(0, -'.md'.length);
    const fullPath = path.join(agentsDir, fileName);
    const content = fs.readFileSync(fullPath, 'utf8');
    const fm = parseFrontmatter(content);
    if (!fm) {
      throw new Error(`agents/${fileName}: missing or malformed YAML frontmatter`);
    }
    const yamlErrors = frontmatterYamlErrors(content);
    if (yamlErrors.length > 0) {
      throw new Error(`agents/${fileName}: ${yamlErrors[0]}`);
    }
    if (!fm.name) {
      throw new Error(`agents/${fileName}: frontmatter missing required field 'name'`);
    }
    if (fm.name !== stem) {
      throw new Error(`agents/${fileName}: frontmatter name '${fm.name}' does not match file stem '${stem}'`);
    }
    if (!fm.description) {
      throw new Error(`agents/${fileName}: frontmatter missing required field 'description'`);
    }
    const body = stripFrontmatterBody(content);
    if (!body) {
      throw new Error(`agents/${fileName}: persona body is empty`);
    }
    return {
      name: fm.name,
      description: fm.description,
      body,
    };
  });
}

function expandHomeDir(rawDir) {
  if (rawDir === '~') return os.homedir();
  if (rawDir.startsWith('~/') || (process.platform === 'win32' && rawDir.startsWith('~\\'))) {
    return path.join(os.homedir(), rawDir.slice(2));
  }
  return rawDir;
}

function resolveOutDir(rawOut, root, cwd) {
  if (rawOut === null) {
    return { targetDir: path.join(root, '.codex', 'agents'), isRepoOwned: true };
  }
  return {
    targetDir: path.resolve(cwd, expandHomeDir(rawOut)),
    isRepoOwned: false,
  };
}

function lstatIfExists(targetPath) {
  try {
    return fs.lstatSync(targetPath);
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

function assertNotSymlinkTarget(filePath) {
  const stat = lstatIfExists(filePath);
  if (!stat) return;
  if (stat.isSymbolicLink()) {
    throw new Error(`Refusing to follow symlink at target path: ${filePath}`);
  }
  if (stat.isDirectory()) {
    throw new Error(`Refusing to overwrite directory at target path: ${filePath}`);
  }
}

function ensureSafeOutputDir(targetDir, { create }) {
  const stat = lstatIfExists(targetDir);
  if (stat) {
    if (stat.isSymbolicLink()) {
      throw new Error(`Refusing to use symlink as output directory: ${targetDir}`);
    }
    if (!stat.isDirectory()) {
      throw new Error(`Output path exists and is not a directory: ${targetDir}`);
    }
    return;
  }
  if (create) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
}

function expectedFiles(root, targetDir) {
  const personas = loadPersonas(path.join(root, 'agents'));
  const files = new Map();
  for (const persona of personas) {
    const target = path.join(targetDir, `${persona.name}.toml`);
    files.set(target, Buffer.from(renderCodexAgentToml(persona), 'utf8'));
  }
  return files;
}

function displayTargetPath(root, file, isRepoOwned) {
  return isRepoOwned ? toPosix(root, file) : file;
}

function check(root, targetDir, { isRepoOwned }) {
  ensureSafeOutputDir(targetDir, { create: false });
  const files = expectedFiles(root, targetDir);
  const problems = [];

  for (const [file, content] of files) {
    const label = displayTargetPath(root, file, isRepoOwned);
    const stat = lstatIfExists(file);
    if (!stat) {
      problems.push(`missing  ${label}`);
    } else if (stat.isSymbolicLink() || !stat.isFile() || !fs.readFileSync(file).equals(content)) {
      problems.push(`stale    ${label}`);
    }
  }

  if (isRepoOwned && fs.existsSync(targetDir)) {
    for (const entry of fs.readdirSync(targetDir).sort()) {
      const file = path.join(targetDir, entry);
      if (!files.has(file)) {
        problems.push(`unused   ${displayTargetPath(root, file, true)}`);
      }
    }
  }

  for (const problem of problems) console.log(`  ✗  ${problem}`);
  if (problems.length > 0) {
    const rerun = isRepoOwned ? 'node scripts/sync-agents.js' : `node scripts/sync-agents.js --out ${targetDir}`;
    console.log(`\n${problems.length} Codex agent file(s) out of date. Run: ${rerun}`);
    process.exit(1);
  }

  console.log(`${files.size} Codex agent file(s) match.`);
}

function sync(root, targetDir, { isRepoOwned }) {
  const files = expectedFiles(root, targetDir);
  ensureSafeOutputDir(targetDir, { create: true });

  for (const file of files.keys()) {
    assertNotSymlinkTarget(file);
  }

  if (isRepoOwned) {
    for (const entry of fs.readdirSync(targetDir)) {
      const existing = path.join(targetDir, entry);
      if (!files.has(existing)) {
        fs.rmSync(existing, { recursive: true, force: true });
      }
    }
  }

  for (const [file, content] of files) {
    fs.writeFileSync(file, content);
  }

  const destLabel = isRepoOwned ? '.codex/agents' : targetDir;
  console.log(`Synced ${files.size} Codex agent file(s) to ${destLabel}.`);
}

function verify(root) {
  const personas = loadPersonas(path.join(root, 'agents'));
  for (const persona of personas) {
    renderCodexAgentToml(persona);
  }
  console.log(`Verified ${personas.length} Codex agent definition(s).`);
}

function parseCliArgs(args) {
  let checkMode = false;
  let verifyMode = false;
  let outDir = null;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--check') {
      if (checkMode) throw new Error(USAGE);
      checkMode = true;
    } else if (arg === '--verify') {
      if (verifyMode) throw new Error(USAGE);
      verifyMode = true;
    } else if (arg === '--out') {
      if (outDir !== null || i + 1 >= args.length) throw new Error(USAGE);
      const val = args[++i];
      if (!val || val.startsWith('--')) throw new Error(USAGE);
      outDir = val;
    } else if (arg.startsWith('--out=')) {
      if (outDir !== null) throw new Error(USAGE);
      const val = arg.slice('--out='.length);
      if (!val) throw new Error(USAGE);
      outDir = val;
    } else {
      throw new Error(USAGE);
    }
  }

  if (verifyMode && (checkMode || outDir !== null)) {
    throw new Error(USAGE);
  }

  return { checkMode, verifyMode, outDir };
}

function main() {
  const { checkMode, verifyMode, outDir } = parseCliArgs(process.argv.slice(2));
  if (verifyMode) {
    verify(ROOT);
    return;
  }

  const { targetDir, isRepoOwned } = resolveOutDir(outDir, ROOT, process.cwd());
  if (checkMode) {
    check(ROOT, targetDir, { isRepoOwned });
    return;
  }

  sync(ROOT, targetDir, { isRepoOwned });
}

if (require.main === module) {
  try {
    main();
  } catch (err) {
    const msg = err.message === USAGE ? USAGE : `ERROR: ${err.message}`;
    console.error(msg);
    process.exit(1);
  }
}

module.exports = {
  parseCliArgs,
  renderCodexAgentToml,
  resolveOutDir,
  stripFrontmatterBody,
};
