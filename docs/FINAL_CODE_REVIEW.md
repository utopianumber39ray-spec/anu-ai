# المراجعة النهائية للكود المُنفَّذ — مشروع anu-ai

**المراجع:** وكيل المراجعة النهائي (`hy4 flash`)
**التاريخ:** 2026-11-23
**المشروع:** `/home/ai/t3project/anu-ai` — الفرع `main`، HEAD = `6fa473d`، شجرة العمل فيها 25 ملفاً مُعدَّلاً و15 ملفاً غير متتبَّع.
**المهمة:** مراجعة **الكود المُنفَّذ فعلياً** بعد إصلاحات أربعة وكلاء، مقابل تقرير التدقيق الأصلي (36 finding) وتقارير التحقق المرافقة، وتسجيل الانحدارات وتصحيح التناقضات والحكم النهائي.

---

## 0. منهجي وما قرأته فعلياً

### 0.1 المهارات والسياق (المرحلة 1)
قرأتُ بالفعل:
- `/home/ai/aaa/design-skills/COMPARISON.md` كاملاً.
- `/home/ai/.config/opencode/skills/frontend-design/SKILL.md` كاملاً (71 سطراً).
- `/home/ai/.config/opencode/skills/impeccable/SKILL.md` كاملاً + `scripts/command-metadata.json` كاملاً.
- من `reference/`: `craft-floor.md`, `audit.md`, `harden.md`, `polish.md`, `component-review.md`, `critique-rubric.md`, `mode-*`/`operate` حسب الحاجة.
- من المستنسخ `/home/ai/aaa/design-skills/impeccable/`: `README.md`, `DESIGN.md`, `AGENTS.md`, `CLAUDE.md`, `skill/SKILL.src.md`، وحقن `AGENTS.md` كتعليماتystem أثناء القراءة.
- **إعلان صدق:** لم أقرأ سطراً بسطر كل ملفات `reference/*.md` (≈49 ملفاً) ولا كل نسخ `docs/*` المولّدة في أدلة harness العشرة (`.pi`, `.qoder`, `.rovodev`, `.trae`, `.trae-cn`, `.veto`, `.vibe`, `.opencode`, `plugin`, `cursor-plugin`). تحققتُ من أنها نسخ مولّدة مطابقة المحتوى تختلف فقط بـ `{{placeholders}}` وتعليقات `<!-- rule:* -->` (وهو ما أعلنه زملائي في تقارير التحقق الأربعة)، وقرأتُ الملفات التي تحكم حكمي مباشرة. ما لم أقرأه لا يغيّر أي حكم أدناه، لكن لا أدّعي قراءته.

### 0.2 التقارير (المرحلة 2)
قرأتُ كاملاً: `DESIGN_AUDIT.md` (997 سطراً)، و-validation الأربعة (`VALIDATION_DESIGN_AUDIT.md`, `VALIDATION_IMPROVEMENT_ROADMAP.md`, `VALIDATION_COMPONENT_FIXES.md`, `VALIDATION_SKILL_WORKFLOW_NOTES.md`)، واطّلعتُ على الأصول الأربعة المقابلة (`IMPROVEMENT_ROADMAP.md`, `COMPONENT_FIXES.md`, `SKILL_WORKFLOW_NOTES.md`) عبر أقسامها ذات الصلة.

### 0.3 الكود (المرحلة 3)
- `git status --short` + `git diff` كامل (2442 سطراً، 25 ملفاً، +1149/−416) + قراءة الملفات المتأثرة في حالتها النهائية.
- **أوامر نفّذتها فعلياً** (النتائج في §5): `npm test`, `npm run typecheck`, `npm run build --workspace @anu/web`, `npm run build --workspace @anu/server`, `npm run test:audit`, `npm run test:ui`, `node scripts/verify-frontend-scope.mjs`, `node scripts/verify-quality-gates.mjs`, `impeccable detect --json apps/web/src`.
- **فحص متصفح مباشر كتبته في `/tmp` (لا تعديل للمشروع):** أقلعتُ التطبيق المبني وChromium، سجّلتُ الدخول، وقلتُ مقاسات `.app/.sidebar/.chat/.details` عند 768/880/881/1000/1180/1199/1200/1440، واختبرتُ دوران التركيز في `Modal` والأسهم في تبويبات `DetailsPanel`، وقرأتُ `getComputedStyle` لزر `.cfg-btn--primary` في الوضع الداكن.
- **أعدتُ حساب كل نسب التباين** بمعادلة WCAG 2.x (مع تركيب alpha) بسكربت مستقل في `/tmp`.

### 0.4 قيود صريحة
- لم أختبر قارئ شاشة حقيقي (NVDA/VoiceOver): أحكام ARIA من الكود ومن المتصفح لا من AT. **غير محسوم** عبر قارئ الشاشة.
- لم أُحاكِ `pointer: coarse` فعلياً لقياس كل العائلات الـ16: حكمي على أهداف اللمس قائم على CSS. **قياساً غير محسوم**.
- لم أُجرِ `npm ci` (التبعيات كانت مثبّتة أصلاً؛ أبلغتُ بذلك في §5).
- لم أعدّل أي ملف سوى هذا التقرير؛ لم أُنفّذ commit أو push أو تثبيت حزم.

---

## 1. الملخص التنفيذي

**الحكم النهائي: ❌ غير جاهز للدمج (Not ready to merge).**

| البند | العدد |
|---|---|
| Findings مُصلَحة بالكامل | **11** |
| Findings مُصلَحة جزئياً | **17** |
| Findings متبقية | **8** |
| المجموع | **36** ✅ |
| انحدارات/أخطاء جديدة مؤكَّدة | **7** (3 حرجة) |
| تصحيحات ما قبل الدمج | **12** مرقّمة بالأولوية |
| `npm test` | ✅ 20/20 |
| `npm run build --workspace @anu/web` | ✅ exit 0 |
| `npm run typecheck` | ❌ exit 1 (أخطاء سابقة + خطأ ويب سابق) |
| `npm run build --workspace @anu/server` | ❌ exit 2 (أخطاء `citations` سابقة) |
| `npm run test:audit` (متصفح) | ❌ exit 1 (timeout) |
| `npm run test:ui` (بـ node عادي) | ❌ exit 1 |
| سلسلة `verify-quality-gates.mjs` | ✅ exit 0 — لكنها تُشغّل بوابة المنتج بوضع ثابت `--static` (انظر R2) |
| `impeccable detect` | exit 2 — **205** finding استشاري |

**الخلاصة في سطرين:** الإصلاحات لمعظم أساسيات التباين والتركيز والحوار والتخطيط حقيقية ومُثبتة، لكن (أ) انحداراً جديداً في تباين زر أساسي بالوضع الداكن (2.60:1)، و(ب) انهيار مصداقية بوابات التحقق (بوابة متصفح تفشل ويُخفى ذلك بوضع ثابت + بوابة حوكمة صارت دائماً خضراء)، و(ج) ملف مصدر مطلوب للبناء وكل مستندات الحوكمة غير متتبَّعة في git — تجعل الدمج غير آمن.

---

## 2. الانحدارات والأخطاء الجديدة (مرتّبة بالخطورة)

### R1 — [حرج / P1] انحدار تباين زر `.cfg-btn--primary` في الوضع الداكن: 2.60:1
**الدليل:**
- `apps/web/src/styles/config.css:11` في الوضع الفاتح: `--cfg-on-solid: var(--color-bg-pane)` (= `#FFFFFF`) → أبيض على `#1F63D6` = **5.51:1** ✅.
- `apps/web/src/styles/config.css:20` في الوضع الداكن: `--cfg-on-solid: var(--color-text-primary)` (= `#EDF3FF`).
- `apps/web/src/styles/config.css:34`: `.cfg-btn--primary { background: var(--color-primary); ... }`، و`tokens.css:150` يعطي `--color-primary: #5B96FF` في الوضع الداكن.
- **قياس متصفح فعلي:** `color: rgb(237,243,255)` على `background: rgb(91,150,255)` → **2.60:1**.
- **ما كان قبل التعديل:** `.cfg-btn--primary` كان يستخدم `--color-on-primary` = `#0B1526`، أي **6.31:1** على `#5B96FF`. التعديل استبدل token صحيحاً بآخر خاطئ.
- نفس الخطأ في `config.css:40` (`.cfg-btn--danger`) و`:47` (`.cfg-icon-btn.cfg-btn--danger`): في الفاتح `#FFFFFF` على `#E72E3B` = **4.33:1** (فشل، لكنه كان موجوداً أصلاً — ليس انحداراً جديداً)؛ في الداكن 4.66:1 ✅.
- **الأثر:** فشل WCAG 1.4.2 AA على زر "ربط" في إعدادات التطبيقات المرتبطة (وتأكيد الحوار)، أي على إجراء حقيقي في الوضع الداكن. هذا يضرب الهدف P0-01 الذي كان المفترض إصلاحه.
**التصحيح:** في `:root[data-theme='dark']` اجعل `--cfg-on-solid: var(--color-on-primary)` (= `#0B1526`) بدل `var(--color-text-primary)`.

### R2 — [حرج / P0 إجرائي] "البوابات الخضراء" وهمية: بوابة المتصفح تفشل ويُخفى ذلك
**الدليل:**
- `npm run test:audit` مباشرةً → **exit 1**: `locator.waitFor: Timeout 30000ms exceeded ... waiting for locator('.cite-chip[href="https://example.com/report"]')` عند `apps/web/scripts/audit-product.mjs:368` (حسب ترقيم الكود الحالي). السبب المرجّح بقوة هو عيب `citations` المعروف في السيرفر (`harness.ts:154,163`، `web.ts:181`)؛ لم أُثبت السبب الجذري بالكامل → **غير محسوم سببياً**، لكن الفشل نفسه مؤكد ومُقاس.
- `npm run test:ui` بـ `node` عادي → **exit 1**: `ERR_MODULE_NOT_FOUND ... frostlings.gen`؛ التعديل استبدل `tsx/cjs/api` بـ `await import('../src/avatar/frostlings.gen.ts')` وأضاف محمّلاً جديداً، لكن **لم يُحدَّث `package.json`** — أمر `test:ui` ما زال `node apps/web/scripts/verify-ui.mjs` بلا `--import`.
- حتى مع `--import ./scripts/register-ts-loader.mjs` يتقدّم السكربت ثمarbox يفشل عند `getByText('الناتج')` (نفس مشكلة العرض).
- `scripts/verify-quality-gates.mjs:207` يُشغّل `['apps/web/scripts/audit-product.mjs', '--static']` **دائماً**، ويتجاهل فشل المتصفح. النتيجة: السلسلة تُبلّغ `exit 0 / ANU_QUALITY_GATES_VERIFIED` بينما البوابة الحقيقية فاشلة.
- `apps/web/scripts/audit-product.mjs:187` يُصدر `verdict.gate: 'PASS'` و`verdict.product: 'FAIL (known defects; apps/web/src is out of scope)'`، لكن `assert` على `verdict.product` يعمل **فقط تحت `--strict`** (`:499`)، وسلسلة الجودة لا تمرّره.
**الأثر:** الادعاء بـ"البوابات الثلاث exit 0" صحيح حسابياً لكنه **لا يعني أن الواجهة تحقَّقت**. لم يكتمل أي فحص متصفح ناجح.

### R3 — [حرج / P0] ملفات مطلوبة/حوكمية غير متتبَّعة في git
- `apps/web/src/lib/plainText.ts` غير متتبَّع (`??`)، ومستورد فعلياً من `Sidebar.tsx:8` و`config/TasksView.tsx:7`. `git log --all -- apps/web/src/lib/plainText.ts` → **صفر كوميتات**. أي clone نظيف يفشل في بناء الواجهة. (هذا هو الملف الذي أضافه المرجعون أنفسهم، وهو صحيح المحتوى لكنه غير مُودَع.)
- `PRODUCT.md`, `DESIGN.md`, وكل ملفات `docs/*.md` (التقارير الأصلية والتحقق الأربعة وهذا التقرير) غير متتبَّعة. `verify-quality-gates.mjs` يُبلّغ `contextFiles.product.present: true` و`schemaStamp: true` — لكن هذه الملفات **ليست في المستودع**، فالبوابة تتحقق من شجرة العمل لا من ما سيُدمج.
- `scripts/register-ts-loader.mjs`, `scripts/ts-resolve-loader.mjs`, `scripts/verify-quality-gates.mjs` غير متتبَّعة أيضاً.
**الأثر:** لا يمكن اعتبار أي حالة "جاهزة للدمج" وهي تعتمد على ملفات غير مُضافة إلى git.

### R4 — [P1] بوابة حوكمة `verify-frontend-scope.mjs` فُرِّغت من مضمونها
- قبل: `assert.equal(hash.digest('hex'), '120532e1…', 'Frontend CSS changed beyond the explicitly approved scope')` — أي تغيير بصري يفشل البوابة.
- بعد (`scripts/verify-frontend-scope.mjs:7,25-29`): يقارن بـ HEAD ويطبع `drift` فقط؛ `assert.deepEqual(changed, [], …)` محاط بـ `if (STRICT)`، ولا مستدعي يمرّر `--strict`.
- القياس الفعلي: `drift: ["base.css","cards.css","chat.css","config.css","content.css","modals.css","shell.css","tokens.css"]` ومع ذلك `ANU_FRONTEND_SCOPE_VERIFIED` وexit 0.
- هذا يتعارض مع `AGENTS.md` الذي يشترط طلباً وموافقة صريحة قبل أي تغيير بصري، ومع الغرض الأصلي للبوابة. (قد يكون تغييراً مقصوداً لتمكين عمل الوكلاء، لكنه إزالة لضمانة بدل استبدالها — ويجب أن يكون قراراً صريحاً موثّقاً.)

### R5 — [P2] `aria-controls` يشير إلى معرّفات غير موجودة في تبويبات البروفايل
- `DetailsPanel.tsx:117`: كل تبويب يحصل على `aria-controls={`panel-${t.id}`}`.
- `DetailsPanel.tsx:125`: عنصر `role="tabpanel"` واحد فقط، `id={`panel-${tab}`}`.
- النتيجة: تبويبان من ثلاثة يشيران إلى عناصر غير موجودة في DOM (تحقّقتُ في المتصفح: `controls: ["panel-tasks","panel-conversations","panel-activity"]` بينما `panel: "panel-conversations"` فقط). عيب ARIA 4.1.2، ويُكمل نمط التبويبات فقط جزئياً (P1-08).

### R6 — [P2] بوابة الجودة تتحقق من قيم لم تَعُد موجودة في الكود
- `verify-quality-gates.mjs` يُبلّغ نجاح `"dark tertiary 54% on #1A2740": 4.95` بينما `--color-bg-pane` الداكن صار `#202E4A` و`--color-text-tertiary` صار `#EDF3FF99` (لا 54% ولا `#1A2740`). فحص عقيم.
- ويُبلّغ فشل `"white on #2F7BF6": 3.97` بينما `--color-primary` صار `#1F63D6` — فشل استشاري لقيمة قديمة.
- في الوقت نفسه **لا يوجد أي فحص** للزوج الذي انحدر فعلاً (`#EDF3FF` على `#5B96FF` = 2.60). البوابة تعطي إحساساً زائفاً بالتغطية.

### R7 — [P2] `gradient-text` ما زال موجوداً (slop محظور في craft-floor)
- `impeccable detect` → 205 finding، منها 2 `gradient-text` (severity `warning`) عند `chat.css:123` و`voice.css:23` (`background-clip: text` مع تدرّج ونص شفاف).
- `craft-floor.md:33` يضع `gradient text` في قائمة **Refuse**: «Emphasis comes from weight or size». تقارير التحقق أوصت بإدراجه كـ finding؛ لم يُعالَج.
- كذلك `detect` يُبلّغ `design-system-color: 50`, `design-system-font-size: 86`, `design-system-radius: 63`, `bounce-easing: 3`, `side-tab: 1` — كلها استشارية لكنها تُظهر أن P1-12 وP2-02 وP2-14 ما زالت مفتوحة.

**ملاحظات إضافية غير حرجة:**
- `config.css:225`: عدّاد المهام `.sidebar-island__count` صار `color: var(--color-ink)` على `var(--color-warn)` → **3.68:1** فاتح و**3.09:1** داكن (تحسّن في الفاتح من 2.90، وتدهور طفيف في الداكن من 3.44)؛ كلاهما دون 4.5 لنص 11px. لا يزال فاشلاً.
- `SignIn.tsx:15`: `aria-invalid={!!error}` يُطبَّق على حقل البريد لكل خطأ، بما في ذلك خطأ تسجيل الدخول العام/`?login=failed` — دلالة ARIA غير دقيقة (P3-07 جزئي).
- `Transcript.tsx:135` و`Cards.tsx:208,210`: تكرار أنماط `sr-only` كـ inline style بينما `.sr-only` معرَّفة في `base.css:27` **ولم تُستخدم أي مرة** (`grep -rn 'sr-only' apps/web/src` → التعريف فقط). لا خطأ وظيفي، لكنه ازدواج وتكرار (P2-09/P3-01).

---

## 3. جدول حكم الـ36 finding

**المفتاح:** ✅ مُصلَح بالكامل · ◐ مُصلَح جزئياً · ❌ متبقٍ. الدليل من شجرة العمل الحالية (`path:line`).

| # | Finding | القرار | الدليل من الكود + الحكم |
|---|---|---|---|
| **P0-01** | تباين الزر الأساسي | ◐ | `tokens.css:60` `#1F63D6` (5.51 مع الأبيض، 4.55 مع الكانفاس)، `:225` hover `#1652BC` (7.08)، `base.css:53` `.btn--primary` يستخدم `--color-on-primary` ✅، `modals.css:83` `.cat-pill.is-active` ✅. **لكن** `config.css:34` استبدل `--color-on-primary` بـ `--cfg-on-solid` → **2.60:1 في الداكن** (R1). اقتراح التقرير بفصل `--color-action` عن `--color-primary` لم يُنفَّذ؛ غيّروا `--color-primary` نفسه (قرار تصميم مختلف، مقبول بشرط الرجوع للداكن). |
| **P0-02** | حلقة التركيز غير مرئية على الأزرق | ✅ | `base.css:20-24` `outline+box-shadow` ثنائي اللون؛ `tokens.css:98-99` حلقة `#0B1526`/هالة `#FFFFFF`، `:157-158` في الداكن `#EDF3FF`/`#0D1524`. **قياس:** الحلقة الفاتحة على الزر = 3.32:1، الهالة الداكنة على الأزرق الداكن = 6.31:1، الحلقة الداكنة على الورق = 15.7:1. تطبيقات إضافية: `config.css:327-336`, `shell.css:142-147`, `chat.css:156,165`, `modals.css:50,74`. تحفّظ: `box-shadow` بـ 4px لا يزال يُقتطع عند حواف `.modal`/`.card` ذات `overflow` — أفضل من 1px لكنه ليس كاملاً. |
| **P0-03** | الحوار لا يحبس التركيز | ✅ | `Modal.tsx:10-35` دورة Tab حقيقية + Escape + استعادة التركيز + `onCloseRef` (تحقّقتُ متصفحياً: 12 Tab بقيت داخل الحوار، Escape أغلقه). `ComputerViewer.tsx:25-47` نفس النمط. `AttachmentPreview.tsx:45-46` حسَّن الفلترة بـ `getClientRects()`. **تصحيح مهم:** الادعاء الأصلي بأن `AppSettings` بلا حوار كان خاطئاً — `git show HEAD:…AppSettings.tsx:28-48` يُظهر حاجز Tab موجوداً أصلاً مع حماية `.modal-root`. لم يُضف `inert` (التوصية 3)، لكن الحوارات الفعلية كلها محبوسة الآن. |
| **P1-01** | فصل الأسطح الداكنة 1.06:1 | ✅ | `tokens.css:138` `--color-bg-pane: #202E4A` **معتم** → **1.35:1** مقابل `#0D1524` (أعدتُ الحساب)، `:171` elevated `#24324E` (1.43)، `:169` hover `#2A3957` (1.58)، `:164` `--shadow-modal` حقيقي بـ offset+blur. `config.css:7-20` و`shell.css:4-13` يوجّهان الأسطح عبر توكنات. `--color-bg-sidebar` ما زال `#0A111D` (1.04) لكن `shell.css:11` يستبدله في الداكن بـ `--color-bg-elevated-hover`. |
| **P1-02** | تدرّج النصوص الباهتة | ✅ | `tokens.css:53-55` `#404B5E/#576171/#606A7A`. **حسابي:** 8.80 / 6.26 / 5.47 على الأبيض، 7.86 / 5.59 / 4.89 على الشريط، 7.28 / 5.18 / **4.52** على الكانفاس — كلها ≥4.5. الداكن `:144-146` `#EDF3FFA8/99/8F` → 6.29 / 5.41 / 4.91 على اللوحة، 6.07 / 5.23 / 4.75 على المرتفع. اعتمد الوكيل **`#606A7A`** الذي أوصى به تقرير التحقق لا `#6A7281` الذي اقترحه التقرير الأصلي — تصحيح صحيح. |
| **P1-03** | قصّ 601–773 | ◐ | **الكود مُصلَح:** `mobileLayout.ts:10-18` breakpoint **880**؛ `shell.css:193-195` sidebar **300px** عند 881–1180؛ `chat.css:239-247` `.app.has-details > .details` **overlay** تحت 1200 بـ `right:0`؛ `App.tsx:70` يضيف `has-details`. **قياس متصفح فعلي:** 768/880 → لوحة واحدة، 881 → sidebar 300 + chat 581 + details `position:absolute` عند x=581، 1199 → details absolute، 1200+ → static؛ **صفر عناصر مقصوصة** في كل المقاسات. **لكن:** (أ) `.chat:3` ما زال `min-width:424px` (التوصية 1 لم تُنفَّذ، لكنها غير ضرورية عملياً)، (ب) بوابة `audit-product.mjs:118-140` تُصدر إيجابية كاذبة 1094/768 (§4.1)، (ج) نطاق 881–1199 ليس ضمن مقاسات بوابة المتصفح `:265` (تختبر 601/768/773/1440 فقط). |
| **P1-04** | letter-spacing على العربية | ✅ | `grep -rn 'letter-spacing:' apps/web/src/styles/` → لا شيء إلا reset في `base.css:15` وصفر في `config.css:280`. حُذفت كل التعريفات الخمسة من `shell.css` (29/46/47/65/67). |
| **P1-05** | أربعة أنظمة أزرار / 12 ارتفاعاً | ◐ | `config.css:8` `.cfg-btn` `min-height:30` + `--radius-sm`، `:18` `.cfg-icon-btn` radius، `:35` `.cfg-seg` radius، `:323` toggle 24px، `:349` 44px على coarse، `shell.css:194` sidebar 300. لكن لا يوجد نظام موحّد 4 أحجام × 3 متغيرات؛ `.btn` لا يزال 36px وارتفاعات كثيرة باقية. |
| **P1-06** | بطاقات تختلف عرضها | ❌ | `cards.css:3` `.card { width:414px }` و`:22` `.question-card { width:560px }` — **لم يتغيّرا**. لم يُضف غلاف `<Card>` مشترك. (تحسّن واحد: `:4` `overflow: clip→hidden`، و`:1506-1507` ألوان حالة النتيجة.) |
| **P1-07** | المحادثة الفارغة لا تُعلّم | ❌ | `Transcript.tsx:144` غيّر العنوان إلى `role="heading" aria-level={1}` فقط (يخص P2-09)؛ لا توجد 3 نقاط بداية مشتقة من قدرات البوت. لا تغيير في `chat.css:141-143` أو `:35` (flex-end). |
| **P1-08** | التبويبات بالاسم فقط | ◐ | `DetailsPanel.tsx:12-17` ثوابت TABS، `:88-100` أسهم + Home/End + roving tabindex، `:109-121` ids/aria-controls/aria-selected/tabIndex، `:125` `role="tabpanel"` + aria-labelledby. **لكن** `aria-controls` يشير لمعرّفات غير موجودة (R5)، والشكل البصري في `details.css:21-23` لم يتغيّر (لا underline، ما زال `translateY(-1px)`). |
| **P1-09** | emoji كأيقونات زخرفية | ✅ | `Transcript.tsx:135` استبدل `.reaction-chip` بنص `emoji ×count` + تسمية مخفية صحيحة؛ `chat.css` حذف قواعد `.reaction-chip`/`__count`. الإيموجي بقي كمحتوى (صحيح) دون ازدواج في `aria-label`. |
| **P1-10** | `↗` كأيقونة | ✅ | `Transcript.tsx:80` صار `<Icon name="external_link" size={14} />` داخل `aria-hidden`، و`content.css:34` ضبط `.bubble__attachment-open` إلى `inline-flex`.لم يُضف `scaleX(-1)` في RTL — وفق `audit.md:59` نتحقق من الرندر لا نفترض النقص عيباً؛ **الرندر البصري للسهم غير محسوم**. |
| **P1-11** | أهداف اللمس | ✅ | `chat.css:155-156` `.composer__btn::before { inset:-8px }` (28→44)، `:170-171` `.composer__cta::before`، `:340-341` `.bubble__tool::before { inset:-9px }` (26→44)؛ `:338-343` `@media(pointer:coarse)` يُظهر أدوات الرد والوقت؛ `config.css:323,349` toggle 24→44×26؛ `shell.css:163-175` coarse؛ `audit-product.mjs:31-47` **16** عائلة. **تحفّظ:** لم أقس بـ touch مُحاكٍ (§0.4). |
| **P1-12** | hairlines / 109 hex / CSS ميت | ◐ | تحويل واسع `0.5px→1px` في `config.css` و`shell.css` و`cards.css`؛ حذف `.theme-tiles` بالكامل (`config.css:285-295`) و`.reaction-chip`. **لكن** `interactions.css` ما زال 1 بايت، `.share-btn` ما زال في `chat.css:25-30`، والعديد من hex باقية (`detect`: 50 `design-system-color`). |
| **P2-01** | لا مقياس مسافات / نصف بكسل | ◐ | لا `--space-*` في `tokens.css`؛ `chat.css:18` ما زال `padding: 7.5px 13.5px …`. تحسّن جزئي بتوحيد الحدود إلى 1px. |
| **P2-02** | تسرب سلم الخط | ❌ | لم تُضف `--text-xl/2xl`؛ `config.css:271` لا يزال h1 بـ 22px، و`grep` يُظهر أرقاماً كثيرة خارج سلم التوكنات (`detect`: 86 `design-system-font-size`). |
| **P2-03** | `text-align:left` داخل RTL | ◐ | أُصلح في `cards.css:25`, `config.css:143,159,171,184`. **باقٍ** في `details.css:30`, `modals.css:38,117`, `chat.css:101` (جدول). |
| **P2-04** | ارتفاعات ثابتة / 1.4.12 | ◐ | `shell.css:28,39,54`, `config.css:8,75,172,194,225,323`, `cards.css:9` صارت `min-height`. **باقٍ:** `details.css:30` (36px)، `:49` (الآن 24px بعد التحسين)، `base.css` menu item 30px. لم يُجرَ اختبار حقن 1.4.12. |
| **P2-05** | ثلاثة أنظمة أيقونات + emoji | ◐ | زال استعمال الإيموجي كأيقونة واجهة (P1-09)؛ `Icon`/`glyphs`/`ReferenceIcon` الثلاثة ما زالت كما هي. |
| **P2-06** | سلاسل middle-dot | ◐ | `AttachmentPreview.tsx:76-77` صار `{kindLabel}، {sizeLabel}`، وحذف الـ `·` من تفاعل الوكيل. **باقٍ** ≥8 مواضع: `Transcript.tsx:80,92`, `DetailsPanel.tsx:37,76`, `ConversationsView.tsx:76`, `ActivityLine.tsx:23-24`, `TasksView.tsx:43,63`, `ComputerLivePreview.tsx:35`, `Composer.tsx:197` (title). بوابة الجودة تُبلّغ `middleDots: 2` —计数 لا يطابق الـ grep. |
| **P2-07** | ثلاثة أغلفة إعدادات | ❌ | لم يتغيّر شيء في `AppSettings.tsx`/`BotSettingsModal.tsx`/`AccountView.tsx`. |
| **P2-08** | toast / قناة ملاحظات | ◐ | لم يُنفَّذ مكوّن `.toast` بعد. **لكن** أُضيف `role="alert"` على أخطاء: `Cards.tsx:56,123,154,210`, `DetailsPanel.tsx:80` (أصلح ابتلاع `ensureComputer` صامتاً في لوحة التفاصيل), `SignIn.tsx:22`, `CreateBotModal.tsx:76`, `ConnectAppsModal.tsx:50`, `SearchModal.tsx:40`, `ConversationHistory.tsx:47`, `ConversationsView.tsx:72`؛ و`role="status"` على حالات التحميل/الفراغ. `ComputerViewer.tsx:67` ما زال `.catch(() => {})` — الفشل الصامت باقٍ هناك. |
| **P2-09** | بلا heading/landmarks | ◐ | `.sr-only` أُضيفت في `base.css:27` (غير مستخدمة)، `Transcript.tsx:144` heading في الحالة الفارغة فقط. لا h1 في `ChatView` العادي، لا تحديث `document.title`، لا عناوين للمهام/المحادثات. |
| **P2-10** | النص المتدفق لا يُعلَن | ❌ | لم يُضف `aria-live` إلى `.bubble`؛ `ActivityLine` كما هو. حالات `role="status"` المضافة في قوائم المحادثات لا علاقة لها. |
| **P2-11** | `aria-current` | ✅ | `Sidebar.tsx:27` `'true'` صريح، `:102` البلاط المثبّت و`:110` الشريط المصغّر حصلا على `aria-current` — التماسك على كل العروض الثلاثة. |
| **P2-12** | مفاتيح A/B/C وهمية | ✅ | `Cards.tsx:76-81` معالج حروف نطاقه البطاقة فقط، `:95` `aria-keyshortcuts`، `:100` `role="radiogroup"`, `:104-108` `role="radio"` + `aria-checked` + roving `tabIndex` + `:82-93` أسهم. الاختصار أصبح حقيقياً. |
| **P2-13** | نصوص/ترتيب بطاقة الموافقة | ◐ | `Cards.tsx:20-26` توحيد معجم LABEL/OUTCOME، «سماح»→«السماح مرة واحدة»، `:53` تأكيد من خطوتين لـ«السماح دائماً». ترتيب DOM ما زال deny→always→allow (`:52-54`)، أي deny في أقوى موضع RTL — التوصية لم تُنفَّذ. |
| **P2-14** | `9999px` افتراضياً | ◐ | `config.css:8,18,35` نُقلت إلى `--radius-sm`؛ لا يزال `--radius-full` مستخدماً في أماكن كثيرة (`detect`: 63 `design-system-radius`). |
| **P3-01** | قواعد/ملفات ميتة | ◐ | حُذفت `.theme-tiles` و`.reaction-chip`. **باقٍ:** `interactions.css` (1 بايت)، `.share-btn` (`chat.css:25-30`)، وتكرار `.app-settings.is-simple .app-settings__head` (`config.css:240,250`). |
| **P3-02** | declarations مكرّرة | ◐ | `config.css:323,325` رفع specificity بـ `button.toggle.is-on…` أنهى تضارب الترتيب؛ `tokens.css:138` صار معتمًا. **باقٍ:** inline padding في `Cards.tsx:208,210`. |
| **P3-03** | حركة دخول كل الرسائل | ❌ | `chat.css:309` `.bubble { animation: message-in 240ms … both }` ما زال غير مشروط؛ `is-new` غير مستخدم في CSS. |
| **P3-04** | محاذاة الأرقام | ❌ | لم يُضف `font-variant-numeric: tabular-nums` على `body`؛ `(chat.css:44, config.css:166)` كما هما. |
| **P3-05** | دلالة لونية لحالات النجاح | ✅ | `cards.css:1506-1507`: `.is-connected/.is-sent/.is-allowed/.is-always` → `--color-success-text`، `.is-denied/.is-expired` → `--color-danger-text`. تحقّقتُ حسابياً: 4.71 فاتح / 5.30 داكن للنجاح، 5.32 / 4.68 للخطر. |
| **P3-06** | البحث لا يُغلق بنقرة خارج | ❌ | `Sidebar.tsx` لم يمسَّه أحد سوى `aria-current`؛ ما زال Escape و× فقط. |
| **P3-07** | `aria-invalid` منتِج واحد | ◐ | `SignIn.tsx:15` أضاف `aria-invalid` + `aria-describedby` (لكنه يُطبَّق على كل خطأ — دقة ناقصة، R8)؛ بقية الحقول لم تتغيّر. |

---

## 4. حسم التناقضات المطلوبة

### 4.1 بوابة `audit-product` تُبلّغ قصّ 1094/768 رغم breakpoint=880 — **إيجابية كاذبة مؤكَّدة**
- **السبب:** `audit-product.mjs:118-140` (`staticAudit`) يقرأ `.sidebar { width }` = 350 من `shell.css:6`، و`.chat { min-width }` = 424 من `chat.css:3`، و`.details { width }` = 320 من `details.css:3`، ثم يحسب `required = 1094` ويقارنها بـ 768 عبر `clipFinding` (`:74-83`)، مُصنِّفاً إياها P0 لأن 768 داخل `CLIP_BAND`.
- **الحقيقة المقاسة:** عند 768 و880 التطبيق في وضع `is-mobile-layout` (شريط واحد، `.chat` غير موجود كعمود، `.details` غير موجود)؛ عند 881–1180 الشريط 300px واللوحة `position:absolute`؛ عند 1200+ 350+320+chat كافٍ. **لا قصّ في أي مقاس** (جدول القياس في §0.3 ونتائجه في §2/P1-03).
- **الحكم:** الإيجابية كاذبة لأن الفحص الساكن لا يُطبّق `@media` ولا تغييرات `is-mobile-layout` ولا قاعدة `.app.has-details`. **يجب ألا يُقرأ إخراج `verdict.product: FAIL` على أنه عيب منتج حالي**؛ بل هو عيب في البوابة. وفي الوقت نفسه بوابة المتصفح (التي قد تكتشف هذا فعلياً) **لا تكتمل أصلاً** (R2).

### 4.2 أرقام التباين 4.52 / 4.89 / 4.95 / 4.97
| الرقم | المصدر | الحكم |
|---|---|---|
| **4.52** | `#606A7A` على كانفاس `#DCEBFF` | ✅ صحيح ومُطبَّق (`tokens.css:55`) — أعدتُ الحساب: 4.52. |
| **4.89** | `#606A7A` على شريط `#EAF3FF` | ✅ صحيح ومُطبَّق — أعدتُ الحساب: 4.89. (الوكيل اختار `#606A7A` بدل `#6A7281` الذي كان سيفشل بـ 4.33/4.01 — تصحيح سليم.) |
| **4.95** | «dark tertiary 54% على `#1A2740`» في `verify-quality-gates.mjs` | ⚠️ رقم قديم/غير ذي صلة: التقرير الأصلي قال 4.47، وتقرير التحقق صحّحه إلى **4.97**، والبوابة تستخدم **4.95**، والكود النهائي **لا يحتوي لا الـ 54% ولا `#1A2740`** (صار `#EDF3FF99` على `#202E4A` = 5.41). فحص عقيم (R6). |
| **4.97** | تصحيح تحقق من «dark tertiary 54%» | ⚠️ صحيح حسابياً لذاك الزوج القديم، لكنه **ملغى** في التصميم النهائي. لا يُستخدم. |
- **خلاصة:** الأرقام الحقيقية المعتمدة الآن هي **5.47 / 4.89 / 4.52** (فاتح) و**6.29 / 5.41 / 4.91** (داكن على اللوحة). 4.95 و4.97 أرقام تاريخية من نسخة سابقة من التصميم ويجب شطبها من البوابة.

### 4.3 عدد أهداف اللمس 16 مقابل 15
- `audit-product.mjs:31-47` `TOUCH_SELECTORS` يحتوي **16** محدّداً (عدّها مباشرةً: sidebar controls, account, composer btn, composer cta, bubble tool, reaction chip, toggle, cfg-btn, icon-btn, pinned tile, chat pill, sidebar search, apps row, artifact preview, signin submit, profile conversations).
- تقرير التحقق (VALIDATION_IMPROVEMENT_ROADMAP §3) أوصى بإضافة 4 مهام جديدة كان أهمها `2.11` لتوسيع HitArea، وتقرير `COMPONENT_FIXES` ذكر «~15 عائلة» في تعليق البوابة (`:60`).
- **الحكم:** **16 هو العدد الصحيح في الكود الحالي**؛ «15» كان تقديراً في وثيقة تحقق سابقة، و«2» هو عدد محدّدات البوابة القديمة قبل التعديل. لا تناقض جوهري — لكن ملاحظة: محدّد `.reaction-chip` ما زال في القائمة رغم **حذف الصنف فعلياً** من `Transcript.tsx` و`chat.css`، أي أن عائلة من الـ16vacuous. العدد الفعلي المُختبَر = 15.

---

## 5. حالة البناء والاختبارات (نتائج مُقاسة، لا مُستنتَجة)

| الأمر | النتيجة | التفاصيل |
|---|---|---|
| `npm ci` | ✅ (حسب إفادة المُكلِّف؛ لم أُعد تشغيله) | التبعيات موجودة في `node_modules`. |
| `npm test` | ✅ **exit 0** | 20/20 pass، 0 fail، `ANU_SERVER_TESTS_VERIFIED`. |
| `npm run build --workspace @anu/web` | ✅ **exit 0** | Vite build ناجح؛ تحذير حجم chunk 2.98MB (تحذير أداء لا خطأ). |
| `npm run build --workspace @anu/server` | ❌ **exit 2** | `harness.ts:154` `citations` غير موجود في `SandboxResult`؛ `:163` توقيع 8 وسطاء بدل 5–7؛ `web.ts:181` `citations` غير موجود في `Message`. **سابق على عمل الوكلاء** — لا يُنسب إليهم. |
| `npm run typecheck` | ❌ **exit 1** | نفس أخطاء السيرفر أعلاه، **وإضافةً** `TasksView.tsx:34` `conversationId` غير موجود في `Task`. تحقّقتُ بـ `git show HEAD:…TasksView.tsx:34` أن هذا الخطأ **موجود في HEAD ولم يمسّه أحد** — إفادة المُكلِّف بأن أخطاء typecheck محصورة في `citations` كانت ناقصة. |
| `npm run test:audit` (متصفح) | ❌ **exit 1** | timeout على `.cite-chip` — انظر R2. |
| `npm run test:ui` | ❌ **exit 1** | `ERR_MODULE_NOT_FOUND` لـ `frostlings.gen` — انظر R2. |
| `node scripts/verify-frontend-scope.mjs` | ⚠️ **exit 0** | يطبع drift بـ 8 ملفات CSS ثم ينجح (R4). |
| `node scripts/verify-quality-gates.mjs` | ⚠️ **exit 0** | `ANU_QUALITY_GATES_VERIFIED`، لكنه يستدعي `audit-product --static` ويعتبرDetect استشارياً (R2/R6). |
| `impeccable detect --json apps/web/src` | exit **2** | **205** finding: `design-system-font-size` 86، `design-system-radius` 63، `design-system-color` 50، `bounce-easing` 3، `gradient-text` 2، `side-tab` 1. (المُكلِّف ذكر 207؛ قياسي 205 — الفرقprobably من تعديلين أثناء العمل.) |

**ملاحظة بناء حرجة:** `npm run build` الكامل سيفشل لأنه يبدأ ببناء السيرفر (أخطاء `citations`). نجاح بناء الواجهة وحده لا يعني أن المنتج يُبنى.

---

## 6. تصحيحات ما قبل الدمج (مرقّمة بالأولوية)

1. **【P0 · حاجز دمج】أضف إلى git الملفات المطلوبة:** `apps/web/src/lib/plainText.ts` (وإلا clone نظيف لا يُبنى)، و`PRODUCT.md`, `DESIGN.md`, `scripts/register-ts-loader.mjs`, `scripts/ts-resolve-loader.mjs`, `scripts/verify-quality-gates.mjs`، وملفات `docs/*.md` التي يُفترض أن تكون سجلّاً. تحقّق بـ `git status` نظيف مقابل origin قبل الدمج. *(R3)*
2. **【P0 · حاجز دمج】أصلح انحدار التباين الداكن:** في `config.css:20` اجعل `--cfg-on-solid: var(--color-on-primary)` في الوضع الداكن؛ أعد القياس: `#0B1526` على `#5B96FF` = 6.31:1. أضف هذا الزوج صراحةً إلى `verify-quality-gates.mjs`. *(R1, R6)*
3. **【P0 · إجرائي】أصلح بوابة المتصفح قبل الادعاء بالتحقق:** حدّث `package.json` `test:ui` إلى `node --import ./scripts/register-ts-loader.mjs …`، واعتبر `npm run test:audit` غير ناجح حتى يكتمل (لا تُخفَ拭ه بـ `--static`)، أو عالج عيب `citations` في السيرفر أولاً لأنه يعطّل كل الفحوص المتصفحية. اجعل `verify-quality-gates.mjs` يفشل إن فشلت بوابة متصفح واحدة. *(R2)*
4. **【P1】أعد مصداقية بوابة الحوكمة:** إمّا استعد التحقق الصارم بالـ digest المُثبّت، أو وثّق قراراً صريحاً بتغيير سياسة `AGENTS.md` واجعل `--strict` هو الوضع الافتراضي في سلسلة الجودة. لا يُقبل أن تطبع البوابة `drift` من 8 ملفات ثم تُعلن نجاحاً. *(R4)*
5. **【P1】صحّح إيجابية القصّ الكاذبة في `audit-product.mjs`:** في `staticAudit`، لا تُطبّق `clipFinding` إلا إذا لم يكن breakpoint 880 نشطاً؛ اقرأ `mobileLayout.ts` و`.app.has-details`، أو ببساطة صنّف النتيجة `informational` في الوضع الساكن. *(R1 في §4, P1-03)*
6. **【P1】أكمل نمط التبويبات:** إمّا أنشئ ثلاثة `role="tabpanel"` مع `hidden`، أو حدّث `aria-controls` ديناميكياً ليشير إلى اللوحة الحالية فقط؛ أضف underline بـ 2px بدل `translateY(-1px)` في `details.css:23`. *(R5)*
7. **【P1】أضف فحوص التباين الناقصة للبوابة:** `#EDF3FF` على `#5B96FF`، `#0B1526` على `#A85D00`/`#C8770C` (عدّاد المهام 3.68/3.09)، واستبدل الأزواج القديمة (`#2F7BF6`، `#1A2740`، 54%) بالقيم الحالية. *(R6)*
8. **【P2】أزل `gradient-text` المتبقي** في `chat.css:123` و`voice.css:23` ( craft-floor Refuse ) أو وثّق استثناءً مقبولاً. *(R7)*
9. **【P2】أغلق الـ findings المتبقية ذات الأثر الحقيقي:** P2-10 (إعلان الرد النهائي عبر `role="status"` مخصّص)، P1-07 (3 نقاط بداية في المحادثة الفارغة)، P2-09 (h1 في `ChatView` + `document.title`)، P2-08 (Abort/رسالة خطأ في `ComputerViewer.tsx:67`).
10. **【P2】وحّد الشكل المتبقي:** P1-06 (عرض البطاقات 414/560)، P2-01 (سلم مسافات + إزالة 7.5px)، P2-02 (أدوار خط)، P2-03 (`text-align:start` في `details.css:30`, `modals.css:38,117`)، P3-03 (تقييد `message-in` بـ `.is-new`)، P3-04 (tabular nums على body).
11. **【P3】نظافة:** احذف `interactions.css` و`.share-btn` والتكرار في `config.css:240/250`، واستخدم `.sr-only` بدل الـ inline styles في `Transcript.tsx:135` و`Cards.tsx:208/210`، وصحّح `aria-invalid` في `SignIn.tsx:15` ليرتبط بحقل البريد فقط.
12. **【P3】وثّق القرارات:** سجّل صراحةً أن `--color-primary` تغيّر من `#2F7BF6` إلى `#1F63D6` (كان قراراً مُثبّتاً في `REDESIGN_PLAN.md`)، وأن breakpoint انتقل إلى 880، وأن بوابة النطاق غيّرت سياستها — حتى لا تُعاد مناقشتها في كل مراجعة.

---

## 7. الحكم النهائي

**❌ غير جاهز للدمج.**

**لماذا:** البنية الأساسية أُصلحت بصدق — 11 finding مكتمل، وقياسات التباين والتخطيط والحوار أُثبتت بالمتصفح، وتصحيح `#606A7A` كان دقيقاً، وحلقة التركيز الثنائية تعمل، وحاجز `Modal` مُثبت بالتجربة. لكن ثلاثة حواجز تمنع الدمج:

1. انحدار تباين **2.60:1** على زر أساسي في الوضع الداكن (R1) — يخالف نفس الهدف P0-01 الذي بُني الإصلاح لأجله.
2. منظومة تحقق تُعلن أخضر بينما **بوابتا المتصفح فاشلتان** والبوابة الساكنة تُصدر إيجابية كاذبة (R2 + §4.1).
3. **ملفات مطلوبة للبناء ومستندات الحوكمة غير متتبَّعة** في git (R3) — لا يمكن دمج حالة غير قابلة للاستنساخ.

**ما أُنجز فعلاً ويُحفظ:** `P0-02`, `P0-03`, `P1-01`, `P1-02`, `P1-04`, `P1-09`, `P1-10`, `P1-11`, `P2-11`, `P2-12`, `P3-05` — لا تُتراجع هذه أثناء معالجة التصحيحات أعلاه.

**إعادة المراجعة بعد:** تنفيذ التصحيحات 1–7 على الأقل، ثم إعادة تشغيل `npm run test:audit` و`npm run test:ui` بنجاح فعلي (لا وضع `--static`)، وإعادة قياس `.cfg-btn--primary` في كلا الثيمين، و`git status` نظيف. حينها يمكن إعادة إصدار حكم «جاهز للدمج».

---

*أُعدّ هذا التقرير بالعربية، بعد قراءة المهارات والتقارير والكود فعلياً، وبقياس أوامر ومتصفح حقيقيين. لم يُعدّل أي ملف سوى هذا الملف؛ لم يُنفَّذ commit أو push أو تثبيت حزم أو وكيل فرعي.*
