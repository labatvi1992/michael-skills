"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const VALIDATOR = path.join(__dirname, "validate-versions.js");
const VERSION = "1.2.3";
const manifestPaths = [
  "plugin.json",
  ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json",
  ".codex-plugin/plugin.json",
];
const codexMarketplacePath = ".agents/plugins/marketplace.json";

function writeManifest(root, manifestPath, version) {
  const file = path.join(root, manifestPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let manifest;
  if (manifestPath === ".claude-plugin/marketplace.json") {
    manifest = { plugins: [{ name: "michael-skills", version }] };
  } else if (manifestPath === ".codex-plugin/plugin.json") {
    manifest = {
      name: "michael-skills",
      version,
      description: "Engineering skills",
      skills: "./skills/",
      interface: {
        displayName: "Michael Skills",
        shortDescription: "SDLC engineering skills",
      },
    };
  } else {
    manifest = { name: "michael-skills", version };
  }
  fs.writeFileSync(file, JSON.stringify(manifest));
}

function writeCodexMarketplace(root, payload) {
  const file = path.join(root, codexMarketplacePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof payload === "string" ? payload : JSON.stringify(payload));
}

function defaultCodexMarketplace() {
  return {
    name: "michael-skills",
    interface: { displayName: "Michael Skills" },
    plugins: [
      {
        name: "michael-skills",
        source: { source: "local", path: "./" },
        policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" },
        category: "Productivity",
      },
    ],
  };
}

function makeSandbox(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "validate-versions-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "skills"), { recursive: true });
  for (const manifestPath of manifestPaths) writeManifest(root, manifestPath, VERSION);
  writeCodexMarketplace(root, defaultCodexMarketplace());
  return root;
}

function run(root) {
  return spawnSync(process.execPath, [VALIDATOR], { cwd: root, encoding: "utf8" });
}

test("the CLI validates the repository manifests", () => {
  const result = run(path.join(__dirname, ".."));
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /All plugin manifests use version .+\./);
});

test("the CLI accepts matching plugin and marketplace versions", (t) => {
  const result = run(makeSandbox(t));
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(result.stdout.trim(), `All plugin manifests use version ${VERSION}.`);
  assert.equal(result.stderr, "");
});

for (const manifestPath of manifestPaths) {
  for (const problem of ["mismatched version", "missing version", "missing file", "malformed JSON"]) {
    test(`the CLI rejects ${problem} in ${manifestPath}`, (t) => {
      const root = makeSandbox(t);
      const file = path.join(root, manifestPath);
      if (problem === "mismatched version") writeManifest(root, manifestPath, "9.9.9");
      if (problem === "missing version") writeManifest(root, manifestPath, undefined);
      if (problem === "missing file") fs.rmSync(file);
      if (problem === "malformed JSON") fs.writeFileSync(file, '{"version":');
      const result = run(root);
      assert.equal(result.status, 1, result.stdout + result.stderr);
      assert.equal(result.stdout, "");
      if (problem === "malformed JSON") {
        assert.match(result.stderr, /SyntaxError/);
      } else if (problem === "missing file") {
        assert.match(result.stderr, /ENOENT/);
      } else if (manifestPath === "plugin.json" && problem === "missing version") {
        assert.match(result.stderr, /plugin\.json is missing a version field/);
      } else {
        assert.match(result.stderr, /has version .*; expected /);
        assert.ok(result.stderr.includes(manifestPath === "plugin.json" ? ".claude-plugin/plugin.json" : manifestPath));
      }
    });
  }
}

for (const version of ["", null, 123, {}, "not-a-version"]) {
  test(`the CLI rejects an invalid downstream version: ${JSON.stringify(version)}`, (t) => {
    const root = makeSandbox(t);
    writeManifest(root, ".claude-plugin/plugin.json", version);
    const result = run(root);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, /\.claude-plugin\/plugin\.json has version .*; expected 1\.2\.3/);
  });
}

test("the CLI rejects .codex-plugin/plugin.json when skills directory is missing", (t) => {
  const root = makeSandbox(t);
  fs.rmSync(path.join(root, "skills"), { recursive: true, force: true });
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /\.codex-plugin\/plugin\.json skills path .* does not exist/);
});

test("the CLI rejects .codex-plugin/plugin.json when skills path escapes repository", (t) => {
  const root = makeSandbox(t);
  const file = path.join(root, ".codex-plugin/plugin.json");
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  data.skills = "../";
  fs.writeFileSync(file, JSON.stringify(data));
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /skills path .* must stay inside the repository/);
});

test("the CLI rejects .codex-plugin/plugin.json when shortDescription exceeds 30 characters", (t) => {
  const root = makeSandbox(t);
  const file = path.join(root, ".codex-plugin/plugin.json");
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  data.interface.shortDescription = "1234567890123456789012345678901";
  fs.writeFileSync(file, JSON.stringify(data));
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /shortDescription exceeds 30 characters/);
});

test("the CLI rejects missing .agents/plugins/marketplace.json", (t) => {
  const root = makeSandbox(t);
  fs.rmSync(path.join(root, codexMarketplacePath));
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /ENOENT/);
});

test("the CLI rejects malformed .agents/plugins/marketplace.json", (t) => {
  const root = makeSandbox(t);
  writeCodexMarketplace(root, '{"plugins":');
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /SyntaxError/);
});

test("the CLI rejects .agents/plugins/marketplace.json missing michael-skills local entry", (t) => {
  const root = makeSandbox(t);
  writeCodexMarketplace(root, {
    name: "michael-skills",
    plugins: [{ name: "other", source: { source: "local", path: "./other" } }],
  });
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /\.agents\/plugins\/marketplace\.json must include plugin "michael-skills"/);
});

test("the CLI rejects .agents/plugins/marketplace.json with non-root source path", (t) => {
  const root = makeSandbox(t);
  const market = defaultCodexMarketplace();
  market.plugins[0].source.path = "./plugins/michael-skills";
  writeCodexMarketplace(root, market);
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /\.agents\/plugins\/marketplace\.json plugin "michael-skills" must use source\.source === "local" and source\.path === "\.\/"/);
});
