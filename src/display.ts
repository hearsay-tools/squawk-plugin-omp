import { BINARY, OMP_SDK, type RunnerIdentity } from './identity.ts';
import type { RunnerDisplay } from '@hearsay-tools/squawk/plugin';

// From https://omp.sh/favicon.svg. Even-odd fill cuts the mark out of the SDK tile.
const mark = 'M10 14h45v9h-9v33h-9V23h-9v22h-9V23h-9z';
const tile = 'M12 0H52Q64 0 64 12V52Q64 64 52 64H12Q0 64 0 52V12Q0 0 12 0Z';

/** How the cockpit and server messages name the OMP runner (its `display` part). */
export const ompDisplay = ({ id, name, description }: RunnerIdentity) => ({
  displayName: name,
  modelListName: name,
  modelIdScope: 'provider-spanning',
  pickerLabel: name,
  pickerDescription: description,
  icon: 'bot',
  logo: id === OMP_SDK.id
    ? { viewBox: [0, 0, 64, 64], path: tile + mark }
    : { viewBox: [8, 10, 49, 49], path: mark },
  installHint: 'https://github.com/hearsay-tools/squawk-plugin-omp',
  loginCommand: `"${BINARY}" login`,
} as const satisfies RunnerDisplay & { logo: { viewBox: readonly [number, number, number, number]; path: string } });
