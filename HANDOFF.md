# ANU — ملف التسليم للوكيل التالي

تاريخ التسليم: 2026-11-18  
المستودع: `https://github.com/utopianumber39ray-spec/anu-ai.git`  
الفرع: `main`  
آخر التزاماتي: `f3090e8` (صفحة الحساب: إعدادات فرعية بدل الإشعارات/الإعدادات العام)

> هذا الملف مكتوب لكي يفهم الوكيل التالي المشروع ويكمل بدلاً مني. لا تغيّر الواجهة إلا بطلب صريح ومحدد من المستخدم (انظر قسم القواعد).

---

## 1. ما هو المشروع؟

ANU تطبيق ويب عربي للوكلاء الشخصيين: واجهة دردشة + إدارة بوتات + مهام/جدولة + أدوات + معاينات ملفات + محرك تنفيذ قابل للتبديل.

- `apps/server` — خادم Fastify + SQLite (عبر `node:sqlite`) + منطق الأعمال.
- `apps/web` — واجهة Vite + React + Zustand + CSS عادي.
- `packages/shared` — الأنواع/العقود المشتركة (`@shared/types`).
- `apps/web/public/assets` — أصول محلية (أفاتارات Frostlings، أيقونات، ملفات).
- `scripts/` — بوابات التحقق (web-api / e2e / productive / parity / frontend-scope).
- `apps/web/scripts/` — بوابات الواجهة (ui / computer / avatar-variants / avatar-visual / expression-states / audit-product).

---

## 2. قواعد حرجة (من `AGENTS.md` — اقرأها كاملة قبل أي تعديل)

- **يُمنع تغيير أسلوب/تخطيط/ألوان/ترتيب الواجهة من تلقاء نفسك.** أي تغيير بصري يجب أن يطلبه المستخدم صراحةً وبنطاق محدد.
- لا تستخدم طلبات الباك إند أو ربط API كذريعة لتغيير الواجهة.
- لا تلمس الملفات/التغييرات غير المُلتزمة للمستخدم (قائمتها في القسم 8).
- الواجهة العربية RTL، لكن الـshell نفسه `direction: ltr` عن قصد (الشريط الجانبي يسار فيزيائياً، اللوحات RTL).
- لا تُعاد الأشكال الهندسية القديمة للبوتات، ولا تُستخدم أصول خارجية وقت البناء.
- حركة انتقال الصفحات المعتمدة: `fade 140ms ease-out` فقط (بلا إزاحة/تحجيم) — اختارها المستخدم بعد رفض بدائل كثيرة.
- المستخدم حادّ جداً في ملاحظات الواجهة، وقد يعكس قراره عدة مرات. لا تبادر باجتهاد تصميمي؛ نفّذ الحرفي وانتظر تأكيده.

---

## 3. التشغيل والبيئة

- **Node مطلوب 22.12+**. أمر `node` الافتراضي في الـshell هو **v18.20.4** ولا يدعم `node:sqlite`، لذا استخدم دائماً المسار الصريح:
  `/home/ai/.local/node24/node-v24.22.0-linux-x64/bin/node`
  ويفضّل تصدرير:
  `export PATH=/home/ai/.local/node24/node-v24.22.0-linux-x64/bin:$PATH`
  قبل أي `npm run build/test`.
- تشغيل الخادم:
  ```bash
  cd /home/ai/aa/anu-ai
  ANU_DB_PATH=apps/server/data/anu.db \
  ANU_MODEL_KEY=anu-local \
  ANU_MODEL_NAME=moonshotai/kimi-k3.1-pro \
  ANU_MODEL_URL=http://127.0.0.1:8120/v1/chat/completions \
  ANU_SANDBOX_MODE=process \
  ANU_SEARCH_URL=http://127.0.0.1:8888/search \
  ANU_WORKSPACES=apps/server/data/workspaces \
  HOST=127.0.0.1 PORT=8787 \
  /home/ai/.local/node24/node-v24.22.0-linux-x64/bin/node apps/server/dist/index.js
  ```
- النفق (quick tunnel):
  `cloudflared tunnel --url http://127.0.0.1:8787 --no-autoupdate --protocol http2`
  **كل إعادة تشغيل للنفق تغيّر الرابط**؛ الرابط الحالي عند التسليم:
  `https://format-represents-writing-checking.trycloudflare.com`
  تحقق منه بـ `curl <url>/health` → `{"ok":true,...}`.
- `index.html` بلا كاش، والأصول المجزّأة `max-age=3600`؛ بعد أي بناء اطلب Hard reload.

---

## 4. بوابات التحقق (شغّلها كلها بعد أي تغيير)

```bash
export PATH=/home/ai/.local/node24/node-v24.22.0-linux-x64/bin:$PATH
cd /home/ai/aa/anu-ai
npm run typecheck
npm run build
npm test                       # 26 اختبار باك إند
npm run test:e2e
npm run test:web-api
npm run test:ui                # verify-ui + verify-computer
CHROME_BIN=/usr/bin/chromium node apps/web/scripts/audit-product.mjs
node --import tsx scripts/verify-frontend-scope.mjs
node --import tsx apps/web/scripts/verify-avatar-variants.mjs
node --import tsx apps/web/scripts/verify-avatar-visual.mjs
node --import tsx apps/web/scripts/verify-expression-states.mjs
node --import tsx scripts/verify-agent-policy.mjs
node --import tsx scripts/verify-references.ts
node scripts/verify-reference-parity.mjs
node scripts/verify-productive-agent.mjs
```

`scripts/verify-frontend-scope.mjs` يحوي **بصمة SHA-256 لمجلد `apps/web/src/styles`**؛ بعد أي تعديل CSS حدّث البصمة:
```bash
HASH=$(node -e "const {createHash}=require('crypto');const {readFileSync,readdirSync}=require('fs');const {resolve}=require('path');const s=resolve('apps/web/src/styles');const h=createHash('sha256');for(const n of readdirSync(s).sort()){h.update(n);h.update(readFileSync(resolve(s,n)))}console.log(h.digest('hex'))")
sed -i -E "s/'[0-9a-f]{64}'/'$HASH'/" scripts/verify-frontend-scope.mjs
```

`apps/web/scripts/audit-product.mjs` و`scripts/verify-productive-agent.mjs` و`scripts/verify-reference-parity.mjs` و`apps/web/src/lib/plainText.ts` **غير متتبّعة** (untracked) لكنها مستخدمة؛ لا تحذفها.

---

## 5. حالة الواجهة الحالية عند التسليم (قرارات المستخدم النهائية)

### الشريط العلوي للهاتف / البوتات
- زر الحساب صغير في **أقصى اليسار**.
- الفقاعات الثلاث على اليمين بالترتيب: **الإشعارات (جرس ممتلئ) ← البحث ← `+`**.
- الإشعارات تفتح صفحة المهام.
- البحث **مضمن في نفس الصفحة** (لا نافذة منفصلة): عند الضغط ينكشف شريط من مكان الأيقونة بحركة خفيفة 200ms، يفلتر البوتات أثناء الكتابة، زر `×` للإلغاء على اليمين داخل الشريط، وإغلاقه 120ms. `Cmd+K` يفتحه.

### صفحة الحساب (`AccountView.tsx`)
- صفحة كاملة (لا انسدال drawer).
- رأس: صورة المستخدم/الاسم/البريد + سهم عودة على اليمين.
- مجموعة «الإعدادات» روابط مباشرة: الواجهة، الحاسوب، الأذونات، التطبيقات المرتبطة، الحساب.
- مجموعة «عام»: الإضافات، المحادثات.
- **لا يوجد** خيار «الإشعارات» ولا «الإعدادات» العام داخل الصفحة (أزالهما المستخدم صراحةً).

### بروفايل الوكيل (`DetailsPanel.tsx`)
- سهم رجوع صغير (34px) على اليمين، وقلم التعديل على يمين وجه البوت.
- ثلاثة تبويبات نصوص في المنتصف، متباعدة بالتساوي، بلا بطاقات ولا شريط ملتصق:
  الترتيب الحالي: **المهام ← المحادثات ← النشاط** (المحادثات في المنتصف كما طلب).
- القسم النشط له **إطار رمادي خفيف** (`--color-border-secondary`) مع انتقال 180ms؛ لا هالة ولا شريط أبيض ولا خلفية.
- محتوى التبويبات: النشاط = الحاسوب + المهام المجدولة؛ المهام = المهام المجدولة؛ المحادثات = `ConversationHistory`.

### متجر الإضافات
- داخل صفحة الحساب (وليس أيقونة مستقلة).
- يعرض 6 مهارات مدمجة فقط (`noAuth`) بلا تطبيقات خارجية وهمية؛ شريط بحث + شريحتا الإنتاجية/التواصل؛ سهم عودة على اليمين.

### المحادثات
- صفحة مستقلة `ConversationsView` تدعم وضعين: `bot` (بوت واحد) و`all` (كل البوتات مع شرائح صور البوتات). "عرض الكل" من بروفايل البوت يفتحها مع تحديد ذلك البوت.
- قائمة بروفايل البوت محدودة بـ5 مع رابط عرض الباقي.

### المهام / الإعدادات
- صفحة المهام: جرس + «المهام» يسار، مرشحات، سهم عودة يمين.
- الإعدادات صفحة كاملة بحركة `fade 140ms` (المستخدم رفض حركات الانزلاق).
- لا يوجد إنشاء يدوي للجدولة؛ الجدولة تتم بأداة الوكيل.

### الأفاتار (آخر عمل قبل التسليم)
- 90 وجهاً Frostlings (10 × 9) في `apps/web/public/assets/avatars/frostlings/`، بياناتها `frostlings.gen.ts` مولّدة عبر `apps/web/scripts/gen-frostlings.mjs`.
- الطبقة البيضاء مقصوصة على محيط الجسم (`silhouette`) لمنع أي هالة بيضاء.
- **حركة الطفو المستمرة أُزلت** من رؤوس الوكلاء (تبقت حركات الكلام/التفاعل/العمل).
- نظام جديد `apps/web/src/avatar/agentExpression.ts` يحوّل `LiveState` + أحدث صف إلى مرحلة (idle/thinking/working/tool/waiting/reacting/speaking/completed/error) ثم إلى تعبير Frostling مناسب، مع crossfade داخل SVG بـ220ms واحترام `prefers-reduced-motion`. بوابته: `verify-expression-states.mjs`.

---

## 6. محرك التنفيذ

- `ANU_AGENT_ENGINE=current` هو الافتراضي.
- `DshEngine` موجود في `apps/server/src/harness/dsh-engine.ts` لكنه **ليس افتراضياً**؛ رحلة واحدة تحققت (`DSH_ENGINE_LIVE_VERIFIED`) ولم يُثبت تكافؤ 12 سيناريو (بحث/جدولة/أهداف/مرفقات...). لا تُفعّله في الإنتاج ولا تدّع اكتماله.

---

## 7. أخطاء/فخاخ واجهتها (لا تكررها)

- استخدام `node` الافتراضي v18 كسر البناء بسبب `node:sqlite` و`styleText`؛ استخدم Node 24 دائماً.
- البصمة CSS تحتاج تحديثاً بعد كل تعديل تنسيق.
- أي إعادة تشغيل للخادم/النفق أوقفت النفق؛ أعد تشغيل الاثنين وتحقق من `/health`، ثم أخبر المستخدم بالرابط الجديد.
- `verify-ui.mjs` حساس لتوقيت حركات الـhover؛ استخدم الاستطلاع (poll) بدل انتقال واحد عند assert الـopacity.
- المستخدم رفض عدة تصاميم لتبويبات البروفايل وتصميم شريط البحث； لا تعدّلها دون طلب صريح.
- لا تضف تطبيقات خارجية إلى كتالوج الإضافات (كان يُعدّ «هراءً» من المستخدم).

---

## 8. عمل المستخدم غير المُلتزم (لا تلمسه ولا تلتزمه)

```
PLAN.md
apps/server/src/db.ts
apps/server/src/harness/runner.mjs
apps/server/src/harness/sandbox.ts
apps/server/src/host.ts
apps/server/src/memory.ts
apps/server/src/routines.ts
apps/server/tests/*
apps/web/src/components/config/AppSettings.tsx
apps/web/src/components/modals/Modal.tsx
apps/web/src/components/modals/SearchModal.tsx
apps/web/src/shared/types.ts
apps/web/src/store.ts
apps/web/src/styles/config.css
apps/web/src/styles/shell.css
package.json
packages/shared/src/index.ts
+ الملفات غير المتتبعة المذكورة في القسم 4
```
تأكد أن `git status -sb` يبقي هذه كما هي.

---

## 9. آخر السجل (من الأحدث)

```
f3090e8 refactor(account): settings sub-pages instead of notifications entry
2a696fc fix(ui): reorder header bubbles and restructure account page
00545c7 fix(ui): gray outline on active tab and three header bubbles
31f8947 feat(ui): account page, right-side tools, profile tabs
acd5871 feat(avatar): drive expressions from real agent state
a361ec6 fix(ui): remove idle floating motion from bot avatars
20289c6 fix(ui): mobile audit fixes and lighter search close  (تم التراجع عنه بـ9f06e3a)
...
```

---

## 10. ما الذي أفعله فوراً بعد التسليم؟

1. اقرأ `AGENTS.md` و`GATES.md` و`PLAN.md` (للعلم فقط؛ لا تعدّل الأخير).
2. شغّل البوابات أعلاه وأكد أنها خضراء قبل أي تغيير.
3. اسأل المستخدم صراحةً عن أي تغيير بصري جديد قبل تنفيذه، واكتب النطاق المتفق عليه في رسالتك.
4. إن احتجت تعديل CSS، حدّث بصمة `verify-frontend-scope.mjs` في نفس الالتزام.
5. التزم بالتغييرات الصغيرة scoped، ولا تض áreas عمل المستخدم غير الملتزمة.

انتهى التسليم. بالتوفيق.
