import { DRY_RUN_BINARY, OMP_SDK, binOverride } from './identity.ts';
import { productEnv, z, type SkillCatalog, type SkillDiscoveryOptions } from '@hearsay-tools/squawk/plugin';
import { skillOutput, skillProbe } from '@hearsay-tools/squawk/plugin/runtime';
const listSchema = z.object({ skills: z.array(z.object({ name: z.string(), description: z.string().optional(),
  filePath: z.string(), source: z.string() })),
  warnings: z.array(z.object({ message: z.string(), skillPath: z.string().optional() })),
});
export function parseOmpSkills(value: unknown): SkillCatalog {
  const result = listSchema.parse(value);
  return { skills: result.skills.map(s => {
    const [provider, level] = s.source.split(':');
    return { id: s.name, name: s.name, description: s.description, path: s.filePath,
      scope: level === 'project' ? 'repo' : level === 'user' ? 'user' : level === 'system' ? 'system' : 'other',
      ...(provider?.includes('plugins') ? { plugin: provider } : {}),
    };
  }), problems: result.warnings.map(w => ({ message: w.message, ...(w.skillPath ? { path: w.skillPath } : {}) })) };
}
export function discoverOmpSkills(options: SkillDiscoveryOptions): Promise<SkillCatalog> {
  // Without this, Squawk would look for a dry-run program in its own package.
  const bin = options.bin ?? (binOverride() === undefined && productEnv('DRY_RUN') === '1' ? DRY_RUN_BINARY : undefined);
  return skillProbe(OMP_SDK.id, ['skill', 'list', '--json'], { ...options, ...(bin === undefined ? {} : { bin }) }, async child => {
    child.stdin.end();
    return parseOmpSkills(JSON.parse(await skillOutput(child)));
  });
}
