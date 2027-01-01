import { BINARY, type RunnerIdentity } from './identity.ts';
import type { RunnerDisplay } from '@hearsay-tools/squawk/plugin';

/** How the cockpit and server messages name the OMP runner (its `display` part). */
export const ompDisplay = ({ name, description }: RunnerIdentity) => ({
  displayName: name,
  modelListName: name,
  modelIdScope: 'provider-spanning',
  pickerLabel: name,
  pickerDescription: description,
  icon: 'bot',
  installHint: 'https://github.com/hearsay-tools/squawk-plugin-omp',
  loginCommand: `"${BINARY}" login`,
} as const satisfies RunnerDisplay);
