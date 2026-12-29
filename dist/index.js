import { ompRunner } from './definition.js';
const plugin = (api) => {
    api.registerRunner(ompRunner);
};
export default plugin;
