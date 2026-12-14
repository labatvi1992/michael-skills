#!/usr/bin/env node
/**
 * sync-codex-agents.js
 *
 * Generates Codex custom subagent definitions in `.codex/agents/*.toml` from
 * the canonical persona definitions in `agents/*.md` (excluding index files
 * such as `README.md`).
 *
 * `.codex/agents/` belongs to this script: a default run rewrites it, and
 * `--check` exits 1 if it differs from what a run would write.
 *
 * Exit codes: 0 = in sync / synced, 1 = out of sync (--check) or invalid source
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { frontmatterYamlErrors, parseFrontmatter } = require('./lib/skill-lint');

const ROOT = path.resolve(__dirname, '..');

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
    `# Generated from agents/${name}.md by scripts/sync-codex-agents.js — do not edit by hand.`,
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

function expectedFiles(root) {
  const agentsDir = path.join(root, 'agents');
  const codexAgentsDir = path.join(root, '.codex', 'agents');
  const personas = loadPersonas(agentsDir);
  const files = new Map();
  for (const persona of personas) {
    const target = path.join(codexAgentsDir, `${persona.name}.toml`);
    files.set(target, Buffer.from(renderCodexAgentToml(persona), 'utf8'));
  }
  return { codexAgentsDir, files };
}

function check(root) {
  const { codexAgentsDir, files } = expectedFiles(root);
  const problems = [];

  for (const [file, content] of files) {
    if (!fs.existsSync(file)) {
      problems.push(`missing  ${toPosix(root, file)}`);
    } else if (!fs.readFileSync(file).equals(content)) {
      problems.push(`stale    ${toPosix(root, file)}`);
    }
  }

  if (fs.existsSync(codexAgentsDir)) {
    for (const entry of fs.readdirSync(codexAgentsDir).sort()) {
      const file = path.join(codexAgentsDir, entry);
      if (!files.has(file)) {
        problems.push(`unused   ${toPosix(root, file)}`);
      }
    }
  }

  for (const problem of problems) console.log(`  ✗  ${problem}`);
  if (problems.length > 0) {
    console.log(`\n${problems.length} Codex agent file(s) out of date. Run: node scripts/sync-codex-agents.js`);
    process.exit(1);
  }

  console.log(`${files.size} Codex agent files match.`);
}

function sync(root) {
  const { codexAgentsDir, files } = expectedFiles(root);
  fs.mkdirSync(codexAgentsDir, { recursive: true });

  for (const entry of fs.readdirSync(codexAgentsDir)) {
    const existing = path.join(codexAgentsDir, entry);
    if (!files.has(existing)) {
      fs.rmSync(existing, { recursive: true, force: true });
    }
  }

  for (const [file, content] of files) {
    fs.writeFileSync(file, content);
  }

  console.log(`Synced ${files.size} Codex agent files.`);
}

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    sync(ROOT);
    return;
  }
  if (args.length === 1 && args[0] === '--check') {
    check(ROOT);
    return;
  }
  console.error('Usage: node scripts/sync-codex-agents.js [--check]');
  process.exit(1);
}

if (require.main === module) {
  try {
    main();
  } catch (err) {
    console.error(`ERROR: ${err.message}`);
    process.exit(1);
  }
}

module.exports = {
  renderCodexAgentToml,
  stripFrontmatterBody,
};
