#!/usr/bin/env node

"use strict";

const { existsSync, readFileSync, statSync } = require("node:fs");
const path = require("node:path");

const manifestPaths = [
  "plugin.json",
  ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json",
  ".codex-plugin/plugin.json",
];

const CODEX_SHORT_DESCRIPTION_MAX = 30;

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, "utf8"));
}

function readManifestVersion(manifest) {
  return manifest.version ?? manifest.plugins?.[0]?.version;
}

function validateCodexPlugin(codexManifest) {
  const skillsPath = codexManifest.skills;
  if (typeof skillsPath !== "string" || skillsPath.length === 0) {
    throw new Error(".codex-plugin/plugin.json is missing a skills path");
  }
  const cwd = process.cwd();
  const resolvedSkills = path.resolve(cwd, skillsPath);
  const relSkills = path.relative(cwd, resolvedSkills);
  if (relSkills.startsWith("..") || path.isAbsolute(relSkills)) {
    throw new Error(`.codex-plugin/plugin.json skills path "${skillsPath}" must stay inside the repository`);
  }
  if (!existsSync(resolvedSkills) || !statSync(resolvedSkills).isDirectory()) {
    throw new Error(`.codex-plugin/plugin.json skills path "${skillsPath}" does not exist`);
  }

  const shortDesc = codexManifest.interface?.shortDescription;
  if (shortDesc !== undefined) {
    if (typeof shortDesc !== "string") {
      throw new Error(".codex-plugin/plugin.json interface.shortDescription must be a string");
    }
    if (shortDesc.length > CODEX_SHORT_DESCRIPTION_MAX) {
      throw new Error(
        `.codex-plugin/plugin.json interface.shortDescription exceeds ${CODEX_SHORT_DESCRIPTION_MAX} characters (${shortDesc.length})`,
      );
    }
  }
}

function validateCodexMarketplace(marketplacePath) {
  const marketplace = readJson(marketplacePath);
  if (typeof marketplace.name !== "string" || marketplace.name.length === 0) {
    throw new Error(`${marketplacePath} is missing a name field`);
  }
  if (!Array.isArray(marketplace.plugins)) {
    throw new Error(`${marketplacePath} must define a plugins array`);
  }
  const entry = marketplace.plugins.find((plugin) => plugin && plugin.name === "michael-skills");
  if (!entry) {
    throw new Error(`${marketplacePath} must include plugin "michael-skills"`);
  }
  if (entry.source?.source !== "local" || entry.source?.path !== "./") {
    throw new Error(
      `${marketplacePath} plugin "michael-skills" must use source.source === "local" and source.path === "./"`,
    );
  }
}

const rootManifest = readJson("plugin.json");
const expectedVersion = readManifestVersion(rootManifest);
if (!expectedVersion) {
  throw new Error("plugin.json is missing a version field");
}

for (const manifestPath of manifestPaths) {
  const manifest = manifestPath === "plugin.json" ? rootManifest : readJson(manifestPath);
  const version = readManifestVersion(manifest);
  if (version !== expectedVersion) {
    throw new Error(
      `${manifestPath} has version ${version ?? "<missing>"}; expected ${expectedVersion}`,
    );
  }
  if (manifestPath === ".codex-plugin/plugin.json") {
    validateCodexPlugin(manifest);
  }
}

validateCodexMarketplace(".agents/plugins/marketplace.json");

console.log(`All plugin manifests use version ${expectedVersion}.`);
