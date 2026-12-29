#!/usr/bin/env node
import { homedir } from 'node:os';
import { join } from 'node:path';
import { bundledBun, cachePath, materialize } from './bundle.js';
// Replace the launcher so signals, RPC pipes and exit codes belong to the SDK.
const pkg = bundledBun(process.platform, process.arch);
if (!pkg || !process.execve)
    throw new Error('Unsupported runtime. Use Node 24.21+ on Linux x64 or Apple Silicon.');
const dir = materialize(join(import.meta.dirname, 'bundle'), cachePath(homedir()), `${process.platform}-${process.arch}`);
const bun = join(dir, 'node_modules', '@oven', pkg, 'bin', 'bun');
process.execve(bun, [bun, '--no-env-file', '--no-install', join(dir, 'squawk-omp-sdk.mjs'), ...process.argv.slice(2)], process.env);
