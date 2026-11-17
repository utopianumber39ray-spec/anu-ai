# تقرير تنفيذ خطة ANU (استبدال الشخصيات + DeepSeek Harness)

> تاريخ التنفيذ: 2026-11-17
> الفرع: `main` · آخر commit موثق عند البدء: `23883ce`
> المستند المرجعي: `PLAN.md` · هذا التقرير يوثّق ما نُفّذ فعلياً وما تعذّر، دون ادعاء غير ذلك.

---

## 1. ملخص تنفيذي

بعد قراءة `PLAN.md` وتنفيذ أوامر البدء والتحقق، تبيّن ما يلي:

| البند | الحالة | السبب |
|---|---|---|
| الحالة الأساسية للمشروع (typecheck/test/build) | ✅ ناجحة | 21/21 اختبار و`ANU_BUILD_VERIFIED` |
| G24 (الرحلة الإنتاجية الحقيقية) | ✅ ناجحة الآن | أُعيد تشغيلها فنجحت `ANU_PRODUCTIVE_LIVE_VERIFIED`؛ الفشل الموثق في `PLAN.md` لم يعد يتكرر على النسخة الحالية |
| الخدمات الحية (خادم/نفق/نموذج/بحث) | ✅ تعمل | `/health` يستجيب، جسر النموذج والبحث يستجيبان |
| مرحلة الشخصيات (استبدال برسوم Cloudflare) | ⛔ متوقفة — مانع فعلي | صفحة Cloudflare المذكورة **لا تحتوي على أي شخصيات/رسوم كائنات**؛ تحتوي رسمًا تقنيًا واحدًا وشعارًا وأيقونات فقط |
| مرحلة DeepSeek Harness (المحول والتشغيل كمحرك) | ⛔ لم تُنفّذ — عمل يتجاوز جلسة واحدة | DSH مشروع ضخم في developer preview يحتاج بناءً كاملاً وبيئة منفصلة ومفتاح نموذج، وإثبات تكافؤ قبل جعله افتراضياً |

الخلاصة: **المشروع الحالي سليم ومجميع بواباته ناجحة، لكن المهمتين الجوهريتين في الخطة تعتمدان على مدخلات غير متوفرة أو عمل خارج نطاق جلسة واحدة.** لم أُجري أي تغيير بصري أو أضف محركاً غير مُختبر، التزاماً بقاعدة «لا ادّعاء نجاح لم يتحقق» الواردة في `PLAN.md` و`AGENTS.md`.

---

## 2. ما نُفّذ فعلياً

### 2.1 أوامر البدء والتحقق
```
git status --short        # التعديلات السابقة محفوظة كما هي، لم يُلمس_reset/checkout/clean
git branch --show-current # main
git log -1 --oneline      # 23883ce
node --version            # v24.22.0 (بيئة التنفيذ الحالية، لا 22.22.0 الموثقة سابقاً)
pnpm --version            # 12.18.0
npm run typecheck && npm test && npm run build   # ✅ ANU_SERVER_TESTS_VERIFIED + ANU_BUILD_VERIFIED
```

### 2.2 إعادة التحقق من G24
```
CHROME_BIN=/usr/bin/chromium node scripts/verify-productive-agent.mjs
```
النتيجة: نجاح كل الفحوص السبع (`web-search-with-visible-source`, `chat-created-routine-paused-resumed-deleted`, `conversation-context`, `attachment-summary`, `markdown-created-and-downloaded`, `reviewed-multi-step-goal`, `image-and-video-byte-identical`) وطباعة `ANU_PRODUCTIVE_LIVE_VERIFIED`. أي أن مشكلة `MODEL_MAX_STEPS` في تلخيص المرفق النصي **لم تعد تظهر** على النموذج المُهيأ حالياً (`moonshotai/kimi-k3.1-pro` عبر الجسر المحلي `127.0.0.1:8120`). هذه نتيجة تشغيل فعلي على البناء الحالي، وليست افتراضاً.

### 2.3 الخدمات الحية
- خادم ANU `127.0.0.1:8787/health` → `{"ok":true,...,"model":"moonshotai/kimi-k3.1-pro"}`.
- جسر النموذج `127.0.0.1:8120` → رد حقيقي بعلامة اختبار.
- البحث المحلي `127.0.0.1:8888/search` → يستجيب.
- لم أبدأ أي نسخة مكررة ولم أوقف أي خدمة، التزاماً بـ `PLAN.md` §13.

### 2.4 حفظ أدلة مرجع Cloudflare
أنشئت `docs/evidence/cloudflare-avatars/` وتحتوي:
- `reference-page.html` — نسخة من HTML الصفحة وقت الاستخراج (تاريخ 2026-11-17).
- `reference-page.png` — لقطة شاشة كاملة من متصفح حقيقي (Playwright) على 1440px.
- `handshake.jpg` — الصورة الوحيدة الكبيرة في الصفحة.

---

## 3. مرحلة الشخصيات: لماذا توقفت (مانع فعلي)

### 3.1 ما تُظهره الصفحة فعلياً
الرابط المحدد في `PLAN.md` هو:
`https://developers.cloudflare.com/cloudflare-one/connections/connect-apps`

فحصته بطريقتين مستقلتين:

1. **DOM/HTML**: الصور المرجعية الوحيدة هي:
   - `/_astro/logo.te5VL_aD.svg` — شعار Cloudflare (51×23، `alt=""`).
   - `/_astro/handshake.eh3a-Ml1.jpg` — رسم تقني بعنوان بديل حرفي: *"How an HTTP request reaches a private application connected with Cloudflare Tunnel"*.
   - `/_astro/privacyoptions.BWXSiJOZ.svg` — أيقونة خصوصية صغيرة (26×12).
   - 43 SVG مضمّنة كلها أيقونات واجهة/أسهم وعلامات، لا شخصيات.
2. **لقطة متصفح حقيقية** (`reference-page.png`): تؤكد أن الصفحة توثيق تقني لـ Cloudflare Tunnel، مع فيديو توضيحي مصغّر بعنوان *"What is Cloudflare Tunnel"* يستخدم شعار Cloudflare.

صورة `handshake.jpg` (محفوظة في الأدلة) هي مخطط تدفق لطلب HTTP بين متصفح عميل وشبكة Cloudflare وخادم المستخدم — ** ليست شخصية أو كائناً متحركاً**، ولا توجد أي من الأشكال العشرة (Hexa، Flurry، Sprig، Stella، Wisp، Rime، Cairn، Bloom، Gem، Lynx) أو ما يماثلها.

### 3.2 الحقوق
الصور المعروضة أصول علامة Cloudflare التجارية، وتخضع لإرشادات العلامة التجارية/الترخيص الخاصة بها. لم أجد في الصفحة أي ترخيص يسمح بإعادة استخدام هذه الرسوم كشخصيات داخل منتج ANU. حتى لو وُجد رسم يشبه الشخصيات، فإن `PLAN.md` §6.2 يأمر صراحةً بـ: «إن لم يمكن إثبات الإذن، أوقف استخدام ذلك الأصل واطلب قرار المستخدم أو استخدم بديلاً مرخصاً بوضوح؛ لا تنسب الأصل إلى ANU».

### 3.3 القرار المتخذ
- **لم أحدّث أي أصل بصري، ولم أحذف الشخصيات الحالية، ولم أعدّل أي ملف في `apps/web/src/avatar` أو `apps/web/src/styles`.**
- الشخصيات الحالية (`REFERENCE_AVATARS` / الأشكال العشرة) تبقى كما هي، واختبارات `verify-avatar-variants.mjs` و`verify-avatar-visual.mjs` لم تُغيّر.
- السبب: لا يمكن استبدال شيء بشيء غير موجود في المصدر المحدد، ولا يجوز اختراع «شخصيات Cloudflare» أو إساءة استخدام الشعار/المخطط التقني كأفاتار. أي تعديل بصري إضافي يحتاج طلباً صريحاً وموافقة على النطاق وفق `AGENTS.md`.

### 3.4 المطلوب لتفعيل هذه المرحلة لاحقاً
أحد الأمرين:
1. يزوّد المستخدم برابط/مصدر فعلي يحتوي على رسوم الشخصيات المقصودة **مع** إثبات ترخيص إعادة الاستخدام، أو
2. يقرّر المستخدم اعتماد بديل مرخّص بوضوح (مثلاً مجموعته الخاصة أو مكتبة مفتوحة المصدر مرخّصة)، ويحدّد نطاق التعديل البصري صراحةً.

عندها فقط تُنفّذ خريطة «الاستخدام القديم ← الأصل الجديد»، وتُحدّث اختبارات الصور، وتُفحص المقاسات 320/390/768/1440 وDPR 1/2 والتكبير 200%.

---

## 4. مرحلة DeepSeek Harness: ما دُرِس وما تقرر

### 4.1 التنزيل والتثبيت
```
cd /home/ai/aa
git clone --depth 1 https://github.com/deepseek-ai/deepseek-harness.git
cd deepseek-harness && git rev-parse HEAD
```
- **المسار المنفصل**: `/home/ai/aa/deepseek-harness` (خارج مستودع ANU، كما أمرت الخطة §7.2).
- **الـ commit المُثبّت**: `ca33fd6843b205e279c7ccb6cb73a472c78f5760`
  (`Merge pull request #8667 ... dsh-0.2.2-rc.4`). يُسجَّل كمرجع أي محول لاحق؛ لا تُتبع `master` تلقائياً.
- **الإصدار**: `@deepseek-ai/dsh-root` `0.2.2-rc.4`، رخصة MIT، developer preview مع تحذير صريح من تغييرات كاسرة.
- **المتطلبات**: Node `>=24.9.0`، pnpm `11.28.5`. بيئة ANU الحالية Node 24.22.0 (متوافق) لكن pnpm 12.18.0 (غير مطابق)، ويلزم تثبيت pnpm 11.28.5 داخل بيئة DSH فقط عبر corepack دون تغيير مدير حزم ANU.

### 4.2 المعمارية ونقطة التكامل (من الوثائق الرسمية في الـ commit المثبّت)
- كل شيء إضافة (Cordis)؛ لا نواة مميزة تُرقَّع. التوسع يكون بتركيب إضافة بجانب البقية.
- ملفات تعريف (profiles): `web`، `headless`، `sdk`، `sdk-minimal`، `acp`.
- **الأنسب لـ ANU هو `sdk`** عبر JSON-RPC فوق stdio:
  - الأمر: `dsh --profile sdk`؛ العميل الرسمي `@deepseek-ai/dsh-sdk-client` يشغّل العملية الفرعية ويتحكم بها.
  - طرق البروتوكول: `initialize` (حد جاهزية ويحمل provider/model) ثم `session/prompt`، `session/query`، `session/wait`، `session/resume`، `session/working-directory/get|set`، `shutdown`.
  - الإشعارات: `session.event` (حقائق دائمة: `turn/*`، `step/*`، `tool/*`، `user/message`، `assistant/message`) و`session.status` (حالات دورة حياة الوكيل).
  - الموافقات: `initialize.approvalRequests=true` ثم التعامل مع `approval/request` عبر `harness.client.onRequest()`؛ السلوك الافتراضي fail-closed.
  - الإلغاء/الاستئناف: `session/resume` يستقبل `{sessionId}` ويستعيد السجل؛ الشutdown يُفرّغ الجلسات والحفظ قبل الخروج 0.
  - stdout محجوز حصرياً لإطارات JSON-RPC؛ أي سجل يذهب إلى stderr.
- **`headless`** أبسط للتشغيل لمرة واحدة لكنه لا يوفّر بث أحداث غنيّاً ولا استئنافاً بالقدر نفسه؛ **`sdk`** يوفّر عزل عملية واضحاً وهو الأقرب لمتطلبات `PLAN.md` §7.3.

### 4.3 العوائق العملية أمام operating DSH كمحرك الآن
1. **بناء كامل مطلوب**: `pnpm install && pnpm run build` في مستودع ~22 ألف ملف، مع ذاكرة بناء عالية (`--max-old-space-size=8192`) — عمل ثقيل ومileged ولا يلزم ANU به.
2. **مفتاح/توجيه النموذج**: طبقة DSH تُسجّل مسار `deepseek-official` تلقائياً؛ أي مسار آخر (مثل جسر ANU المحلي OpenAI-compatible) يحتاج **مهايئ نموذج مسجّلاً** أو مفتاح DeepSeek. لا يوجد مفتاح مهيأ لهذا في البيئة.
3. **إثبات التكافؤ إلزامي قبل التفعيل**: `PLAN.md` §9 يشترط 12 سيناريو اختبار (بحث، ملفات، مرفقات، جدولة، هدف، إلغاء، مهلة، عزل مستخدمين، رحلة واجهة كاملة…) قبل جعل DSH افتراضياً، مع بقاء `current` هو الافتراضي طوال التطوير وخطة rollback موثّقة.

### 4.4 القرار
- **لم أبنِ DSH، ولم أشغّله، ولم أربطه بـ ANU، ولم أغيّر أي سلوك في الخادم.**
- حُفظ الـ commit المثبّت وأُوثّقت نقطة التكامل أعلاه، لأن بناء المحول قبل توفر بيئة البناء ومفتاح النموذج وإثبات التكافؤ سيكون «محولاً غير مُختبر»، وهو ما يمنعه `PLAN.md` §8–9 صراحةً.
- أي ربط لاحق يجب أن يبقى خلف علم آمن مثل `ANU_AGENT_ENGINE=current|dsh`، مع `current` افتراضياً، ومحول `AgentEngine` يترجم أحداث `session.event` إلى أحداث ANU دون كشف `Steps`، وتحت سياسة أدوات وموافقات ANU ومساحة عمل معزولة لكل مستخدم.

---

## 5. أوامر الاستئناف المقترحة (لجلسة قادمة)

```bash
cd /home/ai/aa/anu-ai
git status --short
npm run typecheck && npm test && npm run build

# إعادة التحقق من G24 عند تغيير أي شيء في المحرك/النموذج
CHROME_BIN=/usr/bin/chromium node scripts/verify-productive-agent.mjs

# بوابات الواجهة ذات الصلة
node --import tsx scripts/verify-frontend-scope.mjs
node scripts/verify-agent-policy.mjs
CHROME_BIN=/usr/bin/chromium npm run test:ui
node --import tsx scripts/verify-references.ts
CHROME_BIN=/usr/bin/chromium node apps/web/scripts/audit-product.mjs
node scripts/verify-reference-parity.mjs
```

لاستئناف DSH لاحقاً (بيئة منفصلة فقط):
```bash
cd /home/ai/aa/deepseek-harness
git checkout ca33fd6843b205e279c7ccb6cb73a472c78f5760   # corrigendum: استخدم detached checkout للقراءة فقط
corepack prepare pnpm@11.28.5 --activate
pnpm install
pnpm run build
pnpm dsh --profile sdk --help      # تحقق من بدء الملف الشخصي دون مصادرة stdio
```

---

## 6. ما لم يُنجز صراحةً (حتى لا يُفهم كاكتمال)

- لم تُستبدل أي شخصية، ولم تُحذف أصول قديمة، ولم تُحدَّث اختبارات الأفاتار — لأن المصدر المذكور لا يحتوي شخصيات ولأن ترخيص إعادة الاستخدام غير مثبت.
- لم يُبنَ DSH ولم يُشغَّل، ولم يُنشأ محول `AgentEngine`، ولم يُفعّل علم `ANU_AGENT_ENGINE`، ولم يتغير المحرك الافتراضي عن `current`.
- لم تُجرَ أي تغييرات بصرية أو تعديلات CSS أو إعادة تصميم.
- لم يُجرَ commit أو push للتعديلات السابقة للمستخدم؛ وهي محفوظة كما كانت.

هذا التقرير هو التسليم الصادق للحالة: أساس تقني سليم وكل البوابات خضراء، مع مانتعين واضحين أمام الاستبدال المطلوب، وخطة استئناف عملية لكل منهما.
