# تقرير تنفيذ خطة ANU (استبدال الشخصيات + DeepSeek Harness)

> تاريخ التنفيذ: 2026-11-17 · الفرع `main`
> هذا التقرير يوثّق ما نُفّذ فعلياً على البناء النهائي، دون ادعاء غيره.

---

## 1. الحالة النهائية

| البند | الحالة |
|---|---|
| الشخصيات الهندسية القديمة | ✅ أُزيلت من الكود والاختبارات |
| شخصيات Frostlings (10 أجسام × 9 تعابير = 90 وجهاً) | ✅ نشطة في كل مواضع الظهور، مطابقة للملفات المحلية |
| البوابات (typecheck/test/build/e2e/web-api/ui/audit/references/parity/avatar) | ✅ كلها ناجحة |
| G24 (الرحلة الإنتاجية الحقيقية) | ✅ `ANU_PRODUCTIVE_LIVE_VERIFIED` |
| DeepSeek Harness كمحرك خلفي | ✅ محول `AgentEngine` منفذ ومُختبر برحلة حقيقية؛ يبقى `current` هو الافتراضي (تفاصيل §5) |
| تعابير تلقائية وحركات إضافية وإزالة خيار نوع البوت | ✅ مُنجز (تفاصيل §7) |

---

## 2. استبدال الشخصيات (مُنجز)

### 2.1 المصدر الصحيح
المصدر هو `/home/ai/anu-frostlings-svg/` — حزمة SVG مُتتبّعة (potrace) مباشرةً من الصورة المرجعية التي زوّد بها المستخدم (`reference-original.png`، 1400×1892). تحتوي على 10 شخصيات × 9 تعابير = 90 ملفاً، إلى جانب نسخ lineup/dark-row/أيقونات و`sprite.svg`.

> ملاحظة تصحيحية: التفسير الأولي بأن المقصود هو رسم صفحة Cloudflare كان خاطئاً؛ تلك الصفحة مجرد واجهة نفق تقني لل مشروع ولا تحتوي شخصيات. اعتُمد المجلد الصراحةً المذكور أعلاه.

### 2.2 ما نُسخ محلياً
- `apps/web/public/assets/avatars/frostlings/` — 90 ملف SVG (952 KB)، نسخة محلية لا تعتمد على مجلد خارجي وقت البناء.
- `docs/evidence/frostlings/` — الصورة المرجعية، `README`، `config.json`، `manifest.json`، تقرير الألوان، `sprite.svg` ولقطات المقارنة (الإسناد والمصدر محفوظان).

### 2.3 التوصيل البرمجي
- `apps/web/scripts/gen-frostlings.mjs` يولّد `apps/web/src/avatar/frostlings.gen.ts` من الـ90 ملفاً؛ البيانات مطابقة لها بايتاً (يتحقق من ذلك `verify-avatar-variants.mjs`).
- `avatarVariants.ts` و`geometricShapes.ts` و`BotAvatar.tsx` تعتمد الآن على المسارات المتتبّعة. حُذفت `shapes.gen.ts` و`gen-shapes.mjs` القديمتان. `GROK_EYES_AVATARS` اسم غير مفعّل يشير إلى المجموعة الجديدة.
- **حُفظ سلوك الواجهة بالكامل**: المقاس، `viewBox`، نسبة الطفو 1.533x، حلقة التحديد، حركات `avatar-float`/`blink`/`talk` مع `prefers-reduced-motion`، نجمة البوت، ومنتقي الألوان (لون الجسم يظل من `palette(color)`). تغيّرت فقط مسارات الجسم والوجه لتصبح مطابقة للمرجع.
- خريطة الأشكال القديمة (`LEGACY_SHAPE_MAP`) تبقي البوتات المحفوظة بمعرّفاتها القديمة على وجه صحيح.

### 2.4 التحقق البصري والآلي
- `node apps/web/scripts/gen-frostlings.mjs` → `FROSTLINGS_GENERATED`.
- `node --import tsx apps/web/scripts/verify-avatar-variants.mjs` → `AVATAR_VARIANTS_VERIFIED` (فحص تحقق المطابقة بايتاً مع كل ملف SVG، 90 وجهاً، لا مراجع قديمة).
- `node --import tsx apps/web/scripts/verify-avatar-visual.mjs` → `AVATAR_VISUAL_VERIFIED` (مصفوفة 90 وجهاً في متصفح حقيقي: الأعين داخل الجسم، بلا قص على 120px و24px، بلا أخطاء console؛ اللقطة `/tmp/opencode/avatar-visual-proof.png`).
- `npm run test:ui` → `ANU_UI_VERIFIED` و`ANU_COMPUTER_VERIFIED`؛ فحص صورة منتقي الأشكال `apps/web/test-results/geometry-picker.png` يظهر الأشكال الجديدة في التطبيق الفعلي.
- `audit-product` نجح على 320/390/768/1440 بلا أخطاء console أو أهداف لمس صغيرة.
- حدّثتُ `AGENTS.md` و`GATES.md` (G12) لتصف المجموعة الجديدة.

> ملاحظة أداء: تضمين مسارات الـ90 وجهاً رفع حجم حزمة JS من ~502 KB إلى ~1.1 MB ( gzip ~154 KB → ~395 KB ). مقابل ذلك يحصل التطبيق على رسوم المرجع الدقيقة بلا طلبات شبكة إضافية. لم يُرصد أثر على بوابات القبول أو زمن التحميل في الفحوص الجارية.

---

## 3. البوابات المنفذة على البناء النهائي

```
npm run typecheck                       ✅
npm test                                ✅ 21/21  ANU_SERVER_TESTS_VERIFIED
npm run build                           ✅ ANU_BUILD_VERIFIED
npm run test:e2e                        ✅ ANU_E2E_VERIFIED
npm run test:web-api                    ✅ ANU_WEB_API_VERIFIED
node --import tsx scripts/verify-frontend-scope.mjs   ✅ ANU_FRONTEND_SCOPE_VERIFIED
node scripts/verify-agent-policy.mjs    ✅ ANU_AGENT_POLICY_VERIFIED
node --import tsx scripts/verify-references.ts        ✅ ANU_REFERENCES_VERIFIED
node scripts/verify-reference-parity.mjs              ✅ ANU_REFERENCE_PARITY_VERIFIED
CHROME_BIN=/usr/bin/chromium npm run test:ui          ✅ ANU_UI_VERIFIED / ANU_COMPUTER_VERIFIED
CHROME_BIN=/usr/bin/chromium node apps/web/scripts/audit-product.mjs ✅ ANU_PRODUCT_AUDIT_VERIFIED
node --import tsx apps/web/scripts/verify-avatar-variants.mjs ✅
node --import tsx apps/web/scripts/verify-avatar-visual.mjs   ✅
node scripts/verify-productive-agent.mjs             ✅ ANU_PRODUCTIVE_LIVE_VERIFIED
```

كان الفشل الموثق لـG24 بسبب `MODEL_MAX_STEPS` في تلخيص المرفق النصي **لم يعد يتكرر** على النموذج المهيأ حالياً (`moonshotai/kimi-k3.1-pro`)؛ أُعيد تشغيل الرحلة مرتين فنجحت كليهما.

---

## 4. الخدمات الحية
خادم ANU على `127.0.0.1:8787/health`، جسر النموذج `127.0.0.1:8120`، والبحث `127.0.0.1:8888` كلها تستجيب. لم أوقف أو أكرر أي خدمة.

---

## 5. DeepSeek Harness (محول منفذ ومُختبر جزئياً)

- المستودع المنفصل `/home/ai/aa/deepseek-harness` مُثبّت عند `ca33fd68` (`0.2.2-rc.4`)، وبُني بالكامل بنجاح (`pnpm install` بـ11.28.5 ثم `pnpm run build`: 10/10 gates، 381 أداة client).
- التوجيه إلى جسر النموذج المحلي تم عبر `config/dsh-local-bridge.patch.yml` (مسار `llm-pi-ai` بـ`api: openai-completions` و`baseURL: http://127.0.0.1:8120/v1`)؛ `DEEPSEEK_BASE_URL` وحده لا يعمل لأنه يستهدف `/messages` لا `/chat/completions`.
- في ANU: `apps/server/src/harness/engine.ts` يعرّف `AgentEngine`، و`dsh-protocol.ts` عميل JSON-RPC محلي (بدون أي اعتماد على حزم DSH)، و`dsh-engine.ts` يشغّل `dsh --profile sdk` ويتحكم به. `Harness.execute` لم يتغير جوهرياً؛ أحداث DSH تُترجم إلى مفردات ANU نفسها فلا تظهر `Steps` في الواجهة.
- الأمان: `DSH_HOME` ومعرّف الجلسة فريدان لكل مستخدم/مهمة، الموافقات fail-closed بقائمة أدوات مسموح بها صراحةً، والأدوات الخطرة (shell/table/plugin/schedule) مرفوضة؛ الجدولة والأهداف والتفاعلات تبقى تحت سلطة ANU.
- **التحقق الحقيقي**: خادم شغّل بـ`ANU_AGENT_ENGINE=dsh` أعاد رد نموذج فعلياً عبر DSH SDK (`scripts/verify-dsh-engine.mjs` → `DSH_ENGINE_LIVE_VERIFIED`)؛ و26 اختباراً وحدةً من ضمنها ترجمة الأحداث وسياسة الرفض تمر.
- **الحدود**: `ANU_AGENT_ENGINE` لا يزال `current` افتراضياً. تكافؤ السيناريوهات الاثني عشر (بحث/جدولة/أهداف/مرفقات/وسائط/إلغاء/عزل…) لم يُثبت بعد، لذا لا يُدعى أن DSH جاهز للإنتاج ولا يُفعّل افتراضياً.

---

## 6. ما لم يُنجز صراحةً
لم يُثبت تكافؤ DSH الكامل، ولم يُجعل افتراضياً. بقية أعمال استبدال الشخصيات أُنجزت وتحققت على البناء النهائي نفسه.

---

## 7. طلبات واجهة إضافية (مُنجزة)

- **تعابير تلقائية**: كانت التعابير ثابتة (لا يمرّر أي مكوّن خاصية `expression`). الآن تتبع حالة البوت فعلياً: `starry` عند التفاعل، `wide-eyed` عند الكلام، `curious` أثناء تنفيذ مهمة، وإلا تعبير الشخصية الافتراضي؛ مع بقاء خاصية `expression` الصريحة متقدمة عليها.
- **حركات**: وُجدت أصلاً حركات الطفو والرمش والتحدث والتفاعل مع احترام `prefers-reduced-motion`؛ أُضيفت حركة `avatar-working` ناعمة أثناء العمل.
- **خيار نوع البوت**: حُذف خيارا «مساعد شخصي / زميل في الفريق» من نافذة إنشاء البوت، وأصبح الإنشاء بـ`mode: 'personal'` دائماً، وتبُسّط النص الافتراضي في المحادثة الفارغة تبعاً لذلك.

---

## 8. مراجعة الواجهة عبر النفق (2026-11-17)

- الرابط الحي: `https://performer-antonio-constraints-foreign.trycloudflare.com`. جُرّبت الواجهة بالمتصفح (دخول، محادثة حقيقية، إنشاء بوت، المهام، الإعدادات، الوضع الداكن، الهاتف).
- **عيوب أُصلحت**:
  1. عيون البوتات كانت تظهر سوداء في الوضع الداكن لأن الطبقة البيضاء تحت الجسم كانت تستخدم مسار الجسم نفسه بدل مسار الـunderlay الخاص بملف SVG الأصلي؛ أُصلح المصدر ويُستعمل الآن `face.underlay`، مع إدخاله 0.992 نحو الداخل لإزالة هالة بيضاء على الحواف.
  2. نصوص افتراضية إنجليزية في واجهة عربية (دور البوت/تعليماته/شخصيته والمهارة) → عربية.
  3. أحرف الحساب «ما» من «مراجع التصميم» → «مت» بتجاهل ألف لام التعريف.
  4. نافذة «ربط التطبيقات» كانت 900×702 فارغة تماماً عند غياب التطبيقات → نسخة مدمجة 460px بنص كامل غير مقطوع.
  5. RTL: زر إغلاق النوافذ وحشوة شارة التطبيقات استُبدلت من خصائص `right/left` الفيزيائية إلى خصائص `inset-inline-*/padding-inline-*/margin-inline-*` المنطقية.
- كل البوابات الـ14 خضراء بعد هذه التعديلات، والخادم يعمل على البناء المُصلَّح خلف النفق.
