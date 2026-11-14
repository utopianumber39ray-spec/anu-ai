import type { Skill, SkillInput } from '@anu/shared';
import { id, now } from './db.js';
import type { Store } from './db.js';

export const SKILL_LIMITS = {
  name: 80,
  description: 300,
  instructions: 20_000,
  maxPerAgent: 50,
} as const;

const PROMPT_SKILLS_LIMIT = 20;
const PROMPT_SKILLS_CHARS = 50_000;

const text = (value: unknown) => String(value ?? '');
const body = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

const fromSkill = (row: Record<string, unknown>): Skill => ({
  id: text(row.id), agentId: text(row.agent_id), name: text(row.name), description: text(row.description),
  instructions: text(row.instructions), createdAt: text(row.created_at), updatedAt: text(row.updated_at),
});

function field(value: unknown, max: number): string {
  const trimmed = text(value).trim();
  if (!trimmed || trimmed.length > max) throw new Error('INVALID_SKILL');
  return trimmed;
}

export function skillInput(value: unknown): SkillInput {
  const source = body(value);
  return {
    name: field(source.name, SKILL_LIMITS.name),
    description: field(source.description, SKILL_LIMITS.description),
    instructions: field(source.instructions, SKILL_LIMITS.instructions),
  };
}

function skillPatch(value: unknown): Partial<SkillInput> {
  const source = body(value);
  const patch: Partial<SkillInput> = {};
  if (source.name !== undefined) patch.name = field(source.name, SKILL_LIMITS.name);
  if (source.description !== undefined) patch.description = field(source.description, SKILL_LIMITS.description);
  if (source.instructions !== undefined) patch.instructions = field(source.instructions, SKILL_LIMITS.instructions);
  if (!Object.keys(patch).length) throw new Error('INVALID_SKILL');
  return patch;
}

export function getSkill(store: Store, userId: string, agentId: string, skillId: string): Skill | null {
  if (!store.agent(userId, agentId)) return null;
  const row = store.db.prepare('SELECT * FROM skills WHERE id=? AND user_id=? AND agent_id=?').get(skillId, userId, agentId);
  return row ? fromSkill(row) : null;
}

export function listSkills(store: Store, userId: string, agentId: string): Skill[] {
  if (!store.agent(userId, agentId)) return [];
  return (store.db.prepare('SELECT * FROM skills WHERE user_id=? AND agent_id=? ORDER BY created_at DESC').all(userId, agentId) as Record<string, unknown>[])
    .map(fromSkill);
}

export function createSkill(store: Store, userId: string, agentId: string, input: SkillInput | unknown): Skill {
  const skill = skillInput(input);
  if (!store.agent(userId, agentId)) throw new Error('AGENT_NOT_FOUND');
  const skillId = id('skl');
  const timestamp = now();
  store.transaction(() => {
    const count = store.db.prepare('SELECT COUNT(*) AS n FROM skills WHERE user_id=? AND agent_id=?').get(userId, agentId);
    if (Number((count as Record<string, unknown>).n) >= SKILL_LIMITS.maxPerAgent) throw new Error('SKILL_LIMIT_REACHED');
    store.db.prepare(`INSERT INTO skills (id,user_id,agent_id,name,description,instructions,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?)`).run(skillId, userId, agentId, skill.name, skill.description, skill.instructions, timestamp, timestamp);
  });
  return getSkill(store, userId, agentId, skillId)!;
}

export function updateSkill(store: Store, userId: string, agentId: string, skillId: string, patch: Partial<SkillInput> | unknown): Skill | null {
  const current = getSkill(store, userId, agentId, skillId);
  if (!current) return null;
  const next = { ...current, ...skillPatch(patch) };
  store.db.prepare('UPDATE skills SET name=?,description=?,instructions=?,updated_at=? WHERE id=? AND user_id=? AND agent_id=?')
    .run(next.name, next.description, next.instructions, now(), skillId, userId, agentId);
  return getSkill(store, userId, agentId, skillId);
}

export function deleteSkill(store: Store, userId: string, agentId: string, skillId: string): boolean {
  if (!store.agent(userId, agentId)) return false;
  const result = store.db.prepare('DELETE FROM skills WHERE id=? AND user_id=? AND agent_id=?').run(skillId, userId, agentId);
  return Number(result.changes) > 0;
}

export function promptSkills(store: Store, userId: string, agentId: string): string {
  const blocks: string[] = [];
  let total = 0;
  for (const skill of listSkills(store, userId, agentId).slice(0, PROMPT_SKILLS_LIMIT)) {
    const block = `### ${skill.name}\n${skill.instructions}`;
    total += block.length + 2;
    if (total > PROMPT_SKILLS_CHARS) break;
    blocks.push(block);
  }
  return blocks.join('\n\n');
}