import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { zstdDecompressSync } from 'node:zlib';

const sha = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
export const cachePath = (home: string) => join(home, '.squawk-omp-sdk');

export function bundledBun(platform: string, arch: string): string | undefined {
  if (platform === 'linux' && arch === 'x64') return 'bun-linux-x64';
  if (platform === 'darwin' && arch === 'arm64') return 'bun-darwin-aarch64';
  return undefined;
}

function privateDirectory(path: string): boolean {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat) return false;
  if (!stat.isDirectory() || stat.uid !== process.getuid?.() || (stat.mode & 0o077)) {
    throw new Error(`Expected a private directory owned by this user: ${path}`);
  }
  return true;
}

function entryPath(dir: string, name: string): string {
  const parts = name.split('/');
  if (name.includes('\\') || parts.some(p => !p || p === '..' || p === '.')) throw new Error(`Invalid bundle path: ${name}`);
  return join(dir, name);
}

// The index describes regular files only. Create each once inside a fresh directory.
function unpack(bytes: Buffer, dir: string) {
  const raw = zstdDecompressSync(bytes, { maxOutputLength: 256 * 1024 * 1024 });
  const end = raw.indexOf(10);
  if (end < 0) throw new Error('Missing bundle index');
  const index: [string, number][] = JSON.parse(raw.toString('utf8', 0, end));
  let offset = end + 1;
  for (const [name, length] of index) {
    const path = entryPath(dir, name);
    if (!Number.isSafeInteger(length) || length < 0 || offset + length > raw.length) throw new Error(`Invalid size for ${name}`);
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    writeFileSync(path, raw.subarray(offset, offset + length), { flag: 'wx', mode: name.endsWith('/bin/bun') ? 0o700 : 0o600 });
    offset += length;
  }
  if (offset !== raw.length) throw new Error('Trailing bundle data');
}

function publish(stage: string, dest: string) {
  try {
    renameSync(stage, dest);
  } catch (error) {
    // Another probe may have completed the same extraction first.
    if (!['EEXIST', 'ENOTEMPTY'].includes((error as NodeJS.ErrnoException).code ?? '') || !privateDirectory(dest)) throw error;
  }
}

export function materialize(bundle: string, cache: string, target: string): string {
  const manifest: Record<string, string> = JSON.parse(readFileSync(join(bundle, 'manifest.json'), 'utf8'));
  const names = ['sdk', 'bridge', `bun-${target}`, `omp-${target}`];
  const dest = join(cache, sha(JSON.stringify(names.map(name => [name, manifest[name]]))));
  mkdirSync(cache, { recursive: true, mode: 0o700 });
  privateDirectory(cache);
  if (privateDirectory(dest)) return dest;
  const stage = mkdtempSync(join(cache, '.stage-'));
  try {
    for (const name of names) {
      const bytes = readFileSync(join(bundle, `${name}.zst`));
      if (sha(bytes) !== manifest[name]) throw new Error(`Checksum mismatch for ${name}. Reinstall the OMP SDK plugin.`);
      unpack(bytes, stage);
    }
    publish(stage, dest);
    return dest;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
