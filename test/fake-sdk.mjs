import { hostTools } from '../runtime/client.mjs';
import { createInterface } from 'node:readline';
import { appendFileSync } from 'node:fs';
import { sessionCreator } from '../runtime/session.mjs';

const [mode] = process.argv.slice(2);
const write = data => console.log(JSON.stringify(data));
if (mode === '--version') console.log('19.8.16');
else if (mode === 'models') write({ models: [{ provider: 'sandbox', id: 'echo', thinking: ['high'] }] });
else if (mode === 'skill') write({ skills: [{ name: 'probe', filePath: '/probe', source: 'omp:project' }], warnings: [] });
else if (mode === '--squawk-managed') {
  const registerRemoteSquawkTools = await hostTools();
  const tools = [];
  const create = async options => {
    await options.topLevelExtensions[0]({ registerTool: tool => tools.push(tool) });
    return { session: { getEnabledToolNames: () => tools.map(tool => tool.name) } };
  };
  await sessionCreator(create, registerRemoteSquawkTools, false)({});
  write({ type: 'ready' });
  for await (const line of createInterface({ input: process.stdin })) {
    const { type: command, id, dumpTools } = JSON.parse(line);
    appendFileSync(process.env.PROBE_EVENTS, command + '\n');
    const data = command === 'get_state' ? { sessionId: 'sdk-session', dumpTools: dumpTools ? tools.map(({ name }) => ({ name })) : [] } : {};
    write({ type: 'response', command, id, success: true, data });
    if (command === 'abort') break;
  }
} else process.exitCode = 1;
