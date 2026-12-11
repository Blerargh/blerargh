// Package and config safety check. Fails when a lockfile entry is not its own package's tarball
// on the npm registry, has no integrity hash, or runs a script at install time, when a shrinkwrap
// replaces the lockfile or .npmrc holds a setting outside its short allowed list, and when a config
// file exposes the dev or preview server beyond localhost.
// Usage: node scripts/lockfile-check.mjs [repository root]. Exits 1 on any finding.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? process.cwd();
const REGISTRY = 'https://registry.npmjs.org/';
const SCRIPT_ALLOWED = new Set(['fsevents']); // macOS only and optional; scripts are off anyway
// Any host setting counts: a false alarm is cheaper than a server left open to the network.
const EXPOSURE = /\bhost\s*:|--host\b|\ballowedHosts\b/;
const CONFIG_FILES = /^(package\.json|astro\.config\.\w+|playwright\.config\.\w+)$/;
// The only .npmrc settings allowed. Any other key can change what npm installs (a registry, a proxy,
// strict-ssl=false, an offline cache). A pinned setting must be present, because without it npm
// falls back to its default: scripts run and any tarball host is accepted.
const NPMRC_PINNED = new Map([['ignore-scripts', 'true'], ['allow-git', 'none'], ['allow-remote', 'none']]);
const NPMRC_FREE = new Set(['min-release-age', 'save-exact', 'engine-strict']);
const PLAIN_VERSION = /^\d+\.\d+\.\d+([-+][0-9A-Za-z.+-]+)?$/;

// The name comes from the entry's path, so the entry cannot vouch for its own URL.
function identityFindings(path, name, entry) {
  const findings = [];
  if (entry.name !== undefined && entry.name !== name) {
    findings.push(`${path}: names a different package (${entry.name})`);
  }
  // An alias version such as npm:other@1.0.0 installs another package under this name.
  if (!PLAIN_VERSION.test(String(entry.version))) {
    findings.push(`${path}: version is not a plain version (${entry.version})`);
  }
  if (!entry.resolved) return findings;
  const version = String(entry.version).split('+')[0]; // tarball names omit build metadata
  const tarball = `${REGISTRY}${name}/-/${name.split('/').pop()}-${version}.tgz`;
  if (!entry.resolved.startsWith(REGISTRY)) {
    findings.push(`${path}: resolves outside the npm registry (${entry.resolved})`);
  } else if (entry.resolved !== tarball) {
    findings.push(`${path}: resolved URL is not the tarball of ${name}@${version} (${entry.resolved})`);
  }
  return findings;
}

function entryFindings(path, entry) {
  const name = path.split('node_modules/').pop();
  const findings = identityFindings(path, name, entry);
  // A package bundled inside its parent's tarball is covered by the parent's hash.
  if (!entry.integrity && !entry.inBundle) findings.push(`${path}: no integrity hash`);
  if (entry.hasInstallScript && !SCRIPT_ALLOWED.has(name)) {
    findings.push(`${path}: has an install script`);
  }
  return findings;
}

function lockfileFindings(packages) {
  return Object.entries(packages)
    .filter(([path, entry]) => path !== '' && !entry.link)
    .flatMap(([path, entry]) => entryFindings(path, entry));
}

const unquote = (text) => text.trim().replace(/^["']|["']$/g, '');

// The key and value of an .npmrc line as npm reads them: cut at a comment mark, unquoted, the key without "[]".
function npmrcSetting(line) {
  const [key, ...rest] = line.split('=');
  return [unquote(key.split(/[#;]/)[0]).replace(/\[\]$/, ''), unquote(rest.join('=').split(/[#;]/)[0])];
}

function npmrcFindings() {
  const npmrc = join(root, '.npmrc');
  const lines = existsSync(npmrc) ? readFileSync(npmrc, 'utf8').split(/[\r\n]+/) : [];
  const settings = new Map(lines.map(npmrcSetting).filter(([key]) => key !== ''));
  const findings = [...settings.keys()]
    .filter((key) => !NPMRC_PINNED.has(key) && !NPMRC_FREE.has(key))
    .map((key) => `.npmrc: unexpected setting ${key}`);
  for (const [key, value] of NPMRC_PINNED) {
    if (settings.get(key) !== value) findings.push(`.npmrc: ${key} must be ${value}`);
  }
  return findings;
}

function redirectFindings() {
  // npm installs from a shrinkwrap in preference to package-lock.json.
  const shrinkwrap = existsSync(join(root, 'npm-shrinkwrap.json'));
  return [...(shrinkwrap ? ['npm-shrinkwrap.json: replaces package-lock.json'] : []), ...npmrcFindings()];
}

function configFindings() {
  const files = readdirSync(root).filter((file) => CONFIG_FILES.test(file));
  const exposed = files
    .filter((file) => EXPOSURE.test(readFileSync(join(root, file), 'utf8')))
    .map((file) => `${file}: exposes a dev or preview server beyond localhost`);
  const noAstroConfig = files.some((file) => file.startsWith('astro.config.')) ? [] : ['astro.config.*: not found'];
  return [...exposed, ...noAstroConfig];
}

const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8'));
const findings = [...lockfileFindings(lock.packages), ...redirectFindings(), ...configFindings()];
for (const finding of findings) console.log(finding);
console.log(`${Object.keys(lock.packages).length - 1} packages checked, ${findings.length} findings`);
process.exit(findings.length === 0 ? 0 : 1);
