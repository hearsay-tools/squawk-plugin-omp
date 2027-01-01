import type { SquawkPlugin } from '@hearsay-tools/squawk/plugin';
import { bundlesOmp } from './bundled-omp.ts';
import { ompRunnerAs } from './definition.ts';
import { OMP, OMP_SDK } from './identity.ts';

const plugin: SquawkPlugin = (api) => {
  api.registerRunner(ompRunnerAs(OMP_SDK));
  // A Squawk without the bundled runner: take its ID, so that its tasks and workflows work again.
  if (!bundlesOmp(import.meta.resolve('@hearsay-tools/squawk/plugin'))) api.registerRunner(ompRunnerAs(OMP));
};
export default plugin;
