import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, renameSync } from 'node:fs';

// hsq replaces all of dist/. Retain the locked archives across adapter builds,
// including failures and a retry after an interrupted build.
const saved = '.runtime-bundle';
if (existsSync('dist/bundle')) renameSync('dist/bundle', saved);
try {
  execFileSync('hsq', ['plugins', 'build'], { stdio: 'inherit' });
  chmodSync('dist/launch.js', 0o755);
  chmodSync('dist/dry-run.js', 0o755);
} finally {
  if (existsSync(saved)) renameSync(saved, 'dist/bundle');
}
