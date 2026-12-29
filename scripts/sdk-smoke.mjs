// Exercise the real Bun entry point against a loopback-only model in a fresh
// profile. No API key, host profile or running cockpit is required.
import { startPluginTestCockpit } from '@hearsay-tools/squawk/plugin/test';
import { setTimeout as delay } from 'node:timers/promises';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const home = mkdtempSync(join(tmpdir(), 'squawk-omp-'));
const dir = join(home, 'agent');
const bin = join(import.meta.dirname, '../dist/launch.js');
const controls = ['squawk_ask', 'squawk_done', 'squawk_wait'];
let cockpitTurn = false;
let doneRequested = false;
const server = createServer(async (req, res) => {
  let body = '';
  for await (const chunk of req) body += chunk;
  res.writeHead(200, { 'Content-Type': 'text/event-stream' });
  if (cockpitTurn && !doneRequested && body.includes('squawk_done')) {
    doneRequested = true;
    const tool = { index: 0, id: 'finish', type: 'function', function: { name: 'squawk_done', arguments: '{"summary":"SDK smoke completed"}' } };
    const choices = [{ index: 0, delta: { role: 'assistant', tool_calls: [tool] }, finish_reason: null }];
    res.write(`data: ${JSON.stringify({ choices })}\n\n`);
    res.end('data: {"choices":[{"index":0,"delta":{},"finish_reason":"tool_calls"}]}\n\ndata: [DONE]\n\n');
    return;
  }
  res.write('data: {"choices":[{"index":0,"delta":{"role":"assistant","content":"OK"},"finish_reason":null}]}\n\n');
  res.end('data: {"choices":[{"index":0,"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n');
});

async function session(flags) {
  const child = spawn(bin, ['--squawk-managed', '--mode', 'rpc', '--model', 'sandbox/echo',
    '--no-session', '--no-extensions', '--no-skills', '--no-rules', '--no-context-files', '--no-lsp', '--no-title', ...flags], {
    cwd: home, stdio: ['pipe', 'pipe', 'inherit'], timeout: 35000, killSignal: 'SIGKILL',
    env: { PATH: process.env.PATH, HOME: home, PI_CODING_AGENT_DIR: dir, OMP_DAEMON_DIR: join(home, 'daemon'),
      CI: '1', HSQ_TOOL_CLIENT: pathToFileURL(join(home, 'client.mjs')).href },
  });
  const exit = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code, signal) => resolve(signal ?? code));
  });
  const send = request => child.stdin.write(JSON.stringify(request) + '\n');
  let response;
  try {
    for await (const line of createInterface({ input: child.stdout })) {
      const frame = JSON.parse(line);
      if (frame.type === 'ready') send({ type: 'get_state', id: 'state', dumpTools: true });
      if (frame.type === 'response' && frame.id === 'state') {
        const names = frame.data.dumpTools.map(tool => tool.name).sort();
        if (flags.includes('--no-tools')) assert.deepEqual(names, controls);
        else for (const name of [...controls, 'read', 'squawk_report']) assert(names.includes(name), name);
        send({ type: 'prompt', id: 'turn', message: 'Reply OK' });
      }
      if (frame.type === 'prompt_result') {
        assert.equal(frame.status, 'completed', frame.error);
        send({ type: 'get_last_assistant_text', id: 'text' });
      }
      if (frame.type === 'response' && frame.id === 'text') {
        response = frame.data.text;
        child.stdin.end();
      }
    }
    assert.equal(await exit, 0);
    assert.equal(response, 'OK');
    console.log('SDK session completed:', ...flags);
  } finally {
    child.kill();
  }
}

async function cockpitSession() {
  const cockpit = await startPluginTestCockpit();
  try {
    // The test kit packs into <temp>/plugin/package and gives Squawk <temp>/home.
    assert(cockpit.pluginDir.endsWith('/plugin/package'));
    const profile = join(cockpit.pluginDir, '../../home/.omp/agent');
    mkdirSync(profile, { recursive: true });
    copyFileSync(join(dir, 'models.yml'), join(profile, 'models.yml'));
    const catalog = await cockpit.get('/models?runner=omp-sdk');
    assert(catalog.models.some(model => model.id === 'sandbox/echo'), 'Missing sandbox model');
    cockpitTurn = true;
    const id = await cockpit.startTask({ runner: 'omp-sdk', model: 'sandbox/echo', task: 'Call squawk_done.' });
    const deadline = Date.now() + 45000;
    let run;
    do {
      await delay(250); // bound: wait for the test cockpit to persist the terminal status
      run = await cockpit.get(`/p/${cockpit.project}/runs/${id}`);
    } while (['queued', 'running', 'waiting'].includes(run.status) && Date.now() < deadline);
    assert.equal(run.status, 'done', run.steps[0]?.error ?? `Task ended in ${run.status}`);
    assert(doneRequested);
    console.log('Installed plugin completed a cockpit task with squawk_done');
  } finally {
    await cockpit.close();
  }
}

try {
  // Keep only system tools and the Node installation. Never resolve a developer's Bun or OMP.
  const tools = join(home, 'tools');
  mkdirSync(tools);
  symlinkSync(process.execPath, join(tools, 'node'));
  symlinkSync(execFileSync('which', ['npm'], { encoding: 'utf8' }).trim(), join(tools, 'npm'));
  process.env.PATH = `${tools}:/usr/bin:/bin`;
  for (const name of ['bun', 'omp', 'squawk-omp-sdk']) {
    assert.throws(() => execFileSync('which', [name], { stdio: 'ignore' }), `${name} unexpectedly on PATH`);
  }
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  mkdirSync(dir);
  writeFileSync(join(dir, 'models.yml'), `providers:
  sandbox:
    baseUrl: http://127.0.0.1:${server.address().port}/v1
    api: openai-completions
    auth: none
    type: vllm
    models:
      - id: echo
        name: Echo
        reasoning: false
        input: [text]
        contextWindow: 128000
        maxTokens: 1024
        cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }
`);
  writeFileSync(join(home, 'client.mjs'), `export function registerRemoteSquawkTools(host) {
    for (const name of ['squawk_ask', 'squawk_wait', 'squawk_done', 'squawk_report']) {
      host.registerTool({name, label: name, description: name, parameters: {type: 'object', properties: {}},
        execute: async () => ({content: [], details: null})});
    }
  }`);
  const version = execFileSync(bin, ['--version'], {
    cwd: home, env: { PATH: process.env.PATH, HOME: home }, timeout: 10000, encoding: 'utf8',
  });
  assert.match(version, /19\.8\.16/);
  console.log('Cold launch:', version.trim());
  await session(['--no-tools']);
  await session(['--tools', 'read']);
  await cockpitSession();
} finally {
  server.close();
  rmSync(home, { recursive: true, force: true });
}
