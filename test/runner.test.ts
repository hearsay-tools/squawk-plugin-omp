import { expect, it } from 'vitest';
import { buildOmpArgs } from 'plugin/omp-runner.js';
import { createOmpUiState, mapOmpRpcMessage, ompTurnStarted } from 'plugin/omp-ui-mapper.js';
import type { AgentRunSpec } from '@hearsay-tools/squawk/plugin';

const managed: AgentRunSpec = {
  cwd: '/repo', userPrompt: 'hello', toolGrant: { kind: 'explicit', tools: ['Read', 'WebFetch'] },
  squawkTools: { name: 'squawk', command: 'host', args: [] },
};

it('uses SDK controls without naming extension tools in --tools', () => {
  expect(buildOmpArgs(managed)).toEqual(['--squawk-managed', '--mode', 'rpc', '--tools', 'read']);
  expect(buildOmpArgs(managed, ['read'])).toEqual(['--squawk-managed', '--mode', 'rpc', '--no-tools']);
  expect(buildOmpArgs({ ...managed, toolGrant: { kind: 'explicit', tools: [] } })).toContain('--no-tools');
  expect(buildOmpArgs({ ...managed, toolGrant: { kind: 'explicit', tools: ['Bash'], bashAllowlist: ['ls'] } })).toContain('--no-tools');
});

it('keeps prompts separate from session mode and preserves resume, model and effort', () => {
  expect(buildOmpArgs({ ...managed, squawkTools: undefined, toolGrant: { kind: 'unset' },
    resume: true, sessionId: 'old', model: 'sandbox/echo', effort: 'high', systemPrompt: '--squawk-managed' }))
    .toEqual(['--squawk-standalone', '--mode', 'rpc', '--resume', 'old', '--append-system-prompt', '--squawk-managed', '--model', 'sandbox/echo', '--thinking', 'high']);
});

it('keeps SDK sessions distinct and waits for settlement, not agent_end', () => {
  const started = mapOmpRpcMessage({ type: 'response', command: 'get_state', success: true, data: { sessionId: 'id' } }, createOmpUiState('omp-sdk'));
  expect(started.events).toEqual([{ type: 'session.started', sessionId: 'id', backend: 'omp-sdk' }]);
  const turn = ompTurnStarted(started.state);
  const interim = mapOmpRpcMessage({ type: 'agent_end' }, turn.state);
  expect(interim.events).toEqual([]);
  expect(mapOmpRpcMessage({ type: 'session_settled' }, interim.state).events).toContainEqual(expect.objectContaining({ type: 'turn.completed' }));
});
