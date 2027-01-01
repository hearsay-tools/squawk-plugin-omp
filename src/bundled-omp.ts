import { existsSync } from 'node:fs';

/**
 * Whether the Squawk at `pluginEntry` (the URL of its `plugin` entry) bundles its own `omp` runner.
 *
 * A plugin cannot ask the registry: Squawk compares IDs only after the setup function returns, and
 * then refuses the whole plugin. Each bundled runner is a folder `runners/<id>/` beside `plugin/`.
 */
export function bundlesOmp(pluginEntry: string): boolean {
  return ['index.js', 'index.mjs', 'index.ts'].some(file => existsSync(new URL(`../runners/omp/${file}`, pluginEntry)));
}
