import type { SquawkPlugin } from '@hearsay-tools/squawk/plugin';
import { ompRunner } from './definition.ts';

const plugin: SquawkPlugin = (api) => {
  api.registerRunner(ompRunner);
};
export default plugin;
