import { bundlesOmp } from './bundled-omp.js';
import { ompRunnerAs } from './definition.js';
import { OMP, OMP_SDK } from './identity.js';
const plugin = (api) => {
    api.registerRunner(ompRunnerAs(OMP_SDK));
    // A Squawk without the bundled runner: take its ID, so that its tasks and workflows work again.
    if (!bundlesOmp(import.meta.resolve('@hearsay-tools/squawk/plugin')))
        api.registerRunner(ompRunnerAs(OMP));
};
export default plugin;
