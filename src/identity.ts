import { fileURLToPath } from 'node:url';
import { bundledBun } from './bundle.js';
import { productEnv } from '@hearsay-tools/squawk/plugin';

/** The names one registration of the runner uses. Both registrations run the same SDK adapter. */
export interface RunnerIdentity {
  /** Saved tasks, workflows and settings hold this ID. Never change it. */
  readonly id: string;
  /** Squawk refuses two runners with the same slot. */
  readonly homeSlot: string;
  readonly name: string;
  readonly description: string;
}

export const OMP_SDK = {
  id: 'omp-sdk', homeSlot: 'ompSdk', name: 'OMP SDK', description: 'Oh My Pi SDK (provider/model)',
} as const satisfies RunnerIdentity;

/** The ID and the slot of the runner that Squawk once bundled, so that its saved data opens. */
export const OMP = {
  id: 'omp', homeSlot: 'omp', name: 'OMP', description: 'Oh My Pi (provider/model)',
} as const satisfies RunnerIdentity;

export const BINARY = bundledBun(process.platform, process.arch)
  ? fileURLToPath(new URL('./launch.js', import.meta.url)) : 'squawk-omp-sdk';
/** Stands in for the SDK when `HSQ_DRY_RUN=1`. */
export const DRY_RUN_BINARY = fileURLToPath(new URL('./dry-run.js', import.meta.url));
export const binOverride = () => productEnv('OMP_SDK_BIN');
export const executable = () => binOverride() ?? BINARY;
export const installHint = 'Install OMP SDK from Marketplace on Linux x64 or Apple Silicon, or set HSQ_OMP_SDK_BIN.';
