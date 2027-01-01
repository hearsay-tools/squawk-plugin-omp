import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { bundlesOmp } from 'plugin/bundled-omp.js';
import { ompRunnerAs } from 'plugin/definition.js';
import { DRY_RUN_BINARY, OMP, OMP_SDK } from 'plugin/identity.js';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'omp-identity-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

it('finds the omp runner that a Squawk bundles, and no other runner', () => {
  const entry = pathToFileURL(join(dir, 'plugin', 'index.js')).href;
  expect(bundlesOmp(entry)).toBe(false);
  mkdirSync(join(dir, 'runners', 'pi'), { recursive: true });
  writeFileSync(join(dir, 'runners', 'pi', 'index.js'), '');
  // An upgrade can leave the empty folder behind.
  mkdirSync(join(dir, 'runners', 'omp'));
  expect(bundlesOmp(entry)).toBe(false);
  writeFileSync(join(dir, 'runners', 'omp', 'index.js'), '');
  expect(bundlesOmp(entry)).toBe(true);
});

it('keeps the two registrations apart where Squawk refuses a shared name', async () => {
  const [sdk, omp] = [ompRunnerAs(OMP_SDK), ompRunnerAs(OMP)];
  expect([sdk.id, omp.id]).toEqual(['omp-sdk', 'omp']);
  expect([sdk.accounts.homeSlot, omp.accounts.homeSlot]).toEqual(['ompSdk', 'omp']);
  expect([(await sdk.loadAdapter()).backend, (await omp.loadAdapter()).backend]).toEqual(['omp-sdk', 'omp']);
  const files = (runner: typeof sdk) => runner.configFiles.files.map(file => file.id).filter(id => id.startsWith('omp'));
  expect(files(omp)).toContain('omp.user.settings');
  expect(files(sdk).filter(id => files(omp).includes(id))).toEqual([]);
});

it('uses the OMP mark and its reverse for SDK, with a fallback on older hosts', () => {
  const mark = 'M10 14h45v9h-9v33h-9V23h-9v22h-9V23h-9z';
  expect(ompRunnerAs(OMP).display).toMatchObject({
    icon: 'bot', logo: { viewBox: [8, 10, 49, 49], path: mark },
  });
  expect(ompRunnerAs(OMP_SDK).display).toMatchObject({
    icon: 'bot',
    logo: {
      viewBox: [0, 0, 64, 64],
      path: 'M12 0H52Q64 0 64 12V52Q64 64 52 64H12Q0 64 0 52V12Q0 0 12 0Z' + mark,
    },
  });
});

it('answers a dry-run prompt without a model', async () => {
  const child = spawn(DRY_RUN_BINARY, ['--squawk-managed', '--mode', 'rpc', '--resume', 'saved'], {
    env: { PATH: process.env.PATH }, stdio: ['pipe', 'pipe', 'inherit'],
  });
  const exited = once(child, 'exit');
  child.stdin.write('{"type":"get_state","id":"s"}\n{"type":"prompt","id":"p"}\n');
  const frames: { type: string; command?: string; data?: unknown }[] = [];
  for await (const line of createInterface({ input: child.stdout })) {
    frames.push(JSON.parse(line));
    if (frames.at(-1)?.type === 'session_settled') child.stdin.end();
  }
  expect((await exited)[0]).toBe(0);
  expect(frames.find(frame => frame.command === 'get_state')?.data).toEqual({ sessionId: 'saved', dumpTools: [{ name: 'squawk_wait' }, { name: 'squawk_ask' }, { name: 'squawk_done' }] });
  expect(frames.map(frame => frame.type).slice(-3)).toEqual(['agent_end', 'prompt_result', 'session_settled']);
});
