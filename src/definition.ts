import { executable, type RunnerIdentity } from './identity.ts';
import { defineRunner } from '@hearsay-tools/squawk/plugin';
import { OMP_FACTS } from './facts.ts';
import { OMP_MODELS } from './models.ts';
import { ompAgentConfig, ompConfigFiles } from './config-files.ts';
import { OMP_EXTRA_TOOLS } from './extra-tools.ts';
import { OMP_SPEC_SUPPORT } from './spec-support.ts';
import { OMP_DETECTION } from './detection.ts';
import { ompCli } from './cli.ts';
import { OMP_LOGIN } from './login.ts';
import { OMP_ACCOUNTS } from './accounts.ts';
import { ompSandboxPaths, resolveOmpAgentDir } from './agent-dir.ts';
import { OMP_ENV } from './env.ts';
import { OMP_MOCK } from './mock.ts';
import { ompDisplay } from './display.ts';

/** The OMP runner under one of its two IDs. */
export const ompRunnerAs = (identity: RunnerIdentity) => defineRunner({
  id: identity.id,
  facts: OMP_FACTS,
  specSupport: OMP_SPEC_SUPPORT,
  detection: OMP_DETECTION,
  cli: ompCli(identity),
  loadAdapter: async () => new (await import('./omp-runner.ts')).OmpRunner({ id: identity.id }),
  models: {
    ...OMP_MODELS,
    // OMP's native default model (its model roles) is not read: no native-default strategy, by the
    // spec's scope (§ Model selection). Returning nothing leaves the prompt unpinned, so OMP's own
    // model roles apply.
    loadSettings: async () => ({ runner: identity.id, async read() { return {}; } }),
  },
  loadModelCatalog: async () => (await import('./omp-model-catalog.ts')).discoverOmpModels,
  loadSkillCatalog: async () => (await import('./omp-skill-catalog.ts')).discoverOmpSkills,
  configFiles: { files: ompConfigFiles(identity), agentConfig: ompAgentConfig(identity) },
  extraTools: OMP_EXTRA_TOOLS,
  login: { ...OMP_LOGIN, executable },
  accounts: { ...OMP_ACCOUNTS, homeSlot: identity.homeSlot, homeDir: resolveOmpAgentDir, sandboxPaths: ompSandboxPaths },
  env: OMP_ENV,
  mock: OMP_MOCK,
  loadLogin: async () => ({ parse: (await import('./login-probe.ts')).parseOmpStatus }),
  display: ompDisplay(identity),
});
