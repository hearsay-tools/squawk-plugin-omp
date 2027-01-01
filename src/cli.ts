import { executable, type RunnerIdentity } from './identity.ts';
import { type RunnerCli } from '@hearsay-tools/squawk/plugin';

/** How a terminal starts the OMP CLI and where the installer gets it. Data only: the definition and core read it. */
export const ompCli = ({ name }: RunnerIdentity) => ({
  terminalExecutable: { kind: 'configured', resolve: executable },
  resumeArgs: id => `--resume ${id}`,
  installSource: null,
  openTarget: { label: name, icon: 'omp' },
} as const satisfies RunnerCli);
