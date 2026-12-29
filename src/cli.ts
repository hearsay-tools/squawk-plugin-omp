import { executable } from './identity.js';
import { type RunnerCli } from '@hearsay-tools/squawk/plugin';

/** How a terminal starts the OMP CLI and where the installer gets it. Data only: the definition and core read it. */
export const OMP_CLI = {
  terminalExecutable: { kind: 'configured', resolve: executable },
  resumeArgs: id => `--resume ${id}`,
  installSource: null,
  openTarget: { label: 'OMP SDK', icon: 'omp' },
} as const satisfies RunnerCli;
