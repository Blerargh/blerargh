import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const registry = 'https://registry.npmjs.org/';
const goodEntry = { version: '1.0.0', resolved: `${registry}foo/-/foo-1.0.0.tgz`, integrity: 'sha512-abc' };
const otherTarball = `${registry}bar/-/bar-1.0.0.tgz`;
const goodConfig = 'export default {};\n';
const goodNpmrc = 'ignore-scripts=true\nallow-git=none\nallow-remote=none\n';

const folders = [];
test.afterAll(() => {
  for (const folder of folders) rmSync(folder, { recursive: true, force: true });
});

function spawnGate(...args) {
  const { status, stdout } = spawnSync('node', ['scripts/lockfile-check.mjs', ...args], { encoding: 'utf8' });
  return { status, stdout };
}

// Runs the gate on a folder holding one lockfile entry, one Astro config unless it is null, a safe
// .npmrc unless extraFiles replaces it, and any extra files.
function runGate(entry, config = goodConfig, extraFiles = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'lockfile-check-'));
  folders.push(folder);
  writeFileSync(join(folder, 'package-lock.json'), JSON.stringify({ packages: { '': {}, 'node_modules/foo': entry } }));
  if (config !== null) writeFileSync(join(folder, 'astro.config.ts'), config);
  const files = { '.npmrc': goodNpmrc, ...extraFiles };
  for (const [file, text] of Object.entries(files)) writeFileSync(join(folder, file), text);
  return spawnGate(folder);
}

const passes = [
  ['a lockfile from the registry with hashes and no install scripts, and a plain config', goodEntry, {}],
  ['a version with build metadata, which the tarball name omits', { ...goodEntry, version: '1.0.0+build.1' }, {}],
  ['an .npmrc that only mentions the registry in comments', goodEntry, { '.npmrc': `# the npm registry\n; registry=x\n${goodNpmrc}` }],
  ['an .npmrc with the other settings the repository uses', goodEntry, { '.npmrc': `${goodNpmrc}min-release-age=7\nsave-exact=true\nengine-strict=true\n` }],
];

for (const [name, entry, files] of passes) {
  test(`${name} passes the gate`, () => {
    const { status, stdout } = runGate(entry, goodConfig, files);

    expect(status).toBe(0);
    expect(stdout).toContain('1 packages checked, 0 findings');
  });
}

test('the repository lockfile and config pass the gate', () => {
  const { status, stdout } = spawnGate();

  expect(stdout).toContain(' packages checked, 0 findings');
  expect(status).toBe(0);
});

const notItsTarball = 'is not the tarball of foo@1.0.0';
const aliased = 'version is not a plain version (npm:bar@1.0.0)';
const unexpected = (key) => `.npmrc: unexpected setting ${key}`;
const failures = [
  ['an entry that does not resolve to the npm registry', { ...goodEntry, resolved: 'https://evil.example/foo.tgz' }, goodConfig, 'resolves outside the npm registry'],
  ['an entry without an integrity hash', { ...goodEntry, integrity: undefined }, goodConfig, 'no integrity hash'],
  ['an entry that runs an install script', { ...goodEntry, hasInstallScript: true }, goodConfig, 'has an install script'],
  ['a config that exposes the dev server', goodEntry, 'export default { server: { host: true } };\n', 'exposes a dev or preview server'],
  ['a missing Astro config', goodEntry, null, 'astro.config.*: not found'],
  ['an entry that resolves to another registry package', { ...goodEntry, resolved: otherTarball }, goodConfig, notItsTarball],
  ['an entry named for another package', { ...goodEntry, name: 'bar' }, goodConfig, 'names a different package (bar)'],
  ['an entry whose name field matches a swapped tarball', { ...goodEntry, name: 'bar', resolved: otherTarball }, goodConfig, notItsTarball],
  ['an entry aliased to another package', { version: 'npm:bar@1.0.0', integrity: 'sha512-abc' }, goodConfig, aliased],
  ['a bundled entry aliased to another package', { version: 'npm:bar@1.0.0', inBundle: true }, goodConfig, aliased],
  ['a shrinkwrap file', goodEntry, goodConfig, 'npm-shrinkwrap.json: replaces package-lock.json', { 'npm-shrinkwrap.json': '{}' }],
  ['an .npmrc that sets the registry', goodEntry, goodConfig, unexpected('registry'), { '.npmrc': `${goodNpmrc}registry=https://evil.example/\n` }],
  ['an .npmrc that sets a scoped registry', goodEntry, goodConfig, unexpected('@types:registry'), { '.npmrc': `${goodNpmrc}@types:registry = https://evil.example/\n` }],
  ['an .npmrc that rewrites registry hosts', goodEntry, goodConfig, unexpected('replace-registry-host'), { '.npmrc': `${goodNpmrc.replaceAll('\n', '\r\n')}"replace-registry-host"=always\r\n` }],
  ['an .npmrc that routes installs through a proxy', goodEntry, goodConfig, unexpected('https-proxy'), { '.npmrc': `${goodNpmrc}https-proxy=http://evil.example:8080\n` }],
  ['an .npmrc that allows remote tarballs', goodEntry, goodConfig, '.npmrc: allow-remote must be none', { '.npmrc': 'ignore-scripts=true\nallow-git=none\nallow-remote=all\n' }],
  ['an .npmrc without ignore-scripts', goodEntry, goodConfig, '.npmrc: ignore-scripts must be true', { '.npmrc': 'allow-git=none\nallow-remote=none\n' }],
];

for (const [name, entry, config, message, files] of failures) {
  test(`${name} fails the gate and is named`, () => {
    const { status, stdout } = runGate(entry, config, files);

    expect(status).toBe(1);
    expect(stdout).toContain(message);
  });
}
