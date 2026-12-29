import { fileURLToPath } from 'node:url';
import { bundledBun } from './bundle.js';
import { productEnv } from '@hearsay-tools/squawk/plugin';
export const RUNNER_ID = 'omp-sdk';
export const BINARY = bundledBun(process.platform, process.arch)
    ? fileURLToPath(new URL('./launch.js', import.meta.url)) : 'squawk-omp-sdk';
export const binOverride = () => productEnv('OMP_SDK_BIN');
export const executable = () => binOverride() ?? BINARY;
export const installHint = 'Install OMP SDK from Marketplace on Linux x64 or Apple Silicon, or set HSQ_OMP_SDK_BIN.';
