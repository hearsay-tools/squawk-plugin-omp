#!/usr/bin/env -S bun --no-env-file --no-install
import { resolveProfileEnv, setProfile } from '@oh-my-pi/pi-utils/dirs';
import { sessionCreator } from './session.mjs';
import { hostTools } from './client.mjs';

async function run(argv) {
  // Only the first argument selects a session. Never interpret a prompt or a
  // directory that happens to contain a flag as a request for the tool bridge.
  const [mode, ...args] = argv;
  if (mode !== '--squawk-managed' && mode !== '--squawk-standalone') {
    const { runCli } = await import('@oh-my-pi/pi-coding-agent/cli');
    return runCli(argv);
  }
  setProfile(resolveProfileEnv(process.env.OMP_PROFILE, process.env.PI_PROFILE));
  const { installGlobalProxyFetch } = await import('@oh-my-pi/pi-ai/utils/proxy');
  installGlobalProxyFetch();
  const { parseArgs } = await import('@oh-my-pi/pi-coding-agent/cli/args');
  const parsed = parseArgs(args);
  if (parsed.mode !== 'rpc') throw new Error('Squawk sessions require RPC mode');
  const register = mode === '--squawk-managed' ? await hostTools() : undefined;
  const { runRootCommand } = await import('@oh-my-pi/pi-coding-agent/main');
  const { createAgentSession } = await import('@oh-my-pi/pi-coding-agent/sdk');
  // OMP owns profile/model selection, session files, RPC framing and teardown.
  // The SDK hook installs the bridge before a session can report ready.
  await runRootCommand(parsed, args, {
    createAgentSession: sessionCreator(createAgentSession, register, parsed.noTools),
  });
}

try {
  await run(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  // The adapter can narrow refused tools and retry a usage error, never a runtime failure.
  process.exit(error.name === 'CliUsageError' ? 2 : 1);
}
