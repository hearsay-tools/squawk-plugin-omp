import { productEnv } from '@hearsay-tools/squawk/plugin';

export const RUNNER_ID = 'omp-sdk';
export const BINARY = 'squawk-omp-sdk';
export const binOverride = () => productEnv('OMP_SDK_BIN');
export const executable = () => binOverride() ?? BINARY;
export const installHint = 'Install the Bun companion from https://github.com/hearsay-tools/squawk-plugin-omp and run `squawk-omp-sdk login`.';
