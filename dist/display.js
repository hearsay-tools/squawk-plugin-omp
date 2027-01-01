import { BINARY } from './identity.js';
/** How the cockpit and server messages name the OMP runner (its `display` part). */
export const ompDisplay = ({ name, description }) => ({
    displayName: name,
    modelListName: name,
    modelIdScope: 'provider-spanning',
    pickerLabel: name,
    pickerDescription: description,
    icon: 'bot',
    installHint: 'https://github.com/hearsay-tools/squawk-plugin-omp',
    loginCommand: `"${BINARY}" login`,
});
