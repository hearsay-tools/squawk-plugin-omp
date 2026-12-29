const controls = ['squawk_wait', 'squawk_ask', 'squawk_done'];

// Keep the host's execute callback intact. It forwards the SDK's calling agent
// (including a subagent's parentId) to Squawk with each tool invocation.
function bridge(register, restricted) {
  return api => register({
    registerTool(tool) {
      if (!restricted || controls.includes(tool.name)) {
        api.registerTool({ ...tool, loadMode: 'essential' });
      }
    },
  });
}

export function sessionCreator(createAgentSession, register, noTools) {
  return async options => {
    if (noTools && !options.restrictToolNames) throw new Error('SDK did not restrict the session');
    if (!register) return createAgentSession(options);
    const restricted = options.restrictToolNames === true;
    const factory = bridge(register, restricted);
    // Restricted sessions ignore normal inline extensions. Their prepared
    // extension list and tool names are exhaustive, not additions to defaults.
    const policy = restricted ? {
      toolNames: [...controls],
      allowRestrictedExtensionTools: true,
      preloadedPreparedExtensions: [{ path: '<inline-0>', resolvedPath: '<inline-0>', factory, error: null }],
    } : {
      topLevelExtensions: [...(options.topLevelExtensions ?? []), factory],
    };
    const result = await createAgentSession({ ...options, ...policy });
    const enabled = result.session.getEnabledToolNames();
    const missing = controls.filter(name => !enabled.includes(name));
    if (missing.length || (restricted && enabled.some(name => !controls.includes(name)))) {
      await result.session.dispose();
      throw new Error(missing.length ? `Missing Squawk tools: ${missing.join(', ')}` : 'Unexpected tools in restricted session');
    }
    return result;
  };
}
