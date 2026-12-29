import { BINARY, binOverride, installHint } from './identity.js';
import { type RunnerDetection } from '@hearsay-tools/squawk/plugin';

/** How the host probe finds the OMP CLI. Data only: the definition reads it and core runs the probe. */
export const OMP_DETECTION = {
  binary: BINARY,
  binOverride,
  // Dry-run stands the runner up on the shared mock, so report it present.
  dryRun: 'always',
  availableHint: 'if not authenticated, run `squawk-omp-sdk login`',
  missingHint: installHint,
} as const satisfies RunnerDetection;
