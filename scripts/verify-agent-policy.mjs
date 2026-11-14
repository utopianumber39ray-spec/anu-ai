import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const policy = readFileSync('AGENTS.md', 'utf8');
for (const required of ['لا يجوز للوكيل', 'طلب صريح ومحدد من المستخدم', 'موافقة صريحة منه', 'متناسقًا مع الواجهة الحالية والتصميم الكلي', 'لا تُستخدم طلبات تعديل الباك إند']) {
  assert.ok(policy.includes(required), `Missing frontend policy: ${required}`);
}
console.log('ANU_AGENT_POLICY_VERIFIED');
