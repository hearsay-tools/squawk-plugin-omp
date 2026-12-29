# Oh My Pi SDK runner for Squawk

Choose **OMP SDK** (`omp-sdk`) to run a task with the Oh My Pi SDK. This plugin
runs alongside the built-in `omp` runner. It does not change existing workflows,
replace `omp` on your PATH, or migrate tasks between runners.

## Install

You need a Squawk 0.20 build with runner plugins, Git, and Bun (tested on Linux
with Bun 1.5.0). The Marketplace installs the Squawk adapter. As with other
runners, you install the agent executable separately. This executable uses
`@oh-my-pi/pi-coding-agent` 19.8.16, not your global `omp` binary.

1. Install the companion in a permanent folder. Run these commands as the user
   who runs Squawk. Review the checkout before installing its dependencies.

   ```sh
   git clone https://github.com/hearsay-tools/squawk-plugin-omp.git
   cd squawk-plugin-omp
   bun install --cwd runtime --production --frozen-lockfile
   mkdir -p "$HOME/.local/bin"
   ln -s "$PWD/runtime/squawk-omp-sdk.mjs" "$HOME/.local/bin/squawk-omp-sdk"
   ```

   Make sure `bun` and `squawk-omp-sdk` are on the Squawk server's PATH.
   Alternatively, set `HSQ_OMP_SDK_BIN` to the absolute path of
   `runtime/squawk-omp-sdk.mjs` in the server environment. `HSQ_OMP_BIN` is
   for the built-in runner only.
2. Run `squawk-omp-sdk --version` and `squawk-omp-sdk models --json`.
   The SDK shares your OMP profile, including settings, sessions and logins.
   If you have not configured a model, run `squawk-omp-sdk login`.
3. In **Settings → Plugins → Marketplace**, search for `squawk-plugin-omp`.
   Review and install the entry from `hearsay-tools`. Alternatively, run:

   ```sh
   hsq plugins inspect git+https://github.com/hearsay-tools/squawk-plugin-omp.git
   hsq plugins install git+https://github.com/hearsay-tools/squawk-plugin-omp.git
   ```

4. Restart Squawk and select **OMP SDK** for a new task. Check
   `hsq discover models --runner=omp-sdk` if no model appears.

Update both parts together: pull the reviewed revision in the companion
checkout, repeat the frozen Bun install, and update the plugin in Squawk.
To switch back, choose `omp` for new tasks. Keep the companion available while
old `omp-sdk` tasks still need to resume.

## How it works

The plugin starts one Bun process per session. The companion calls OMP's
`runRootCommand` with an injected `createAgentSession` factory. OMP owns model
selection, session storage and RPC. The factory adds Squawk tools through the
SDK instead of combining incompatible CLI flags (`--no-tools --extension`).
The adapter checks the advertised controls before sending a managed prompt.

- When an explicit grant is empty, maps to no supported tools, or loses its
  last tool on retry, the managed session gets only `squawk_ask`, `squawk_wait`
  and `squawk_done`. No built-ins or discovered extensions are enabled.
- Otherwise OMP's normal tool selection applies. `--tools` limits built-ins,
  **not** MCP servers or extensions. Use a trusted profile and project. A task's
  tool list is not a sandbox. The bridge keeps the host callbacks and their
  caller metadata. It is not forwarded as an inline extension to child agents.
- Without a Squawk tool grant the companion does not load a host client.
  The adapter handles steering, cancellation, resume, streaming, usage and
  nested agent events. It uses `session_settled`, not `agent_end`, to close a
  model turn. Login and catalog commands use the same SDK package's CLI.

The adapter uses the public but unstable Squawk runner APIs. Before replacing
`omp` in a workflow, test its provider, profile, extensions and resume behavior.

## Development

Use Node 24, `npm ci`, then `npm run prepr -- --static`. Commit `dist/` with
source changes: Marketplace installs the GitHub default branch without a build.
Run `squeal start` and `npm run prepr -- --tests-only` for unit and temporary
cockpit tests. With the companion dependencies installed, `squeal exec -- node
scripts/sdk-smoke.mjs` exercises the real SDK, a loopback model and a real
Squawk task in disposable profiles. It needs no provider credentials.

The adapter is derived from [Squawk's MIT-licensed OMP runner](https://github.com/hearsay-tools/squawk/tree/794fbd8347b1da39f817af7499cff797eba1f549/packages/cezar/src/runners/omp).
See [LICENSE](LICENSE).
