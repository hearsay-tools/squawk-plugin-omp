import { execFileSync } from 'node:child_process';

const run = (bin, ...args) => execFileSync(bin, args, { stdio: 'inherit' });
switch (process.argv[2]) {
  case '--static':
    run('npm', 'run', 'typecheck');
    run('npm', 'run', 'build');
    run('npm', 'run', 'check:package');
    break;
  case '--tests-only':
    run('squeal', 'run', '--all', '--force', '--wait', '60000');
    break;
  default:
    throw new Error('Expected --static or --tests-only');
}
