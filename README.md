# Oh My Pi SDK runner for Squawk

Choose **OMP** to run a task with the Oh My Pi SDK. The plugin does not change or use
the `omp` program on your PATH.

| Squawk | Runners from this plugin |
| --- | --- |
| Bundles its own `omp` runner | `omp-sdk` (**OMP SDK**), beside the bundled `omp` |
| Has no bundled `omp` runner | `omp` (**OMP**) and `omp-sdk` (**OMP SDK**) |

Both IDs run the same adapter with the same OMP profile. `omp` continues the tasks,
workflows and defaults that the bundled runner saved. `omp-sdk` continues the tasks that
an earlier version of this plugin saved. Use `omp` for new work when both are there.

## Install

On **Linux x64 (glibc)** and **macOS on Apple Silicon**, the Marketplace
package includes Bun 1.5.0, OMP SDK 19.8.16 and the native libraries. You need
Squawk 0.20 or later (below 1.0) with runner plugins, Node 24.21+ on the server PATH and Git. No
separate Bun, OMP, companion checkout or PATH change is needed.

1. In **Settings → Plugins → Marketplace**, search for `squawk-plugin-omp`.
   Review and install the entry from `hearsay-tools`. Or use the CLI:

   ```sh
   hsq plugins inspect git+https://github.com/hearsay-tools/squawk-plugin-omp.git
   hsq plugins install git+https://github.com/hearsay-tools/squawk-plugin-omp.git
   ```

2. Restart Squawk. Choose **OMP** (or **OMP SDK**, see the table) for a new task. The SDK shares your OMP
   profile, including settings, sessions and logins. Sign in through Squawk if
   needed. Check `hsq discover models --runner=omp-sdk` if no model appears.

The first probe extracts the matching runtime into `~/.squawk-omp-sdk/`. It
checks each archive against the bundled SHA-256 manifest. It does not install
packages or download a runtime. Model providers may still need a network
connection. Allow about 250 MiB for the download and 550 MiB per extracted
version. To reclaim space, stop Squawk and any active SDK sessions before
removing this cache. The next launch recreates it.

Update the plugin in Squawk to update both parts. If upgrading from 0.1, remove
`HSQ_OMP_SDK_BIN` from the server environment to use the bundle. You can keep
that override to select an absolute path to a compatible companion. On other
platforms the plugin still looks for `squawk-omp-sdk` on PATH. `HSQ_OMP_BIN`
controls only the runner that older Squawk versions bundle. This plugin ignores it.

With `HSQ_DRY_RUN=1` the plugin answers each prompt with a fixed text and calls no model.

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
cockpit tests. `squeal exec -- node scripts/sdk-smoke.mjs` exercises the real SDK, a loopback model and a real
Squawk task in disposable profiles. It needs no provider credentials.

Run `npm run bundle` on Linux with Node 24 and npm 11 after changing the
bridge or `runtime/package-lock.json`. This builds both targets in temporary
folders using `npm ci --ignore-scripts`. Commit the updated `dist/bundle/`
with the sources. `npm run verify:bundle` compares every decompressed archive
with the locked files and bridge sources, then checks the manifest. Use
`npm run build`, not `hsq plugins build` directly, to retain the archives.

See [Bun's license and relinking instructions](runtime/BUN-LICENSE.md) and
[the Bun source](https://github.com/oven-sh/bun/tree/bun-v1.5.0). The SDK
packages include their licenses and third-party notices under the extracted
`node_modules/`. The [runtime lockfile](runtime/package-lock.json) lists all
package versions and sources.

The adapter is derived from [Squawk's MIT-licensed OMP runner](https://github.com/hearsay-tools/squawk/tree/794fbd8347b1da39f817af7499cff797eba1f549/packages/cezar/src/runners/omp).
See [LICENSE](LICENSE).

## Release

A merge to `main` is the release: Squawk installs the plugin from Git. Set the new version in `package.json` and in
`package-lock.json` in the same pull request.

The plugin is not on npm. npm refuses the package with `413 Payload Too Large`, because the bundled runtime makes it
253 MB.
