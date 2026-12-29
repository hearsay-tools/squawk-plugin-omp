import { RUNNER_ID, executable } from './identity.js';
import { defineRunner } from '@hearsay-tools/squawk/plugin';
import { OMP_FACTS } from './facts.js';
import { OMP_MODELS } from './models.js';
import { OMP_AGENT_CONFIG, OMP_CONFIG_FILES } from './config-files.js';
import { OMP_EXTRA_TOOLS } from './extra-tools.js';
import { OMP_SPEC_SUPPORT } from './spec-support.js';
import { OMP_DETECTION } from './detection.js';
import { OMP_CLI } from './cli.js';
import { OMP_LOGIN } from './login.js';
import { OMP_ACCOUNTS } from './accounts.js';
import { ompSandboxPaths, resolveOmpAgentDir } from './agent-dir.js';
import { OMP_ENV } from './env.js';
import { OMP_MOCK } from './mock.js';
import { OMP_DISPLAY } from './display.js';
/** The OMP runner. */
export const ompRunner = defineRunner({
    id: RUNNER_ID,
    facts: OMP_FACTS,
    specSupport: OMP_SPEC_SUPPORT,
    detection: OMP_DETECTION,
    cli: OMP_CLI,
    loadAdapter: async () => new (await import('./omp-runner.js')).OmpRunner(),
    models: {
        ...OMP_MODELS,
        // OMP's native default model (its model roles) is not read: no native-default strategy, by the
        // spec's scope (§ Model selection). Returning nothing leaves the prompt unpinned, so OMP's own
        // model roles apply.
        loadSettings: async () => ({ runner: RUNNER_ID, async read() { return {}; } }),
    },
    loadModelCatalog: async () => (await import('./omp-model-catalog.js')).discoverOmpModels,
    loadSkillCatalog: async () => (await import('./omp-skill-catalog.js')).discoverOmpSkills,
    configFiles: { files: OMP_CONFIG_FILES, agentConfig: OMP_AGENT_CONFIG },
    extraTools: OMP_EXTRA_TOOLS,
    login: { ...OMP_LOGIN, executable },
    accounts: { ...OMP_ACCOUNTS, homeDir: resolveOmpAgentDir, sandboxPaths: ompSandboxPaths },
    env: OMP_ENV,
    mock: OMP_MOCK,
    loadLogin: async () => ({ parse: (await import('./login-probe.js')).parseOmpStatus }),
    display: OMP_DISPLAY,
});
