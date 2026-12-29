import { expect, it, vi } from 'vitest';
import { sessionCreator } from '../runtime/session.mjs';

const controls = ['squawk_wait', 'squawk_ask', 'squawk_done'];
const catalog = [...controls, 'squawk_report'];
const execute = vi.fn();
const register = (api: { registerTool(tool: unknown): void }) => {
  for (const name of catalog) api.registerTool({ name, execute });
};
function sdk(enabled: string[]) {
  const session = { getEnabledToolNames: () => enabled, dispose: vi.fn() };
  return { create: vi.fn(async (_options: Record<string, unknown>) => ({ session })), session };
}

it('prepares only the controls when the grant maps to no tools', async () => {
  const { create } = sdk(controls);
  await sessionCreator(create, register, true)({ restrictToolNames: true, toolNames: [], disableExtensionDiscovery: true });
  const options = create.mock.calls[0]![0];
  expect(options).toMatchObject({ allowRestrictedExtensionTools: true, toolNames: controls, disableExtensionDiscovery: true });
  const api = { registerTool: vi.fn() };
  const [prepared] = options.preloadedPreparedExtensions as [{ factory: (api: unknown) => void }];
  await prepared.factory(api);
  expect(api.registerTool.mock.calls).toEqual(controls.map(name => [{ name, execute, loadMode: 'essential' }]));
});

it('preserves ordinary tool selection and callback identity without sending the bridge to children', async () => {
  const { create } = sdk([...catalog, 'read']);
  const existing = vi.fn();
  await sessionCreator(create, register, false)({ toolNames: ['read'], topLevelExtensions: [existing] });
  const options = create.mock.calls[0]![0];
  expect(options).toEqual({ toolNames: ['read'], topLevelExtensions: [existing, expect.any(Function)] });
  const api = { registerTool: vi.fn() };
  await (options.topLevelExtensions as [(x: unknown) => void, (x: unknown) => void])[1](api);
  expect(api.registerTool.mock.calls).toEqual(catalog.map(name => [{ name, execute, loadMode: 'essential' }]));
});

it('does not inject a bridge into standalone sessions', async () => {
  const { create } = sdk([]);
  const options = { restrictToolNames: true, toolNames: [] };
  await sessionCreator(create, undefined, true)(options);
  expect(create).toHaveBeenCalledWith(options);
});

it('fails closed if the SDK stops applying --no-tools', async () => {
  const { create } = sdk([]);
  await expect(sessionCreator(create, register, true)({})).rejects.toThrow('restrict');
  expect(create).not.toHaveBeenCalled();
});

it.each([{ names: controls.slice(1) }, { names: [...controls, 'bash'] }])('disposes an invalid restricted session: $names', async ({ names }) => {
  const { create, session } = sdk(names);
  await expect(sessionCreator(create, register, true)({ restrictToolNames: true })).rejects.toThrow(/tools/);
  expect(session.dispose).toHaveBeenCalledOnce();
});
