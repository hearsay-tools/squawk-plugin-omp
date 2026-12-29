export async function hostTools() {
  const url = new URL(process.env.HSQ_TOOL_CLIENT);
  if (url.protocol !== 'file:') throw new Error('Expected a local Squawk tool client');
  const { registerRemoteSquawkTools } = await import(url.href);
  if (typeof registerRemoteSquawkTools !== 'function') throw new Error('Invalid Squawk tool client');
  return registerRemoteSquawkTools;
}
