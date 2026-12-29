import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { zstdCompressSync } from 'node:zlib';
import { afterEach, expect, it, vi } from 'vitest';
import { bundledBun, materialize } from 'plugin/bundle.js';
import { BINARY, binOverride, executable } from 'plugin/identity.js';

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { force: true, recursive: true });
});
function fixture(file = 'sdk') {
  const root = mkdtempSync(join(tmpdir(), 'omp bundle '));
  roots.push(root);
  const cache = join(root, 'cache');
  const manifest: Record<string, string> = {};
  for (const name of ['sdk', 'bridge', 'bun-linux-x64', 'omp-linux-x64']) {
    const path = name === 'sdk' ? file : name;
    const bytes = zstdCompressSync(JSON.stringify([[path, 1]]) + '\nx');
    writeFileSync(join(root, `${name}.zst`), bytes);
    manifest[name] = createHash('sha256').update(bytes).digest('hex');
  }
  writeFileSync(join(root, 'manifest.json'), JSON.stringify(manifest));
  return { root, cache, launch: () => materialize(root, cache, 'linux-x64') };
}

it('selects only supported Bun packages', () => {
  expect(bundledBun('linux', 'x64')).toBe('bun-linux-x64');
  expect(bundledBun('darwin', 'arm64')).toBe('bun-darwin-aarch64');
  expect(bundledBun('linux', 'arm64')).toBeUndefined();
});

it('reuses one private runtime without writing into the installation', () => {
  const { root, launch } = fixture();
  const path = launch();
  expect(readFileSync(join(path, 'bridge'), 'utf8')).toBe('x');
  rmSync(join(root, 'bridge.zst'));
  expect(launch()).toBe(path);
});

it('rejects corrupt data and removes partial extractions', () => {
  const { root, cache, launch } = fixture();
  writeFileSync(join(root, 'bridge.zst'), 'corrupt');
  expect(launch).toThrow('Checksum mismatch');
  expect(readdirSync(cache)).toEqual([]);
});

it.each(['../outside', '/absolute', 'foo/../outside', 'foo\\bar'])('refuses %s', file => {
  expect(fixture(file).launch).toThrow('Invalid bundle path');
});

it('does not follow a redirected cache', () => {
  const { root, cache, launch } = fixture();
  mkdirSync(join(root, 'redirect'));
  symlinkSync(join(root, 'redirect'), cache);
  expect(launch).toThrow('private directory');
});

it('keeps the explicit companion override separate from the bundled default and dry-run mode', () => {
  try {
    vi.stubEnv('HSQ_OMP_SDK_BIN', undefined);
    vi.stubEnv('HSQ_DRY_RUN', '1');
    expect(binOverride()).toBeUndefined();
    expect(executable()).toBe(BINARY);
    vi.stubEnv('HSQ_OMP_SDK_BIN', '/opt/custom-sdk');
    expect(executable()).toBe('/opt/custom-sdk');
  } finally {
    vi.unstubAllEnvs();
  }
});
