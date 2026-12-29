// Build on Linux. npm verifies each package against the committed lockfile.
// Compare the uncompressed records in CI so zstd version changes do not matter.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { constants, zstdCompressSync, zstdDecompressSync } from 'node:zlib';
import assert from 'node:assert/strict';

const write = process.argv[2] === '--write';
assert(write || process.argv[2] === '--verify');
const out = 'dist/bundle';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = {};

// One JSON line of [relative path, length] pairs, then the files in order.
// No link targets, ownership, local timestamps or permissions in the format.
function archive(root, files) {
  const data = files.map(file => readFileSync(join(root, file)));
  const index = files.map((name, i) => [name, data[i].length]);
  return Buffer.concat([Buffer.from(JSON.stringify(index) + '\n'), ...data]);
}

function emit(name, bytes) {
  const path = join(out, `${name}.zst`);
  if (write) writeFileSync(path, zstdCompressSync(bytes, { params: { [constants.ZSTD_c_compressionLevel]: 18 } }));
  const packed = readFileSync(path);
  assert(zstdDecompressSync(packed, { maxOutputLength: bytes.length }).equals(bytes), `${name} differs from runtime sources`);
  manifest[name] = sha(packed);
  console.log(name, packed.length);
}

function dependencyFiles(root) {
  const entries = readdirSync(join(root, 'node_modules'), { recursive: true, withFileTypes: true });
  return entries.filter(entry => !entry.isDirectory()).map(entry => {
    assert(entry.isFile(), `Not a regular file: ${entry.name}`);
    return join(entry.parentPath, entry.name).slice(root.length + 1);
  }).filter(file => file !== 'node_modules/.package-lock.json' && !/\.(?:d\.[cm]?ts|map|tsbuildinfo)$/.test(file)).sort();
}

function platform(os, cpu) {
  const root = mkdtempSync(join(tmpdir(), 'omp-deps-'));
  try {
    for (const file of ['package.json', 'package-lock.json']) copyFileSync(join('runtime', file), join(root, file));
    // npm cannot infer Linux libc on macOS and would omit the optional Bun package.
    const platformFlags = [`--os=${os}`, `--cpu=${cpu}`];
    if (os === 'linux') platformFlags.push('--libc=glibc');
    execFileSync('npm', ['ci', ...platformFlags, '--ignore-scripts', '--no-bin-links', '--no-audit', '--no-fund'],
      { cwd: root, stdio: 'inherit' });
    const files = dependencyFiles(root);
    const target = `${os}-${cpu}`;
    const bun = files.filter(p => p.startsWith('node_modules/@oven/'));
    const native = files.filter(p => p.startsWith('node_modules/@oh-my-pi/pi-natives-'));
    assert(bun.some(p => p.endsWith('/bin/bun')) && native.some(p => p.endsWith('.node')));
    emit(`bun-${target}`, archive(root, bun));
    emit(`omp-${target}`, archive(root, native));
    const common = archive(root, files.filter(p => !bun.includes(p) && !native.includes(p)));
    if (os === 'linux') emit('sdk', common);
    else assert(zstdDecompressSync(readFileSync(join(out, 'sdk.zst'))).equals(common), 'SDK depends on platform');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

mkdirSync(out, { recursive: true });
platform('linux', 'x64');
platform('darwin', 'arm64');
emit('bridge', archive('runtime', ['BUN-LICENSE.md', 'client.mjs', 'session.mjs', 'squawk-omp-sdk.mjs', 'package.json']));
const manifestPath = join(out, 'manifest.json');
if (write) writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
assert.deepEqual(JSON.parse(readFileSync(manifestPath)), manifest);
