#!/usr/bin/env node
/** The offline stand-in for the SDK (`HSQ_DRY_RUN=1`): each prompt gets one fixed reply. */
import { createInterface } from 'node:readline';
const argv = process.argv.slice(2);
const write = (frame) => { process.stdout.write(`${JSON.stringify(frame)}\n`); };
// The adapter refuses a session without these. The dry run only names them and calls none.
const CONTROLS = ['squawk_wait', 'squawk_ask', 'squawk_done'];
const usage = { input: 1, output: 1, cacheRead: 0, cacheWrite: 0, totalTokens: 2, cost: { total: 0 } };
let turns = 0;
function turn(id) {
    const messageId = `dry-run-${++turns}`;
    const text = 'Dry run: no model was called.';
    const update = (assistantMessageEvent) => write({ type: 'message_update', messageId, message: { role: 'assistant' }, assistantMessageEvent });
    write({ type: 'agent_start' });
    write({ type: 'message_start', messageId, message: { role: 'assistant', content: [] } });
    update({ type: 'text_start', contentIndex: 0 });
    update({ type: 'text_delta', contentIndex: 0, delta: text });
    update({ type: 'text_end', contentIndex: 0, content: text });
    write({ type: 'message_end', messageId, message: {
            role: 'assistant', content: [{ type: 'text', text }], provider: 'dry-run', model: 'dry-run', usage, stopReason: 'stop',
        } });
    write({ type: 'agent_end', messages: [], isTerminal: true, yielded: true });
    write({ type: 'prompt_result', id, agentInvoked: true, status: 'completed', sessionSettled: true });
    write({ type: 'session_settled' });
}
if (argv[0] === 'skill')
    write({ skills: [], warnings: [] });
else if (argv[0] === 'models')
    write({ models: [] });
else {
    const resumed = argv.indexOf('--resume');
    const sessionId = (resumed === -1 ? undefined : argv[resumed + 1]) ?? `dry-run-${process.pid}`;
    write({ type: 'ready' });
    for await (const line of createInterface({ input: process.stdin })) {
        const { type: command, id } = JSON.parse(line);
        const data = command === 'get_state' ? { sessionId, dumpTools: CONTROLS.map(name => ({ name })) } : {};
        write({ type: 'response', command, id, success: true, data });
        if (command === 'prompt')
            turn(id);
        if (command === 'abort')
            break;
    }
    process.exit();
}
