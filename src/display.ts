import { BINARY } from './identity.js';
import type { RunnerDisplay } from '@hearsay-tools/squawk/plugin';

/** How the cockpit and server messages name the OMP runner (its `display` part). */
export const OMP_DISPLAY = {
  displayName: 'OMP SDK',
  modelListName: 'OMP SDK',
  modelIdScope: 'provider-spanning',
  pickerLabel: 'OMP SDK',
  pickerDescription: 'Oh My Pi SDK (provider/model)',
  icon: 'bot',
  installHint: 'https://github.com/hearsay-tools/squawk-plugin-omp',
  loginCommand: `"${BINARY}" login`,
} as const satisfies RunnerDisplay;
