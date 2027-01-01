import { executable } from './identity.js';
import { defineRunner } from '@hearsay-tools/squawk/plugin';
import { OMP_FACTS } from './facts.js';
import { OMP_MODELS } from './models.js';
import { ompAgentConfig, ompConfigFiles } from './config-files.js';
import { OMP_EXTRA_TOOLS } from './extra-tools.js';
import { OMP_SPEC_SUPPORT } from './spec-support.js';
import { OMP_DETECTION } from './detection.js';
import { ompCli } from './cli.js';
import { OMP_LOGIN } from './login.js';
import { OMP_ACCOUNTS } from './accounts.js';
import { ompSandboxPaths, resolveOmpAgentDir } from './agent-dir.js';
import { OMP_ENV } from './env.js';
import { OMP_MOCK } from './mock.js';
import { ompDisplay } from './display.js';
/** The OMP runner under one of its two IDs. */
export const ompRunnerAs = (identity) => defineRunner({
    id: identity.id,
    facts: OMP_FACTS,
    specSupport: OMP_SPEC_SUPPORT,
    detection: OMP_DETECTION,
    cli: ompCli(identity),
    loadAdapter: async () => new (await import('./omp-runner.js')).OmpRunner({ id: identity.id }),
    models: {
        ...OMP_MODELS,
        // OMP's native default model (its model roles) is not read: no native-default strategy, by the
        // spec's scope (§ Model selection). Returning nothing leaves the prompt unpinned, so OMP's own
        // model roles apply.
        loadSettings: async () => ({ runner: identity.id, async read() { return {}; } }),
    },
    loadModelCatalog: async () => (await import('./omp-model-catalog.js')).discoverOmpModels,
    loadSkillCatalog: async () => (await import('./omp-skill-catalog.js')).discoverOmpSkills,
    configFiles: { files: ompConfigFiles(identity), agentConfig: ompAgentConfig(identity) },
    extraTools: OMP_EXTRA_TOOLS,
    login: { ...OMP_LOGIN, executable },
    accounts: { ...OMP_ACCOUNTS, homeSlot: identity.homeSlot, homeDir: resolveOmpAgentDir, sandboxPaths: ompSandboxPaths },
    env: OMP_ENV,
    mock: OMP_MOCK,
    loadLogin: async () => ({ parse: (await import('./login-probe.js')).parseOmpStatus }),
    display: ompDisplay(identity),
});
