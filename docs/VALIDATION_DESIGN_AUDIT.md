# التحقق النقدي من تقرير تدقيق التصميم — ANU

**الملف المُختبَر:** `/home/ai/t3project/anu-ai/docs/DESIGN_AUDIT.md` (997 سطراً)
**المشروع:** `/home/ai/t3project/anu-ai` — الكوميت `6fa473d` (مطابق لما يذكره التقرير)
**تاريخ التحقق:** 2026-11-23
**منهج التحقق:** قراءة كاملة لمنهجية `impeccable` (المثبّتة والمستنسخة) و`frontend-design`، ثم قراءة `DESIGN_AUDIT.md` كاملاً، ثم فحص كل ملف مصدر مُستشهد به فعلياً، وإعادة حساب كل نسبة تباين برمجياً بمعادلة WCAG 2.x، والتحقق من أرقام WCAG 2.2 من مرجع W3C الرسمي.
**قيود التحقق:** لم أُجرِ بناءً ولا جلسة متصفح ولا تشغيلاً لـ `impeccable detect` (بناءً على قيود المهمة). لذلك أحكم على *صحة الادعاءات* لا على *الرندر الفعلي* — تماماً كما فعل التقرير الأصلي. أي حكم أدناه يخصّ الكود والمستندات لا الصورة المرئية.

---

## 1. الحكم الإجمالي

**الحكم: التقرير صالح كأساس عمل، لكنه غير صالح للاقتباس كما هو — يحتاج تصحيحاً موضوعياً في 13 موضعاً من أصل 36 finding، من بينها خطآن جوهريان في مرجعية WCAG وحساب التباين، وخطأ منهجي واحد في تقييم `prefers-reduced-motion`.**

| البند | النتيجة |
|---|---|
| عدد الـ findings | 36 (3 P0 + 12 P1 + 14 P2 + 7 P3) |
| مؤكَّدة | **23** |
| تحتاج تصحيحاً | **13** |
| مرفوضة | **0** |
| أخطاء `path:line` صريحة | 9 مواضع |
| أخطاء حسابية/رقمية | 9 مواضع |
| أخطاء مرجعية WCAG | 3 مواضع (eline including SC number + level + معيار ناقص) |
| نقاط غائبة جوهرية | 7 مواضع (أهمها غياب بُعد Implementation Integrity والمُكشاف الحتمي) |

**ما أُحسن التقرير فيه فعلاً:** الجزء الأعظم من الادعاءات مدعوم بالنص الحقيقي؛ أرقام الأسطر في الغالب دقيقة (باستثناء 9 مواضع)； منهجية "القياس لا التخمين" في التباين صحيحة في جوهرها； ربط الـ findings بأثر المستخدم واضح； تصنيف الـ modes وفق مفردات impeccable سليم في معظمه； وقائمة نقاط القوة (§4) دقيقة قابلة للتحقق.

**ما يُضعفه:** (أ) خلط في أرقام WCAG 2.2 ومستوياتها، (ب) أخطاء حسابية في الوضع الداكن تحديداً، (ج) وصف ممارسة محظورة في منهجية impeccable (القتل الشامل للحركة) على أنها نقطة قوة، (د) لوحة تقييم من اختراع التقرير (8 أبعاد/160) لا لوحة impeccable الخماسية /20، وغياب بُعد الأداء وبُعد سلامة التنفيذ نهائياً، (هـ) لم يُشغَّل المُكشاف الحتمي الذي يعتبره impeccable «CRITICAL» في التدقيق.

---

## 2. المرجع المنهجي الذي حُوكم عليه التقرير

- **impeccable `audit.md`:** خمسة أبعاد يُقيَّم كل منها 0–4 (Accessibility / Performance / Theming / Responsive / Implementation Integrity) → `/20`، مع «Implementation Integrity Verdict» في البداية، ومعايير P0/P3، وتشغيل `impeccable detect` إلزامياً، وتحذير صريح من «global `0.01ms` kill that destroys useful feedback».
- **impeccable `craft-floor.md`:** قواعد التباين، المسافة، الخط، الحركة المؤلَّفة الواحدة، الحالات، و«Browser surfaces» (تلوين التحديد/المؤشر/shimmer/الشرطة السفلية/الأرقام الجدولية) — وهي نقاط لم يفحصها التقرير.
- **impeccable `mode-*.md` / `operate.md`:** Operate = دقة و اقتصاد، لا وجود لسرديات تحميل متعدد المشاهد؛ Read = measure وهدوء؛ Persuade/Experience = طموح كامل.
- **impeccable `harden.md`:** RTL/i18n، أخطاء الشبكة، حالات فارغة/تحميل/خطأ، ولمس الكائنات، `Intl`، ZWNJ...
- **frontend-design:** منع الـ AI-slop (المسطحة، الـ eyebrows، الأرقام 01/02، الـ gradient text، الـ ALL-CAPS، الـ middle dots، الـ em dash، الحركة المتناثرة)، و«انفق جرأتك في مكان واحد».
- **WCAG 2.2 (W3C REC 2024-12-12):** القائمة الجديدة كاملة ومستوياتها.

---

## 3. جدول التحقق من الـ 36 finding

مفتاح الحكم: **مؤكد** = الادعاء + الدليل + الشدة مقبولة (تفاوت تقريب ≤0.02 مسموح)؛ **يحتاج تصحيحاً** = خطأ مادي في رقم/مسار/مرجع/شدة؛ **مرفوض** = الادعاء الأساسي خاطئ.

### 3.1 الـ P0 (3 findings)

| المعرّف | الحكم | التدقيق في `path:line` والدليل من الكود | الملاحظة المطلوبة |
|---|---|---|---|
| **P0-01** فشل تباين كل زر أساسي مرتين | **مؤكد** | `base.css:43` `.btn--primary { background: var(--color-primary); color: var(--color-bg-chrome); }` ✓؛ `tokens.css:58` `#2F7BF6` ✓؛ `:113` `--color-on-primary:#FFFFFF` ✓؛ `:167` dark overrides ✓؛ `config.css:13` `.cfg-btn--primary` يستخدم `--color-on-primary` ✓؛ `Cards.tsx:24/45/55` و`ConversationsView.tsx:81` كلها `.btn.btn--primary` ✓. أعدت الحساب: `#DCEBFF` على `#2F7BF6` = **3.29**، الأبيض على `#2F7BF6` = **3.97**، `#0B1526` على `#5B96FF` = **6.31** — كلها مطابقة. | الملخص (§1 Top 5) يقول «One token change» بينما التوصية أربع خطوات (تقسيم token + 3 selectors + gate). يجب تصعيد التناقض. الشدة: مقبولة حسب مفتاح التقرير، لكنها **P1** بمعيار impeccable الصارم (P0 = يمنع إتمام المهمة؛ AA violation = P1). |
| **P0-02** حلقة التركيز غير مرئية على الأسطح الزرقاء | **يحتاج تصحيحاً** | الكود مؤكد بالكامل: `base.css:19` ✓؛ `tokens.css:94` و`:149` ✓؛ `chat.css:169-171` ✓؛ `details.css:54` ✓؛ `cards.css:35` ✓؛ `chat.css:274` ✓؛ `modals.css:83` ✓؛ `cards.css:4`, `modals.css:5`, `shell.css:16` ✓. نسبة 1:1 صحيحة. | **خطأ مرجعي:** التقرير ينسبه إلى «WCAG 2.2 SC 2.4.11 (Focus Appearance, AA)». الصحيح: **2.4.11 = Focus Not Obscured (Minimum) — AA**؛ **Focus Appearance = 2.4.13 — AAA**. المعيار AA الذي ينطبق هنا فعلاً هو **1.4.11 Non-text Contrast** (وهو مذكور في الجدول ✓). يجب إعادة صياغة الادعاء: «فشل 1.4.11 (AA) + 2.4.13 (AAA)»، لا «2.4.11 AA». |
| **P0-03** الحوار لا يحبس التركيز | **مؤكد** | `Modal.tsx:4` التعليق حرفي ✓؛ `:7-16` مستمع `Escape` فقط + `setTimeout` ✓؛ `AppSettings.tsx:53` `role="dialog" aria-modal="true"` ✓؛ `ComputerViewer.tsx:22-25` Escape فقط ✓؛ `AttachmentPreview.tsx:44-49` حلقة Tab حقيقية ✓ و`:38-40` استعادة التركيز ✓؛ `audit-product.mjs` يغلق بـ Escape فقط ✓. | الأدق: 6 الأسطح المذكورة (Modal/AppSettings/BotSettings/CreateBot/Search/ConnectApps + ComputerViewer = 7) — العدد «six surfaces» في §1 أقل من الواقع. لا يغيّر الحكم. |

### 3.2 الـ P1 (12 findings)

| المعرّف | الحكم | التدقيق في `path:line` والدليل من الكود | الملاحظة المطلوبة |
|---|---|---|---|
| **P1-01** انعدام فصل الأسطح في الوضع الداكن (1.06:1) | **مؤكد** | `tokens.css:130` `#0D1524` ✓؛ `:132` `#16203294` ✓؛ `:157` hairline `#EDF3FF14` ✓؛ `:162` `#1A2740` ✓؛ التعليق `:128 «Flat: no shadows»` ✓. أعدت الحساب: المركّب `#121B2C` مقابل `#0D1524` = **1.06** ✓. | ملاحظة منهجية: impeccable `craft-floor` يرى أن الظل يحتاج offset+blur وأن «القشة» (hairline) لا تصنع عمقاً — التقرير عالج هذا بصياغة «value ladder» مقترحة، وهي متسقة. |
| **P1-02** تدرّج النصوص الباهتة لا يصل AA | **يحتاج تصحيحاً** | الصحيح: tertiary `#16233A8F` على الأبيض = **3.78** (التقرير 3.77 ✓ ضمن التقريب)، quaternary 40% = **2.42** ✓، على `#EAF3FF` = **3.66–3.78** حسب السطح. كل مواضع الاستشهاد (`base.css:65`, `chat.css:168`, `modals.css:50`, `cards.css:13/21/33`, `chat.css:44/106/375`, `details.css:26/44/45`, `config.css:31/43/66/…`, `content.css:76`, `chat.css:119`) موجودة وصحيحة. | **أخطاء حسابية:** (1) «dark tertiary 54% on `#1A2740` = 4.47 borderline fail» — الصحيح **4.97 = PASS**. (2) «dark secondary 66% = 6.18» — الصحيح **6.64** (6.18 هو قيمة اللون المقترح `#A1A7B4`، فالمؤلف خلط المقترح بالحالي). (3) المقترح `#6A7281` = **4.84** على الأبيض ✓ لكن **4.33 على الشريط الجانبي** و**4.01 على الكانفس** — أي أنه **يفشل AA على السطحين اللذين يكثر عليهما الاستخدام**، خلافاً لادعاء «4.61 / 4.47». التصحيح: استخدم `#606A7A` = 5.47 / 4.89 / 4.52 (يجتاز الثلاثة). |
| **P1-03** قصّ التخطيط بين 601–773 px | **يحتاج تصحيحاً** | `shell.css:7` 350px ✓؛ `chat.css:3` min-width 424 ✓؛ `details.css:3` 320 ✓؛ `shell.css:2` overflow hidden ✓؛ `chat.css:35` 1080 ✓؛ `:52` 640 ✓؛ `audit-product.mjs:179-186` يقيس `documentElement.scrollWidth` ✓. بل أسوأ: `store.ts:66` `detailsOpen` الافتراضي **true**، و`:67` `sidebarCollapsed` الافتراضي false → عند 768 px المطلوب 1094 px فعلياً. | **الشدة:** under-classified. عند 768 px (حجم مدعوم صراحةً في GATES G7) تُمنع إتمام المحادثة → **P0** بمعيار impeccable («Prevents task completion»). أخطاء مسطرية: `(max-width:600px)` في `mobileLayout.ts:6` و`:10` لا `:9`؛ بوابة الحجم عند `audit-product.mjs:179-186` لا `:181-186`، وفاحص اللمس عند `:172-177` لا `:170-175`. |
| **P1-04** letter-spacing لاتيني على عربي | **مؤكد** | `shell.css:29` 0.12 ✓؛ `:46` 0.14 ✓؛ `:47` 0.195 ✓؛ `:65` -0.35 ✓؛ `:67` 0.14 ✓؛ `base.css:15` reset ✓؛ `config.css:262` zeroing ✓. | الشدة مقبولة (P1: عيب جودة في النص الأساسي). ملحوظة: `REDESIGN_PLAN.md` المشار إليه موجود ومُلتزم فعلاً (انظر §4.5). |
| **P1-05** أربعة أنظمة أزرار / 12 ارتفاعاً | **مؤكد** | `base.css:35-54` ✓ (36px/9999 باستثناء `--sm` 32)؛ `config.css:7-11` 30px ✓؛ `:36` 26px ✓؛ `base.css:23-33` 36/24 ✓؛ `chat.css:158-161` 28 ✓؛ `:328-331` 26 ✓؛ `:273` 34 ✓؛ `modals.css:81` 28 ✓. | التوصية (4 أحجام/3 متغيرات) قابلة للتنفيذ ومتسقة مع `polish.md`. لكن تصنيفها P1 يتعارض مع مفتاح التقرير نفسه الذي يجعل «systemic drift or inconsistency» = P2. |
| **P1-06** بطاقات تختلف في عرضها | **مؤكد** | `cards.css:2-5` 414 + `overflow:clip` ✓؛ `:18` 560 + inset ring ✓؛ `:39/46` إيقاع draft ✓؛ `Cards.tsx:24/30/45/55` ✓؛ `:32-34` resolved greying ✓. | لا أخطاء. |
| **P1-07** المحادثة الفارغة لا تُعلّم | **مؤكد** | `Transcript.tsx:140-142` ✓؛ `chat.css:141-143` ✓؛ `:35` flex-end ✓؛ `Composer.tsx:183` placeholder `راسل ${name}` ✓. | التوصية تلتزم بـ `onboard.md` (empty state = ما هو + لماذا + الفعل التالي) ويتبع قاعدة «لا رسوم توضيحية» — متسقة مع frontend-design. |
| **P1-08** التبويبات تبويبات بالاسم فقط | **مؤكد** | `DetailsPanel.tsx:84-88` role=tablist/3 tabs بلا `aria-controls` ✓؛ `:89-96` `<div>` بلا tabpanel ✓؛ `details.css:21-23` row-reverse + translateY(-1px) ✓؛ `config/ui.tsx:10-12` radiogroup صحيح ✓. | لا أخطاء. ملاحظة: `DetailsPanel.tsx:85-87` يضيف `aria-selected` — التقرير لم يذكره، وهو أدق من «no ARIA at all»، لكنه لا ينقضFinding (غاب aria-controls/panel/roving tabindex). |
| **P1-09** emoji كأيقونات زخرفية في التفاعلات | **مؤكد** | `Transcript.tsx:82` `<span className="reaction-chip is-agent" aria-label={`${emoji} · تفاعل الوكيل`}>` ✓؛ `chat.css:313-317` 24px + cursor:default ✓. | لا أخطاء. يتوافق مع `craft-floor` «Unicode glyphs or emoji standing in for an icon system». |
| **P1-10** `↗` كأيقونة | **مؤكد** | `Transcript.tsx:80` `<span className="bubble__attachment-open" aria-hidden>↗</span>` ✓؛ `Icon.tsx:10` `'external_link'` موجود ✓؛ `content.css:31` font-size 15 ✓؛ `AttachmentPreview.tsx:83` استخدام صحيح ✓. | لا أخطاء. |
| **P1-11** أهداف اللمس أصغر من قاعدة المشروع 44px | **مؤكد** | `chat.css:158-161` 28 ✓؛ `:169-172` 28 ✓؛ `:328-331` 26 ✓؛ `:313-317` 24 ✓؛ `config.css:7-11` 30 ✓؛ `details.css:48-52` 32×20 ✓؛ `audit-product.mjs:172-177` يفحص selectorين فقط ✓؛ `chat.css:225` يرفع header فقط ✓؛ `:319-325` hover-only ✓. | ملاحظة دقيقة: قاعدة impeccable `audit.md` تقول إن WCAG 2.5.8 AA يكفي **24×24** مع استثناءات المسافة، و44×44 المعيار المثالي — التقرير فرّق بينهما بشكل صحيح (`:toggle` هو الوحيد الأقل من 24 bar). |
| **P1-12** 85 hairline / 109 ألوان مكتوبة يدوياً / stylesheet فارغ | **يحتاج تصحيحاً** | `interactions.css` فعلاً **1 byte** ✓؛ 109 hex خارج tokens صحيح 🟢 (أعدت العد: 4+4+14+21+12+7+4+12+31 = **109**)؛ `content.css:2-11`, `chat.css:56-57/335-336`, `cards.css:49`, `config.css:221/228/274-287`, `voice.css:6/36/48-52`, `modals.css:74`, `base.css:66/87` كلها صحيحة ✓؛ shadows في `chat.css:286`, `viewer.css:12`, `details.css:53` ✓ (ثلاث وصفات لا أربع كما يقول النص). | **خطأ عدّي/وصفي:** الرقم 85 هو عدد **الأسطر** الحاوية على `0.5px` (`grep -c`)، لا عدد التكرارات (الفعلي **87**)، وهي موزّعة على **10 ملفات** لا 13؛ والقائمة تذكر `voice.css` (صفر توابع) وتحذف `viewer.css` و`tokens.css`. كما أن كثيراً منها `box-shadow inset` لا «border». |

### 3.3 الـ P2 (14 findings)

| المعرّف | الحكم | التدقيق في `path:line` والدليل من الكود | الملاحظة المطلوبة |
|---|---|---|---|
| **P2-01** لا مقياس مسافات / padding بنصف بكسل | **يحتاج تصحيحاً** | `chat.css:18` `7.5px 13.5px…` ✓؛ `modals.css:13` 10px ✓؛ `config.css:259` 6px ✓؛ `details.css:70` `right:-14px` ✓؛ غياب `--space-*` صحيح ✓. | **خطأ:** `content.css:2` هو `padding: 0 1px` — أي **1px ليس نصف بكسل**، والوصف «declaration uses half pixels» خاطئ. باقيFinding (غياب المقياس) قائم. |
| **P2-02** مقياس الخط يتسرّب من الطرفين | **يحتاج تصحيحاً** | `tokens.css:71-75` خمس خطوات ✓؛ `chat.css:196` 10px ✓؛ `:185/206/318` 11px ✓؛ `:230` 16px ✓؛ `viewer.css:17` 19px ✓؛ `chat.css:260` 20px ✓؛ `config.css:213/250`, `modals.css:49-50/130` 22px ✓؛ غياب display token ✓. | عدد `font-size` الفعلي **193** لا 190 (فرق بسيط لكنه رقم منشور). |
| **P2-03** `text-align:left` داخل RTL | **مؤكد** | `cards.css:23` ✓؛ `details.css:30` ✓؛ `config.css:122/138/151/177/216` ✓؛ `modals.css:115` ✓؛ الاستثناءات المقصودة `shell.css:2`, `chat.css:38`, `content.css:24` ✓. | متوافق مع تنبيه impeccable audit.md RTL (إشارة للتحقق لا عيباً تلقائياً). |
| **P2-04** ارتفاعات ثابتة ستُقصّ مع 1.4.12 | **مؤكد** | `shell.css:36/48`, `chat.css:249`, `config.css:7/33`, `details.css:33/35/37` كلها `height` لا `min-height` ✓؛ `:71` في details يصحّح جزئياً بـ `min-height` — التقرير لم يذكر هذا الاستثناء لكنه لا يبطلFinding. | لا أخطاء. |
| **P2-05** ثلاثة أنظمة أيقونات + emoji | **يحتاج تصحيحاً** | `glyphs.tsx` 13 مساراً ✓؛ `glyphs.tsx:22-29` حالة الترس الخاصة ✓؛ استخدامات `ReferenceIcon` في `Transcript.tsx:80`, `MessageReferences.tsx`, `AttachmentPreview.tsx:79/93/96` ✓. | **خطأ عدّي:** `Icon.tsx` يحتوي **≈40 اسماً** لا 25 (عدّ union في الأسطر 3–11). Conclusion صحيحة. |
| **P2-06** سلاسل middleware بالنقطة الوسطى `·` | **يحتاج تصحيحاً** | `Transcript.tsx:80/82/92`, `DetailsPanel.tsx:30`, `ConversationsView.tsx:76`, `AttachmentPreview.tsx:73`, `Cards.tsx:12` (لا `·` هناك بل نص generic) ✓ جزئياً. | **تحت العد:**existing مواضع إضافية لم تُذكر: `TasksView.tsx:43` (مرتين)، `ComputerLivePreview.tsx:35`، `DetailsPanel.tsx:67`، `Composer.tsx:197` (في title) — أي ≥10 لا 6. لا يغيّر التوصية. |
| **P2-07** ثلاثة أغلفة إعدادات لمهمة واحدة | **يحتاج تصحيحاً** | `config.css:208-237/240-250/49-62`, `chat.css:254-271`, `AppSettings.tsx:12-16`, `DetailsPanel.tsx:83` ✓؛ التعليق الحرفي في `config.css:208` ✓. | **مسار خاطئ:** `AccountsView.tsx:21-25` غير موجود — الصحيح `components/AccountView.tsx`. |
| **P2-08** نمط toast بلا toast، ولا قناة ملاحظات عامة | **مؤكد** | `base.css:118-122` ✓؛ `grep -rn toast *.tsx` → صفر ✓؛ `Cards.tsx:52-53` icon swap 1200ms ✓؛ `DetailsPanel.tsx:70` `catch(() => {})` ✓. | يتوافق مع persona «Riley» في impeccable: الفشل الصامت علامة حمراء. التوصية بـ `useAnnounce()` عملية. |
| **P2-09** شاشة المحادثة بلا heading/landmarks | **يحتاج تصحيحاً** | `ChatView.tsx:36-51` بلا h1/h2 ✓؛ `index.html:7` `<title>ANU</title>` ✓؛ `Transcript.tsx:127-138` بلا headings ✓. | **خطأ صريح:** «The only `<h1>` in the app is the settings simple header (`config.css:213`)» خاطئ — يوجد ثلاثة: `AppSettings.tsx:56`، `AppSettings.tsx:67`، و`SignIn.tsx:24` (`<h1 className="signin__title">ANU</h1>`). الخلاصة (لا h1 داخل المحادثة) صحيحة. |
| **P2-10** النص المتدفق لا يُعلَن | **مؤكد** | `ActivityLine.tsx:20` role=status ✓؛ `Transcript.tsx:70-77` بلا aria-live ✓؛ `chat.css:66-69` مؤشر CSS pseudo ✓ (تأكدت من وجود شريط التمرير/المؤشر). | لا أخطاء. |
| **P2-11** `aria-current` يعني «البوت المختار» | **مؤكد** | `Sidebar.tsx:27` `aria-current={selected || undefined}` ✓؛ `:102-106` البلاط المثبّت بلا ARIA ✓؛ `:109-111` الشريط المصغّر بلا ARIA ✓. | لا أخطاء. |
| **P2-12** مفاتيح A/B/C توحي باختصارات غير موجودة | **مؤكد** | `Cards.tsx:29` الحروف ✓؛ `:32` `{letters[i] ?? i+1}` ✓؛ `cards.css:25-29` ✓؛ لا `onKeyDown` في الملف ✓. | لا أخطاء. |
| **P2-13** بطاقة الموافقة بثلاث إجابات اثنتان متشابهتان | **مؤكد** | `Cards.tsx:18` `APPROVAL_OUTCOME` ✓؛ `:24` الترتيب deny→always→allow ✓؛ النصوص حرفية ✓. | التحليل RTL (الموضع الأقوى يميناً في RTL) دقيق. |
| **P2-14** `9999px` هو نصف القطر الافتراضي | **يحتاج تصحيحاً** | `tokens.css:84` ✓؛ `config.css:9`, `details.css:18`, `chat.css:135` ✓. | العدد الفعلي لاستخدامات `var(--radius-full)` = **33** لا 34. الاستنتاج قائم. |

### 3.4 الـ P3 (7 findings)

| المعرّف | الحكم | التدقيق في `path:line` والدليل من الكود | الملاحظة المطلوبة |
|---|---|---|---|
| **P3-01** قواعد وملفات ميتة | **مؤكد** | `chat.css:25-30` `.share-btn` بلا مستهلك ✓؛ `config.css:4` `.cfg-spinner` ✓؛ `interactions.css` 1 byte ✓؛ `config.css:220` و`:232` مكرّر ✓؛ `.toast` ✓. | ملاحظة: `interactions.css` مُستورد فعلاً وفق جدول §0.1، لكن التقرير في P3-01 يقول «imported nowhere visible» — تناقض داخلي بسيط؛ الحقيقة: الملف مستورد من مكان ما violating.imports لكنه فارغ، والحكم (احذفه) صحيح. |
| **P3-02** declarations مكرّرة تُ overrides بصمت | **يحتاج تصحيحاً** | `config.css:329` `.toggle.is-on .toggle__knob { background:… }` ✓؛ `Cards.tsx:55` inline padding ✓؛ `tokens.css` light `#FFFFFF` / dark `#16203294` ✓. | **خطأ مسطري/وصفي:** `details.css:55` يحتوي على `transform: translateX(12px)` **فقط**، ولا `background` — إذن لا يوجد «تصريح خلفية مكرَّر» في ذلك السطر؛ الذي يحدث أن `config.css:329` **يضيف** special-case. صياغة «declared at details.css:55 … and again at config.css:329» مضللة. |
| **P3-03** حركة دخول الرسائل تُعاد عند كل mount | **مؤكد** | `chat.css:292` `.bubble { animation: message-in … }` غير مشروط ✓؛ `Transcript.tsx:69` يضيف `is-new` ✓؛ `chat.css` لا يحتوي أي `.is-new` (تحققت بـ grep) ✓؛ `ChatView.tsx:32` `sentSeq` يُصفَّر بعد 220ms ✓. | ممتاز — Finding دقيق وقابل للتنفيذ فوراً. |
| **P3-04** محاذاة الأرقام غير متسقة | **مؤكد** | `chat.css:318` tabular-num ✓؛ `voice.css:12` ✓؛ `chat.css:44` `clock()` بدونها ✓؛ `config.css:166` ✓. | لا أخطاء. متوافق مع `craft-floor` «numerals in tabular data». |
| **P3-05** حالات النجاح بلا دلالة لونية | **يحتاج تصحيحاً** | `cards.css:13` `.card__outcome` يستخدم `color: var(--color-text-tertiary)` فقط ✓؛ `Cards.tsx:24/45/55` كلها نفس المعالجة ✓. | **خطأ مسطري:** «at `opacity: 0.7` … (`cards.css:13`)» — الـ opacity ليس في CSS إطلاقاً، بل هو prop على مكوّن SVG: `<Icon … opacity={0.7} />` في `Cards.tsx:24/45/55`. جوهرFinding (كل الحالات بنفس اللون) صحيح. |
| **P3-06** Escape يغلق البحث لكن النقر خارجاً لا | **مؤكد** | `Sidebar.tsx:95` `onKeyDown` Escape ✓؛ `:64-67` closeSearch ✓. | لا أخطاء. |
| **P3-07** `aria-invalid` له منتج واحد فقط | **مؤكد** | `config.css:34` ✓؛ `BotSettingsModal.tsx:63` ✓؛ `SignIn.tsx:15` يضع رسالة خطأ بلا `aria-invalid` ✓. | لا أخطاء. |

---

## 4. أخطاء صريحة مع التصحيح

### 4.1 خطأ WCAG 2.2 — الأخطر (يؤثر على P0-02 وجدول §7)

| ما جاء في التقرير | الصحيح (W3C REC 2024-12-12) |
|---|---|
| «WCAG 2.2 SC **2.4.11 (Focus Appearance, AA)**» (P0-02, line 213، و line 76 في الملخص) | **2.4.11 = Focus Not Obscured (Minimum) — Level AA**. أما **Focus Appearance فهي 2.4.13 — Level AAA**، ومتطلبها 3:1 هو بين البكسلات في حالتي التركيز وعدمه. |
| جدول §7: `2.4.11 Focus appearance (2.2) ❌` و`2.4.13 Focus not obscured (2.2) ⚠️` | معكوس رأساً على عقب: `2.4.11 Focus Not Obscured (Minimum) AA` (والحالة ⚠️ صحيحة)، `2.4.13 Focus Appearance AAA` (الحالة ❌ صحيحة لكنها AAA لا AA). |
| — | المعيار **AA** ذو الصلة بحلقة التركيز هو **1.4.11 Non-text Contrast**، وهو مذكور في الجدول لكنه غير مُستشهد به في P0-02. |

**الأثر:** مفتاح الشدة في §5 يقول «P0 … or fails WCAG 2.2 AA on essential content»، فنسبة AAA إلى AA تجعل التبرير غير متماسك internalياً. التصحيح: «يفشل 1.4.11 (AA) — ويُخالف 2.4.13 (AAA)».

**ناقص من الجدول:** **3.2.6 Consistent Help (Level A)** — أحد معايير WCAG 2.2 الجديدة، غائب تماماً من جدول §7 رغم أن التطبيق لا يوفّر أي مساعدة ثابتة (لا `help` ولا `مساعدة` في `SignIn`/`AppSettings`). كما غاب **3.3.9 Accessible Authentication (Enhanced, AAA)** — وهو AAAfait acceptable omission لمن يستهدف AA، لكن غياب 3.2.6 (Level A) حقيقي.

### 4.2 أخطاء حسابية في التباين (أعدت الحساب بمعادلة WCAG 2.x على البايتات المركّبة)

|_location_| القيمة المنشورة | القيمة الصحيحة | الحكم |
|---|---|---|---|
| §0.3 جدول: dark tertiary 54% on `#1A2740` | 4.47 — «borderline fail» | **4.97 — PASS (≥4.5)** | خطأ؛ الوضع الداكن ليس هنا نقطة فشل. |
| §0.3 جدول: dark secondary 66% on `#1A2740` | 6.18 | **6.64** | خطأ؛ 6.18 هي قيمة اللون المقترح `#A1A7B4`. |
| §0.3 مقترح `--color-text-tertiary α.64 = #6A7281` | «4.84 on white / 4.61 on sidebar» | 4.84 ✓ / **4.33 على `#EAF3FF`** | خطأ؛ يفشل AA على الشريط الجانبي. |
| P2-01/§0.3 نفس المقترح على الكانفس | «4.47 on canvas» (في نص P1-02) | **4.01 على `#DCEBFF`** | خطأ؛ يفشل AA بوضوح على الكانفس. |
| بديل مقترح من التحقق الحالي | — | **`#606A7A` → 5.47 / 4.89 / 4.52** | يجتاز الأسطح الثلاثة مع حفظ التدرّج. |

كل القيم الأخرى (15.72، 5.46/5.47، 3.77/3.78، 2.42، 3.97، 3.29، 3.22، 2.90، 2.36، 4.60، 1.06، 3.28، 6.31، 5.97، 5.51، 7.08) صحيحة ضمن ±0.02.

### 4.3 أخطاء `path:line` (9 مواضع)

| المسار في التقرير | الصحيح |
|---|---|
| `AccountsView.tsx:21-25` (P2-07) | `apps/web/src/components/AccountView.tsx` |
| `mobileLayout.ts:9` (P1-03، §8.1) | `(max-width:600px)` في `mobileLayout.ts:6` و`:10`؛ السطر 9 هو تصريح الدالة |
| `audit-product.mjs:181-186` / `:183-186` (P1-03) | حلقة الحجوم `:179-186` |
| `audit-product.mjs:170-175` (P1-11) | `:172-177` |
| `details.css:55` كـ «تصريح background مكرَّر» (P3-02) | `details.css:55` يحوي `transform` فقط؛ الخلفية في `config.css:329` |
| `cards.css:13` كمصدر لـ `opacity:0.7` (P3-05) | `Cards.tsx:24/45/55` — prop على `<Icon>` لا CSS |
| `content.css:2` كـ «نصف بكسل» (P2-01) | `padding: 0 1px` — بكسل كامل |
| `config.css:213` كـ «الـ h1 الوحيد» (P2-09) | يُضاف `AppSettings.tsx:56`, `:67` و`SignIn.tsx:24` |
| `voice.css` ضمن قائمة ملفات الـ 0.5px (P1-12) | صفر توابع؛ الملفات العشرة 실제 هي base/cards/chat/config/content/details/modals/shell/tokens/viewer |

### 4.4 أخطاء عددية/وصفية أخرى

- `radius-full`: **33** استخداماً لا 34 (P2-14).
- `font-size`: **193** تصريحاً لا 190 (P2-02).
- `0.5px`: **87 توابعاً في 10 ملفات** (الـ 85 هو عدد الأسطر) — وليس «85 border في 13 ملفاً» (P1-12).
- `Icon.tsx`: **≈40** اسماً لا 25 (P2-05).
- middle-dot: **≥10 مواضع** لا 6 (P2-06).
- «six surfaces» في الملخص (P0-03) — العدد 7 إذا حُسبت كل الأغلفة.
- «أربع وصفات shadow» (P1-12) — ثلاث مذكورة فعلياً.

### 4.5 خطأ في حالة المستودع (§12 ambiguity #5)

يقول التقرير: «`REDESIGN_PLAN.md` is uncommitted user work (`HANDOFF.md` §8 lists PLAN.md etc. as untracked)». **هذا غير صحيح عند الكوميت المُدقَّق:** `git ls-files` يُظهر أن `REDESIGN_PLAN.md` و`PLAN.md` و`GATES.md` و`HANDOFF.md` و`AGENTS.md` كلها **مُلتزمة** (مثلاً `REDESIGN_PLAN.md` في `6629883 docs: lock the five design decisions with rationale`). `HANDOFF.md` §8 قائمة قديمة (stale). الملفات غير المتتبعة الوحيدة هي `docs/*.md` الأربعة التي أنتجها التقرير نفسه. **لا يغير هذا أي finding، لكنه يبطل ذريعة «لا أعدّل لأنه عمل مستخدم غير مُلتزم».**

---

## 5. ما الذي فات التقرير (نقاط مقترح إضافتها)

### 5.1 منهجية impeccable — فجوات جوهرية

1. **لوحة التقييم ليست لوحة impeccable.** يستخدم التقرير 8 أبعاد مخصصة بمجموع 160 («Visual craft 15, Layout 11, Design system 10, Component 13, Accessibility 8, Responsiveness 10, Copy 14, Anti-slop 16»). منهجية `audit.md` تفرض **5 أبعاد /20**: Accessibility, Performance, Theming, Responsive, **Implementation Integrity**. النتيجة:
   - **بُعد الأداء غائب تماماً** — لا قياس LCP/INP/CLS، لا فحص lazy-loading (`chat.css` يستخدم `loading="lazy"` للصور ✓ لكن لم يُقيَّم)، لا تحليل will-change/bundle.
   - **بُعد Implementation Integrity غائب** — وهو موسوم «CRITICAL» في المرجع، ومعه «Implementation Integrity Verdict» الإلزامي الذي يبدأ به التقرير.
   - التوصية: أضف جدول /20 بالأبعاد الخمسة مع Leaving rating bands (18–20 Excellent …)، ثم احتفظ بلوحة الـ 160 كـ «extended scorecard» مكمّلة لا بديلة.
2. **لم يُشغَّل المُكشاف الحتمي (`impeccable detect`).** `audit.md` يقول «Run the bundled detector and verify each finding in context»، و`craft-floor.md` يقول «the design hook already enforces mechanical checks». التقرير يعترف بذلك (§0.2) لكنه لا يُصنّفه كـ finding. أضف: «لم يُجرَ فحص_detector؛ النتائج الميكانيكية (hard-coded values، slop rules) مستنتجة من grep وليس من المحرك؛ أعد التشغيل قبل الاعتماد».
3. **خطأ منهجي في `prefers-reduced-motion` — الأهم.** التقرير يعدّ القتل الشامل نقطة قوة (§4 #3: «Reduced motion is honoured system-wide … a global kill switch (`base.css:127-129`)»). لكن معيار impeccable `audit.md` ينص صراحة: **«flag a global `0.01ms` kill that destroys useful feedback»**، و`base.css:128` هو بالضبط `animation-duration: 0.01ms !important; … transition-duration: 0.01ms !important;`. الصحيح: **`* { animation-duration:.01ms !important }` يُسجَّل كFinding (P2) لأنه يُلغي feedback الحركة الذي يحمل معنى (مثل `composer-send`، `message-sent`)، ويُستبدل بمسار بديل انتقائي يحافظ على opacity/color/state** — تماماً كما تفعل القواعد النوعية في `avatar.css:69-77` و`chat.css:400-403` (التي أشاد التقرير بها وحدها). هذه مخالفة مباشرة لـ craft-floor/audit وليست مجرد خلاف ذوق.
4. **لاوجد «Browser surfaces» من craft-floor.** لم يفحص التقرير: `::selection`، `caret-color`، تلوين شريط التمرير (يوجد `shell.css:17` يخفيه كلياً بـ `display:none`، وهو قرار تصميمي deserves ذكر)، `text-underline-offset`، و`scroll-padding`. تحققت: **لا `::selection` ولا `caret-color` ولا `scrollbar-color` في أي ملف CSS**. أضفFinding P3: «Browser chrome غير مُصمَّم».
5. **لا `color-scheme` CSS** رغم وجود 3 ثيمات (`configStore.ts:38` يقرأ `prefers-color-scheme`) — شريط التمرير ونموذج الإدخال الناتج عن UA يظلان بلون النظام الافتراضي خالف الثيم. P3 مقترح.
6. **لا فحص i18n/harden كامل.** `harden.md` يطلب `Intl` للأرقام/التواريخ (موجود جزئياً في `config/ui.tsx:20-34`) و`autocomplete` على حقول الدخول — **لا `autocomplete` في `SignIn.tsx` إطلاقاً**. أضف P2: «email input lacks `autocomplete="email"` and `inputMode="email"`».

### 5.2 تغطية الشاشات/المكوّنات

- **S12 `SearchModal` (command palette) وS11 البحث المضمّن**: التقرير أشار إلى الازدواج (P2-07/S12 footnote) لكنه لم يدقّق في `SearchModal.tsx:36` (`role="option"` على `<button>` خارج `role="listbox"` صحيح؟) — يستحق finding مستقل تحت 4.1.2.
- **`ComputerLivePreview.tsx`** (مكوّن مستقل عند `ComputerLivePreview.tsx:35`) غير مذكور في جرد الشاشات (§2.2) رغم وجوده، ولا في جدول §6.
- **`Menu.tsx`, `MobileBackButton.tsx`, `Markdown.tsx`, `ToolkitLogo.tsx`, `ReferenceIcon.tsx`, `BotAvatar.tsx`** — خمسة مكوّنات مُدرجة في جدول §0.1 كـ «full» لكنها **غير مُقيَّمة** في جدول §6 «Cards & components inventory and verdicts». الفجوة واضحة بين_adres «coverage full» و«verdict missing».
- **WAI-ARIA for `aria-current` vs listbox** (P2-11) — جيد، لكن لم يُفحص `role="listbox"` على `/goal @` mentions مقابل `aria-expanded` على textarea (مذكور كنقطة قوة ✓).
- **التباين في الحالات التفاعلية**: التقرير قاس الحالات الساكنة فقط، ولم يحسب `hover`/`active`/`disabled` contrast بشكل منهجي رغم أن `base.css:44/45` تتغير فيها الخلفية.

### 5.3 التغطية العربية / anti-slop

- القسم العربي (§9) قوي فعلاً ويجب الإبقاء عليه؛ لكنه لم يفحص **حفظ ZWNJ / الأرقام الهندية / التقويم** — غير مطبّق هنا لأن التطبيق عربي فقط، وبذلك لا يُعدّ فجوة.
- §10 يستخدم قائمة frontend-design بشكل صحيح، لكنه **يفتقد تمييز frontend-design الصريح بين «الافتراضي المقبول لأن الـ brief فرضه» و«الافتراضي المتسرّب»**: مثل capsules (P2-14) هي tell لكن التقرير يبرّرها جزئياً بـ Cue language — لكنه لا يقدّم «قاعدة قرار» واضحة (مثلاً: capsule = وحدة محتوى واحدة، rectangle = منطقة) سوى في التوصية ✓ موجودة أصلاً.
- **حركة Operate (§3 نهاية) صحيحة** ومتسقة مع `animate.md`، لكنها تتجاهل أن `base.css:96` و`chat.css:212/322/362` و`modals.css:7` تستخدم `cubic-bezier(0.34,1.56,0.64,1)` overshoot على قوائم وردود — التقرير ذكرها في §3 ✓ لكنه **لم يُدرجها في جدول الـ findings**، بل في «Consequence» فقط. ينبغي أن تكون P2 مستقلة: «Experience motion borrowed by Operate surfaces».
- **Volume/Emphasis tell** (§10 الفقرة الأخيرة) ممتاز ويستحق أن يصيرFinding P2 له أولوية: «كل الأسطح بنفس مستوى الصوت — لا يوجد لحظة Persuade واحدة» — التقرير عالجه كملاحظة ختامية فقط.

---

## 6. تعديلات درجات الشدة

| Finding | الشدة في التقرير | الشدة المقترحة | السبب (بمعيار impeccable) |
|---|---|---|---|
| **P1-03** قصّ 601–773 | P1 | **P0** | يمنع إتمام المهمة فعلياً عند 768 px (حجم مدعوم) والافتراضي `detailsOpen=true` يرفع المتطلب إلى 1094 px. P0 = «Prevents task completion». |
| **P2-08** غياب قناة ملاحظات + `catch(()=>{})` | P2 | **P1** | الفشل الصامت في «إيقاظ الحاسوب» = «feature appears to work but silently fails» (persona Riley) + خداع حالة النظام (heuristic 1). |
| **P0-01** تباين الزر الأساسي | P0 | **P1** (أو احتفظ بـ P0 مع تبرير صريح) | impeccable يعرّف P1 كـ «WCAG AA violation». التقرير وسّع P0 ليشمل «AA failure on essential content» — تعريف خاص به. إن أُبقي P0 يجب حذفExcuse «one token change». |
| **P0-02** حلقة التركيز | P0 | **P1** (+ ملاحظة AAA) | الفشل الحقيقي 1.4.11 AA = P1؛ 2.4.13 AAA لا يبرّر P0 وحده. يبقى P0 مقبولاً لمستخدمي لوحة المفاتيح فقط. |
| **P1-04** letter-spacing على العربية | P1 | **P2** | عيب حرفي/craft بلا معيار WCAG ولا حاجز مهمة؛ «Annoyance» = P2. |
| **P1-05** أربعة أنظمة أزرار | P1 | **P2** | التقرير نفسه يعرّف P2 = «systemic drift or inconsistency». |
| **P1-06** عرض البطاقات | P1 | **P2** | نفس التناقض الداخلي (inconsistency). |
| **P1-12** hairlines/ألوان مكتوبة يدوياً | P1 | **P2** | «systemic drift» حسب مفتاح التقرير؛ impeccable P2 = «systemic drift». |
| **P2-14** capsule-everywhere | P2 | **P2** ✓ | لا تغيير — مثال جيد على ضبط النفس. |
| **جديد: global `.01ms` kill** | (غير مذكور) | **P2** | impeccable audit.md يأمر بـ flag. |
| **جديد: browser surfaces** | (غير مذكور) | **P3** | أرخص إشارة على «بُنيت أم رُكّبت» — craft-floor. |
| **جديد: 3.2.6 Consistent Help** | (غير مذكور) | **P2** | Level A، غائب من الجدول. |

---

## 7. مدى قابلية التوصيات للتنفيذ واتساقها المنهجي

- **قابلة للتنفيذ مباشرة (لا تحتاج قراراً جديداً):** P0-01 (بعد تقسيم الـ token)، P0-03 (استخراج `useFocusTrap`)، P1-04، P1-08، P1-09، P1-10، P3-03، P3-04، P3-06، P3-07. هذه تتماشى مع impeccable `polish`/`harden`.
- **تحتاج قرار تصميم ( commitment ) لا مجرد إصلاح:** P1-01 (value ladder في الوضع الداكن)، P1-05/06/07/12 (نظام أزرار/بطاقات/migration)، P2-14 (قاعدة radius)، P1-03 (نقل breakpoint إلى 880 / تحويل details إلى overlay) — التقرير أشار إلى هذا بصراحة في §12 #1–#4، وهذا ممتاز ويجب الإبقاء عليه.
- **توصية غير كافية تقنياً:** P1-02 (المقترح `#6A7281` لا يحقق الهدف المعلن على الشريط/الكانفس → استبدله بـ `#606A7A` أو أعد معايرة alpha إلى ≥0.70 على الكانفس).
- **توصية تحتاج تعديلاً منهجياً:** P0-02 (استبدل مرجع 2.4.11 AAA/AA بـ 1.4.11 AA + 2.4.13 AAA، وأضف halo بدل inversion فقط لأن inversion وحده يفشل على `--bot-action` متعدد الألوان).
- **اتساق مع frontend-design:** جيد في §10، لكن التقرير لم يطبّق قاعدة «انفق جرأتك في مكان واحد» على اقتراحه الخاص: إعطاء Sign-in عنوان 28px + computer viewer سطح داكن كامل + الحفاظ على الـ avatar — هذا فعلاً مكانان، ومع ذلك مقبول لأنهما وجهان لتجربة Persuade/Experience منفصلتين. يُنصح بتسمية هذا صراحةً «اللحظتان المؤلَّفتان الوحيدتان».

---

## 8. خلاصة الأولويات (بعد التصحيح)

**Stage 0 — تصحيح التقرير نفسه قبل تنفيذ أي شيء:**
1. صحّح مرجع WCAG (2.4.11 ↔ 2.4.13، المستويات) وأضف 3.2.6.
2. أعد حساب جدول التباين الداكن وبدّل `#6A7281` بـ `#606A7A`.
3. استبدل «القتل الشامل 0.01ms = نقطة قوة» بـ Finding P2.
4. صحّح المسارات والأرقام التسعة (§4.3/4.4) وحالة `REDESIGN_PLAN.md`.

**Stage 1 — حاجز AA (يوم واحد تقريباً):**
5. P0-01 خصم زر الأساس (token action جديد + `--color-on-primary`).
6. P0-02 حلقة تركيز ثنائية اللون + `:focus-visible` مخصّصة لستة أسطح زرقاء.
7. P0-03 `useFocusTrap` مشترك + `inert` + Gate.step.
8. P1-02 تدرّج النصوص المُعاد معايرته.
9. P1-11 توسيع مناطق اللمس بـ `::before` مع الحفاظ على كثافة سطح المكتب.

**Stage 2 — سلامة التخطيط (أولوية P0 بعد التصحيح):**
10. P1-03 → P0: `min-width:0` + breakpoint CSS/880px + details overlay + إصلاح بوابة `scrollWidth`.
11. P1-01 سلّم القيم الداكنة.
12. P2-04 `min-height` بدل `height` + اختبار 1.4.12.

**Stage 3 — النظام (الذي يمنع الارتداد):**
13. P1-05/06/12/14 توحيد الأزرار والبطاقات والـ radius والـ hairlines مع ميزانية grep متناقصة.
14. P2-01 مقياس مسافات.
15. P2-02 أدوار خط واضحة (display xl/2xl لـ Persuade/Read فقط).
16. P2-08/09/10 قناة `useAnnounce` + headings/sr-only + إعلان الرد النهائي.

**Stage 4 — العربية والذوق:**
17. P1-04/P2-03/P2-06/P2-13 (إزالة tracking، `text-align:start`، middle dots، تسمية الموافقة).
18. P1-07/P1-09/P1-10/P2-14/P3-03/P3-05 (empty state، emoji، `↗`، capsules، message-in، دلالة النجاح).
19. جديد: Browser surfaces + `color-scheme` + `autocomplete` + حركة Operate المُستعارة.

**بوابة الخروج:** إعادة تشغيل `impeccable detect` + `audit` بعد كل مرحلة، ولوحة /20 بالأبعاد الخمسة، ولقطة شاشة عند 375/768/1440 في كلا الثيمين (نقطة ضعف التقرير الأصلية المعترف بها في §11).

---

## 9. ما لم أتمكّن من التحقق منه (صراحةً)

- لم أُجرِ رندراً متصفحياً، لذا لم أتحقق من صحة ادعاءات «الرندر الفعلي» (مثل 1:1 لحلقة التركيز على الشاشة، أو قصّ الـ 768) — تحققت من الكود الذي ينتجها فقط.
- لم أُشغّل `impeccable detect` أو بوابة `audit-product.mjs` (ممنوع بناءً/تشغيلاً طويلاً بموجب قيود المهمة).
- لم أفتح `IMPROVEMENT_ROADMAP.md` / `COMPONENT_FIXES.md` / `SKILL_WORKFLOW_NOTES.md` بالكامل؛ أحلت إليها كما أحال التقرير، ولم أتحقق من أن توصياتها متسقة مع تصحيحاتي هذه.
- `git status` يُظهر ملف تحققٍ موازٍ (`docs/VALIDATION_SKILL_WORKFLOW_NOTES.md`) لم أفتحه؛ لا علاقة له بهذا الحكم.

---

*أُعدّ هذا التحقق بالمسارات المطلقة، ودون تعديل أي ملف سوى هذا الملف.*
