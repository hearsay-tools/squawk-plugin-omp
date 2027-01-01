import { expect, it, vi } from 'vitest';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startPluginTestCockpit } from '@hearsay-tools/squawk/plugin/test';
import { bundlesOmp } from 'plugin/bundled-omp.js';

// A Squawk that bundles `omp` keeps its own runner. On any other Squawk the plugin gives both IDs.
const ids = bundlesOmp(import.meta.resolve('@hearsay-tools/squawk/plugin')) ? ['omp-sdk'] : ['omp-sdk', 'omp'];

it.each(ids)('gives the runner %s, discovers catalogs and connects a managed task to the real host tool client', async (runner) => {
  const binDir = mkdtempSync(join(tmpdir(), 'omp-sdk-bin-'));
  const events = join(binDir, 'events');
  const fixture = new URL('./fake-sdk.mjs', import.meta.url);
  try {
    // Pack the real adapter with a tiny test launcher instead of the native archives.
    const root = process.env.HSQ_PLUGIN_DIR ?? join(import.meta.dirname, '..');
    cpSync(join(root, 'package.json'), join(binDir, 'package.json'));
    cpSync(join(root, 'dist'), join(binDir, 'dist'), {
      recursive: true, filter: path => path !== join(root, 'dist', 'bundle'),
    });
    writeFileSync(join(binDir, 'dist', 'launch.js'),
      `#!/usr/bin/env node\nprocess.env.PROBE_EVENTS = ${JSON.stringify(events)};\nimport(${JSON.stringify(fixture.href)});\n`, { mode: 0o700 });
    const cockpit = await startPluginTestCockpit({ plugin: binDir });
    try {
      expect(await cockpit.get(`/models?runner=${runner}`)).toMatchObject({ models: [{ id: 'sandbox/echo' }] });
      expect(await cockpit.get(`/p/${cockpit.project}/runner-skills?runner=${runner}`)).toMatchObject({ skills: [{ id: 'probe' }] });
      const id = await cockpit.startTask({ runner, task: 'Wait until cancelled.' });
      const wait = { timeout: 15000, interval: 100 };
      await vi.waitFor(() => expect(readFileSync(events, 'utf8')).toMatch(/get_state[\s\S]*prompt/), wait);
      await vi.waitFor(async () => {
        expect(await cockpit.get(`/p/${cockpit.project}/runs/${id}`)).toMatchObject({
          runner, steps: [expect.objectContaining({ backend: runner, sessionId: 'sdk-session' })],
        });
      }, wait);
      expect(await cockpit.cancelTask(id)).toBe(true);
    } finally {
      await cockpit.close();
    }
  } finally {
    rmSync(binDir, { recursive: true, force: true });
  }
}, 45000);
