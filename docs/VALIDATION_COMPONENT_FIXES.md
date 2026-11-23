# تحقق نقدي من `docs/COMPONENT_FIXES.md`

**الوثيقة المُحقَّق فيها:** `/home/ai/t3project/anu-ai/docs/COMPONENT_FIXES.md` (1130 سطراً، غير متتبَّعة في git)
**المشروع:** `/home/ai/t3project/anu-ai` @ `6fa473d`
**تاريخ التحقق:** 2026-11-23
**المنهج:** `impeccable` ( modes · `shape → critique → audit → polish → harden` · `craft-floor` · قواعد الحالات · منع AI-slop ) + `frontend-design` (الذوق، النسخ، الحركة، التباين)
**نطاق التعديل:** هذا الملف **فقط**. لم أعدّل `COMPONENT_FIXES.md` ولا أي كود مصدر، ولم أنفّذ commit أو push أو build أو تثبيت حزم.

---

## 0. الحكم الإجمالي

**الحكم: مقبول كمسودة عمل ذات قيمة عالية، لكنه غير جاهز لأن يُعتمد مرجعاً تنفيذياً كما هو.**

الوثيقة صحيحة في جوهرها: أسماء المكوّنات الـ 19 ومساراتها كلها موجودة، وأغلب قراءات «الحالة الحالية» دقيقة، وغطّت الحالات الخمس لكل مكوّن، وضعت نواة جيدة من `craft-floor`، وامتثلت لقواعد `frontend-design` في منع التكرار والرموز الزائفة. لكن التحقق مقابل الكود كشف **3 أخطاء جوهرية** (ادّعاءات «حالة حالية» خاطئة أو مكوّن غير موجود)، و**16 قسماً يحتاج تعديلاً**، منها أخطاء تقنية متكررة في المقتطفات (token غير موجود، selector خاطئ، API متخيّل، class غير موجودة)، وتناقضات داخلية بين «الاقتراح» و«معايير القبول»، وإسناد acceptance إلى بوابات غير موجودة بعد.

**الأرقام الإجمالية (بمعيار صارم — انظر §1):**

| الحكم | العدد | الأقسام |
|---|---|---|
| مطابق بالكامل | **0** | — |
| يحتاج تعديل | **16** | 1، 2، 4، 5، 7، 8، 9، 10، 11، 12، 13، 14، 15، 16، 17، 19 |
| خاطئ | **3** | 3، 6، 18 |
| **المجموع** | **19** | القسم 20 checklist ليس مكوّناً |

> معيار «مطابق» هنا صارم: يجب أن تكون الحالة الحالية صحيحة **و** المقترح قابلاً للتنفيذ كما كُتب (بعد استبدال الـ tokens المُعلَنة في §0 فقط). أي خطأ selector، أو token غير معلَن، أو API غير موجود، أو تناقض acceptance يُنزل القسم إلى «يحتاج تعديل»، وأي ادّعاء خاطئ عن الكود الحالي أو مكوّن غير موجود يُنزله إلى «خاطئ».

**أهم 3 أخطاء:**
1. **القسم 18 يصف مكوّناً غير موجود فعلياً:** لا يوجد أي `theme-tile` في الـ TSX (`grep -rn 'theme-tile' apps/web/src/` يعيد CSS فقط)، و`AppSettings.tsx:73-75` هو `.cfg-seg` بثلاثة أزرار نصية، لا بطاقات معاينة. الاقتراح يستخدم أصنافاً متخيّلة (`.theme-tile__sidebar`, `.theme-tile__dot`).
2. **القسم 6 يدّعي غياب `role="alert"` وهو موجود فعلاً:** `Composer.tsx:152` يحتوي `<div className="composer__error" role="alert">` كاملاً، والمرجع `Composer.tsx:123` هو سطر `catch` لا العرض. كما أنselector المقترح `.composer__area` خاطئ — الصنف الحقيقي `.composer-area`.
3. **القسم 3 يبني إصلاحه على فرضية خاطئة:** `cards.css:34` يعيد أصلاً لون الإجابة المختارة إلى `--color-text-primary` عند الحلّ، فادّعاء «الإجابة تصبح غير مقروءة» غير صحيح، والمقترح يعيد كتابة قاعدة موجودة.

---

## 1. منهجية القراءة (المرحلة 1 — متى تمّت وما الذي قُرئ)

نفّذت المرحلة 1 قبل أي فحص كود، كما اشترط التكليف:

1. قرأت `/home/ai/aaa/design-skills/COMPARISON.md` كاملاً (56 سطراً) — خلاصته: `impeccable` هو سير العمل الرئيسي للتثبيت والتحقق، و`frontend-design` طبقة ذوق خفيفة؛ الأول يقرر *كيف* نبني ونتحقق، والثاني *ماذا* نبني.
2. قرأت `/home/ai/.config/opencode/skills/frontend-design/SKILL.md` كاملاً (71 سطراً): قواعد الطباعة، منع الـ defaults السبعة (الـ cream/serif/terracotta، الـ neon، الـ broadsheet، الـ SaaS card kit، الـ ALL-CAPS eyebrow، الـ middle dots، الـ `→`)، ومبدأ «أنفق جرأتك في مكان واحد»، وحقائق النسخ (الأخطاء تسمّي المشكلة **والحل**، لا تعتذر).
3. قرأت المجلد المثبّت `/home/ai/.config/opencode/skills/impeccable/` بالكامل من حيث المحتوى: `SKILL.md` (93 سطراً)، وكل ملفات `reference/` (53 ملفاً، منها `craft-floor`, `shape`, `critique`, `critique-rubric`, `audit`, `polish`, `harden`, `component-review`, `mode-operate`, `mode-read`, `new-work`, `routing`, والـ degraded agents)، و`scripts/command-metadata.json`.
4. قرأت المجلد المستنسخ `/home/ai/aaa/design-skills/impeccable/`: `README.md`، `DESIGN.md`، `AGENTS.md` (حُقن كتعليمات نظام أثناء القراءة)، `CLAUDE.md`، و`skill/SKILL.src.md`، وكل ملفات `skill/reference/*` و`skill/agents/*`، و`docs/*`.
5. **ملاحظة صدق:** المجلد المستنسخ يحوي نسخاً مولّدة متكررة من المهارة في أدلة harness (`/.opencode`, `/.pi`, `/.qoder`, `/.trae`, `/.veto`, `/.vibe`, `/plugin`, `/cursor-plugin`, …). تحققت بـ `md5sum` أنها **مطابقة للمحتوى** وتختلف فقط بـ placeholders القوالب (`{{scripts_path}}`, `{{command_prefix}}`) وتعليقات `<!-- rule:* -->`؛ مثال: `shape.md` و`critique-rubric.md` متطابقان تماماً، و`craft-floor.md`/`critique.md`/`audit.md`/`polish.md`/`harden.md` تختلف فقط بتلك العناصر. لم أقرأ كل نسخة حرفياً لأنها مولّدة ومطابقة المحتوى، وهذا مُعلَن هنا بدل الادّعاء بقراءتها كلها.

**ما استوعبته من المنهج وطبّقته في الحكم:**
- الـ modes الأربعة: `Persuade / Operate / Read / Experience`. القسم 17 يصنّف تسجيل الدخول كـ Persuade بشكل صحيح، والقسم 19 يصنّف المعاينة كـ Read بشكل صحيح (لكنه يستخدم token غير معلَن).
- سلسلة `shape → critique → audit → polish → harden`: الوثيقة تقترح حلولاً قبل existence-check دقيق؛ هذا هو spinner/الـ «critique قبل الإصلاح» الذي تفرضه impeccable.
- `craft-floor → Verify`: التباين 4.5:1/3:1، الظل بإزاحة وblur (لا halo)، التباعد، 65–75ch، حركة واحدة مؤلَّفة، **الحالات hover/disabled/loading/error/empty**، **browser surfaces** (التحديد، المؤشر، أشرطة التمرير، حلقة التركيز، underline offset، الأرقام الجدولية)، النسخ، التغطية.
- `craft-floor → Refuse`: بطاقات متطابقة، hero-metric، eyebrow فوق العنوان، أرقام أقسام، modal بلا سبب، gradient text، glass زخرفي، شريط جانبي واحد على صندوق مستدير، ظل إزاحة صلب، monospace كزيّ، رموز يونيكود بدل نظام أيقونات.
- قواعد `audit`: 5 أبعاد (a11y/performance/theming/responsive/integrity)، P0–P3، لمس 44×44 وحد أدنى 24×24، و**قواعد RTL صارمة** (الخصائص الفيزيائية مقابل المنطقية؛ `left:50%; translateX(-50%)` استثناء مذكور صراحةً).
- `polish`: «كل عنصر تحكّم يحتاج default/hover/focus/active/disabled/loading/error/success» — هذا هو المعيار الذي حاسبتُ عليه الأقسام.
- `harden`: نصوص طويلة، i18n، RTL، حالات فشل، حدود، ZWNJ والأرقام المحلية، تقليل الحركة.
- `frontend-design`: خطوط مستقرّة، لا إعلان عن الـ checklist، نسخ يسمّي الفعل، لا حركة عند كل قسم، لا بطاقات متطابقة كهيكل صفحة.

---

## 2. جدول التحقق لكل مكوّن (19)

العمود «الحالة الحالية» يقارن الادّعاء مقابل `path:line` الفعلي. العمود «المقترح» يقارن المقتطفات مقابل الـ stack (React 18.3.1، Vite 8، TS 7، CSS عادي بلا CSS-in-JS، tokens.css، لا مكتبات جديدة).

| # | المكوّن | المسار الذي ادّعاه التقرير | وجوده | الحالة الحالية | المقترح | الحكم | الدليل المختصر |
|---|---|---|---|---|---|---|---|
| 1 | `Card` (shell مشترك) | `components/cards/Cards.tsx:24,30-33,45,55` + `styles/cards.css:2,18` | موجود | دقيق في الأساس، لكن أطوال الأسطر خاطئة وعدد `style={{` خاطئ | `--font-sans` غير موجود؛ «آخر inline styles في مجلد المكوّنات» مبالغة | **يحتاج تعديل** | 1152/985/1763 حرف لا 1086/1013/1421؛ 3 مواقع `style={{` لا 2؛ `--font-sans` غير معرَّف؛ inline styles ما زالت في 8 ملفات أخرى |
| 2 | `ApprovalCard` | `Cards.tsx:18,24` | موجود | دقيق تماماً (نص النتيجة، ترتيب الأزرار، غياب التأكيد، 3.29:1) | `ConfirmButton` مذكور لكن غير مستخدم في المقتطف | **يحتاج تعديل** | `APPROVAL_OUTCOME` في :18؛ الأزرار في :24؛ `ConfirmButton` في `config/ui.tsx:13-19` ويفترض `confirmLabel/className` لم تُمرَّر |
| 3 | `QuestionCard` | `Cards.tsx:29-32`, `cards.css:18,23,25-29,33` | موجود | **خاطئ:** الإجابة المختارة لا تفقد التباين | `role="radiogroup"` مُعلَن في States لكن غائب عن المقتطف؛ `onKeyDown` placeholder | **خاطئ** | `cards.css:34` يعيد `--color-text-primary` للمختار، و`:35` يعيد خلفية المفتاح؛ المقترح يكرّر قاعدة قائمة |
| 4 | `ConnectCard` | `Cards.tsx:40-45`, `cards.css:12` | موجود | دقيق (الزر→status، إغلاق ال popup قبل throw، `connectionsVersion`) | acceptance يناقض الاقتراح؛ `min-width:128px` مذكور في States لكن ليس في CSS | **يحتاج تعديل** | :43 `catch { popup?.close(); throw e }`؛ :40 effect؛ :354 «failed connect leaves popup closed» مقابل :309 «do not close on network failure» |
| 5 | `DraftCard` | `Cards.tsx:53,55`, `cards.css:44,49` | موجود | دقيق (padding مرتين، `#2F3336`، catch فارغ، 20px hit area) | يستدعي `announce()` دون استيراد؛ أُهمل `color="#FFFFFF"`-inline | **يحتاج تعديل** | :53 `catch { /* ignore */ }`؛ :55 صندوقان `style`؛ :49 hardcoded avatar؛ :44 20×44 |
| 6 | Composer | `Composer.tsx:123,124,191`, `chat.css:146,158-172,175-178,230` | موجود | **خاطئ:** `role="alert"` موجود فعلاً؛ رقم :123 خاطئ | selector `.composer__area` غير موجود | **خاطئ** | `Composer.tsx:152` فيه `role="alert"`؛ الصنف الحقيقي `.composer-area` (`chat.css:146`)؛ :191 IME صحيح؛ :230 16px صحيح |
| 7 | Message bubble + attachment tile | `Transcript.tsx:73-81`, `chat.css:35,292,319-325,334-336`, `content.css:18` | موجود | دقيق في الجوهر (تعرّف مزدوج، ترتيب import، ↗، حركة 40 رسالة،tools على hover) | hex صريح في المقترح يناقض checklist #7؛ لا hover/focus/active/disabled للـ tile والردّ | **يحتاج تعديل** | `main.tsx:7-8` يثبت أن content.css بعد chat.css؛ `content.css:18` radius16/width310 مقابل `chat.css:~332` radius10/min250 |
| 8 | Reaction chip | `Transcript.tsx:82`, `chat.css:312-318` | موجود | دقيق (min-height 24، `cursor:default`، `·`) | `--font-sans` غير موجود | **يحتاج تعديل** | `aria-label={`${emoji} · تفاعل الوكيل`}` فعلي؛ الاقتراح يستخدم `var(--font-sans)` في :552 |
| 9 | Bot row | `shell.css:29,46,47,67`, `Sidebar.tsx:27,102-106,109-111,115` | موجود | دقيق إلا عدد الـ letter-spacing (5 لا 4، مع :65) | `--font-sans` غير موجود؛ معيار grep خاطئ | **يحتاج تعديل** | shell.css:29,46,47,**65**,67؛ `config.css:262` يحتوي `letter-spacing: 0` فيطابق grep المقترح |
| 10 | Details panel tabs | `DetailsPanel.tsx:84-88,89-96,92`, `details.css:23` | موجود | دقيق (tablist بلا tabpanel، 3 tab stops، border 1px + translateY(-1px)) | **أسماءTabs متخيّلة** (`نبذة/التشغيلات`)؛ بوابة غير موجودة | **يحتاج تعديل** | الحقيقة: `المهام/المحادثات/النشاط` في :85-87؛ `details.css:23` هو السطر الصحيح؛ `audit-keyboard.mjs` غير موجود |
| 11 | Task row | `config.css:151,157,177` | موجود | `text-align:left` صحيح؛ لكن إخفاء الشريحة عبر `.task-list--compact` لا عبر media query، والصنف غير مستخدم في TSX | `--font-sans`؛ حالات تفاعل ناقصة | **يحتاج تعديل** | `config.css:157` `.task-list--compact .task-chip {display:none}`؛ grep وجد الصنف في CSS فقط |
| 12 | Settings row + `Field` | `config.css:87-93,68,216,262`, `chat.css:264`, `config/ui.tsx:7-9`, `BotSettingsModal.tsx:63` | موجود | دقيق تماماً | `cloneElement/ReactElement` غير مستوردَين في المقتطف؛ `--font-sans` | **يحتاج تعديل** | `ui.tsx:7-9` بلا error slot؛ :63 `aria-invalid={!nameOk}` فعلي؛ `chat.css:266` هو سطر الزر (لا :264 بدقة) |
| 13 | Modal shell | `modals/Modal.tsx:4,7-16`, `AttachmentPreview.tsx:44-49` | موجود | دقيق (Escape فقط، setTimeout، بلا Tab trap) | **قائمة المستهلكين خاطئة**؛ `inert` في React 18 مشكوك؛ اعتماد `[onEscape]` يعيد التركيز عند كل render؛ بوابة غير موجودة | **يحتاج تعديل** | `<Modal>` فعلياً في 4 ملفات فقط؛ `AppSettings` ليس Modal، `ComputerViewer` له dialog خاص (:46)؛ `AttachmentPreview` محذوف من القائمة رغم كونه المرجع |
| 14 | Toast / `useAnnounce` | `base.css:118-122`, `DetailsPanel.tsx:70` | موجود | دقيق (.toast مُنسَّق وغير مُصيَّر؛ catch فارغ في :70) | States تقول `role="alert"` للأخطاء والمقتطف يُثبّت `role="status"` دائماً | **يحتاج تعديل** | `grep -rn 'className="toast"\|toast-stack'` → لا نتائج؛ المقتطف :889 live region واحد بـ status |
| 15 | Empty conversation | `Transcript.tsx:140-142`, `chat.css:35` | موجود | دقيق (`EmptyChat`، `justify-content:flex-end`) | **`composer.fill()` غير موجود**؛ صنف `.chip` غير معرَّف؛ أسماء classes لا تطابق CSS المقترح | **يحتاج تعديل** | `grep -rn 'fill:' apps/web/src` لا يُظهر API؛ `grep -rn 'className="chip"'` → 0؛ المقترح `__name/__line` مقابل `__title/__sub` الحالية |
| 16 | Buttons | `base.css:43`, `config.css:13`، 12 ارتفاعاً | موجود | دقيق تماماً | **`--color-bg-secondary` غير موجود**؛ hex صريح يتعارض مع checklist #7؛ بوابة `test:contrast` غير موجودة | **يحتاج تعديل** | `.btn--primary` :43 بـ `--color-bg-chrome`، `.cfg-btn--primary` :13 بـ `--color-on-primary`؛ جدول الحالات الأفضل في الوثيقة |
| 17 | Sign-in | `modals.css:130` | موجود | دقيق (360px، 22px، bob، quaternary footer) | `--font-sans`؛ لا hover/focus/active/disabled للزرين | **يحتاج تعديل** | `.signin__title` 22px، `.signin__foot` quaternary، `.signin__hero` bob infinite — كلها في modals.css |
| 18 | Theme tiles | `config.css:270-289`, `AppSettings.tsx:73-75` | **غير موجود كـ markup** | **خاطئ:** الـ CSS موجود لكن لا مستهلك له؛ :73-75 `.cfg-seg` نصّي | أصناف متخيّلة `.theme-tile__sidebar/__dot` | **خاطئ** | `grep -rn 'theme-tile' apps/web/src/` → CSS فقط؛ :73-75 أزرار `النظام/فاتح/داكن` بـ `role="radio"` داخل radiogroup، لا بطاقات معاينة |
| 19 | Attachment preview | `AttachmentPreview.tsx:38-40,44-49,73,89-96` | موجود | دقيق تماماً | `--text-xl` ليس في كتلة tokens بالقسم 0 (مخطط له في roadmap 1.5)؛ لا حالات تفاعل لأزرار الرأس | **يحتاج تعديل** | :38-40 استعادة التركيز، :44-49 دورة Tab، :73 `join(' · ')`، :89/:90/:96 حالات التحميل/الخطأ/غير المدعوم |

---

## 3. تفصيل الأخطاء والمشكلات (مرتّبة بالخطورة)

### P0 — أخطاء تجعل جزءاً من التقرير غير صالح كما هو

**E1 — القسم 18: مكوّن غير موجود (خاطئ).**
`apps/web/src/styles/config.css:270-289` يعرّف `.theme-tiles/.theme-tile/.theme-tile__art/.theme-tile__side/.theme-tile__pane`، لكن `grep -rn 'theme-tile' apps/web/src/` لا يعيد أي usage في TSX. وحدة التحقق الفعلية في `AppSettings.tsx:69-76` هي `.cfg-seg role="radiogroup"` بثلاثة أزرار نصية. إذن:
- الادّعاء «المستخدم يختار ثيماً من صورة ثيم مختلف» غير قابل للتحقق على `6fa473d`؛
- الادّعاء «role=radio + aria-checked (already correct at AppSettings.tsx:73-75)» يصف الـ segmented control، لا البطاقات؛
- المقترح يستخدم `.theme-tile__sidebar` و`.theme-tile__dot` — كلاهما غير موجود (الحقيقيان `__side` و`__pane i/b`)، فالـ CSS المقترح لن يطبَّق.
- التوصية: إمّا حذف القسم 18، أو إعادة صياغته كـ «CSS ميت Should be deleted or wired» مع فحص `grep` FIRST.

**E2 — القسم 6: ادّعاء غياب `role="alert"` خاطئ (خاطئ).**
`Composer.tsx:152`:
```tsx
{error && <div className="composer__error" role="alert">{error} <button …>إغلاق</button></div>}
```
إذن شريط الخطأ مُعلَن بالفعل، والإسناد `Composer.tsx:123` يشير إلى `catch (e) { setError(...) }` لا إلى العرض. كذلكselector المقترح `.composer__area` لا يوجد؛ الصنف هو `.composer-area` (`chat.css:146`). يجب تصحيح الادّعاء والselector معاً، وإلا سيُطبَّق إصلاح على عنصر غير موجود ويُترك الخطأ الحقيقي (تباينPlaceholder، 28px hit area، safe-area) دون تمييز.

**E3 — القسم 3: فرضية «الإجابة غير مقروءة» خاطئة (خاطئ).**
`cards.css:33` يرمّدي كل الخيارات، لكن `:34` يعيد `.is-chosen .question-option__label` إلى `--color-text-primary` و`:35` يعيد خلفية المفتاح إلى `--bot-action`. إذن الإجابة المختارة مقروءة أصلاً. المقترح في :268-273 يعيد إنتاج هاتين القاعدتين بـ `--text-1/--text-3` — لا يصلح عيباً حقيقياً. العيب الحقيقي الوحيد هو `text-align: left` (`:23`) و`marginLeft` الفيزيائي (Cards.tsx:32)، وهما مذكوران فعلاً في نفس القسم.

### P1 — أخطاء تقنية في المقتطفات (تحتاج تعديل)

**E4 — `--font-sans` غير موجود في任何一个 ملف CSS أو TS.** المعرَّف هو `--font-stack` (`tokens.css:87`). استُخدم الاسم الخاطئ في الأسطر 109، 110، 112، 552، 595، 691، 692، 761، 762، 984، 1041، 1042 من التقرير (12 موضعاً في 8 أقسام). كتلة tokens في §0 لا تعلن عنه، وخارطة الطريق لا تخطط له. الإصلاح: استبداله بـ `var(--font-stack)` أو إعلانه صراحةً كـ alias جديد في المرحلة 1.

**E5 — `--color-bg-secondary` غير موجود.** القسم 16:993 يكتب `.btn--secondary { background: var(--color-bg-secondary) }`. الموجود هو `--color-bg-tertiary` للخلفية الأساسية و`--color-bg-secondary-hover/-active` للحالات (`tokens.css:49,90,91`). النتيجة: زر ثانوي بلا خلفية. الإصلاح: `var(--color-bg-tertiary)`.

**E6 — `--text-xl` غير معلَن في كتلة §0.** القسم 19:1097 يطلب استخدامه لاسم الملف. هو مخطط له في `IMPROVEMENT_ROADMAP.md:78` (Stage 1.5) لكنه غائب عن كتلة «Token names used below»، القارئ سيظنه موجوداً. أضفه إلى الكتلة مع وسم «Stage 1.5» أو استخدم `var(--text-lg)` المتاح.

**E7 — `.composer__area` مقابل `.composer-area`** (القسم 6، انظر E2).

**E8 — أصناف `.theme-tile__sidebar` و`.theme-tile__dot` متخيّلة** (القسم 18، انظر E1).

**E9 — `composer.fill(s.prompt)` API غير موجود.** القسم 15:942 يفترض دالة `fill` على الـ composer. البحث في `apps/web/src` لا يُظهر أي `fill` API (الكلمات `fill` في `colors.ts` هي ألوان Avatar). كذلك `className="chip"` غير معرَّف في أي CSS (يوجد `.cat-pill`, `.cite-chip`, `.reaction-chip` فقط). وأسماء الأصناف في TSX المقترح (`__name`, `__line`) لا تطابق أصناف CSS المقترح (`__title`, `__sub`). ثلاثة إصلاحات مطلوبة: إمّا إضافة `fillText` إلى ComposerState، واستخدام صنف موجود، وتوحيد الأسماء.

**E10 — `ConfirmButton` مُشار إليه لكن غير مستخدم.** القسم 2:158 يقول «السماح دائماً يصبح تأكيداً من خطوتين reusing ConfirmButton»، لكن المقتطف :181 يضع `<button className="btn btn--secondary" onClick={() => confirmAlways()}>`.插接 الـ acceptance :218 يفترض «two clicks + auto-revert 4s» — هذا سلوك `ConfirmButton` (`ui.tsx:13-19`)، لا سلوك الزر العادي. يجب إمّا استخدام `<ConfirmButton confirmLabel="السماح دائماً" onConfirm={…} className="btn btn--secondary">` أو تنفيذ الحالة محلياً.

**E11 — `role="radio"` بلا `role="radiogroup"`.** القسم 3:248-260 يضع `role="radio"` على الأزرار لكن الحاوية `.question-card` لا تحصل على `role="radiogroup"`، بينما States :282 تَدّعي `role="radiogroup" + role="radio" + aria-checked` مع roving tabindex. أضف `role="radiogroup"` للحاوية và نفّذ `tabIndex={chosen ? 0 : -1}` فعلياً. كذلك `onKeyDown={/* arrow keys move active */}` placeholder غير قابل للترجمة؛ يُقبل كـ «indicative» حسب §0 لكن يجب ألا يُترجم كما هو.

**E12 — `role="alert"` في States مقابل `role="status"` في المقتطف (القسم 14).** :889 live region وحيد بـ `role="status"`، بينما States :909 تقول «Error → role="alert" للفشل فقط». إمّا live region ثانٍ بـ alert، أو ترك كل الرسائل polite وتصحيح States. كذلك acceptance «لا إعلان مزدوج عند inline error أيضاً» غير مُطبَّق في الكود المقترح.

**E13 — React 18 و`inert`.** القسم 13:844 يقول «React 18 supports the attribute». الحزمة `react@^18.3.1`. الدعم الأول-class لـ `inert` كخاصية boolean جاء في React 19؛ في React 18 يلزم `inert=""` (string) أو `setAttribute`. إرسال `inert={true}` يُنتج تحذير «Received `true` for a non-boolean attribute». صيّغ الاقتراح بـ `{inert: ''}` أو `ref.current.setAttribute('inert','')`.

**E14 — `useFocusTrap` باعتماد `[onEscape]`.** القسم 13:828: إذا كانت `close`/`onClose` دالة مضمّنة تتغيّر كل render (حالة شائعة)، يعاد تشغيل useEffect → يُعاد تركيز أول عنصر في كل render، و `previous` يصبح العنصر الحالي فتُفسد استعادة التركيز. ثبّت الدالة بـ `useCallback`/ref أو أزلها من dependency array مع استخدام ref. كذلك فلترة `el.offsetParent !== null` تُقصي عناصر `position: fixed` و`display: contents`؛ استخدم `getClientRects().length`.

**E15 — قائمة مستهلكي Modal خاطئة (القسم 13).** `<Modal>` مستخدم في 4 ملفات فقط: `BotSettingsModal.tsx:30`, `SearchModal.tsx:24`, `ConnectAppsModal.tsx:56`, `CreateBotModal.tsx:41`. `AppSettings.tsx` ليس Modal، و`ComputerViewer.tsx:46` يملك `role="dialog"` خاصاً (ومعه Escape فقط في :20-25 — أي أن المشكلة حقيقية لكن المصدر مختلف). `AttachmentPreview` هو المرجع الذي يُفترض استخراجه ومع ذلك ليس في القائمة. بوابة الـ 6 حوار في `IMPROVEMENT_ROADMAP.md:57` تعني: settings, bot settings, create, apps, preview, viewer — وهي **مجموعة مختلفة** عن قائمة التقرير. وحّد القائمتين.

**E16 —胸 hex صريح في المقترحات يتعارض مع checklist #7 الخاص بالتقرير.** أمثلة: `#FFFFFF14/#FFFFFF38` (:494-495)، `#1F63D633/#16233A99` (:997-998)، `#0D1524/#121B2C/#1A2740` (:1076)، `#FFFFFF` (:494). كلها خارج `tokens.css`. بعضها موروث من Stage 1 (`IMPROVEMENT_ROADMAP.md:99`) لكن التقرير لم يعلنها في كتلة §0. إمّا أضفها كـ tokens مقترحة أو استخدم `color-mix()`/متغيرات حالية.

**E17 — البيانات العددية الخاطئة.**
- أطوال الأسطر: 1152 (لا 1086)، 985 (لا 1013)، 1763 (لا 1421) — يبدو أنها قيست قبل تعديل file أو بـ awk مختلف.
- عدد `style={{` في Cards.tsx: 3 مواقع (`Cards.tsx:32` مرة، `:55` مرتين)، لا 2.
- `letter-spacing` في shell.css: 5 تعريفات (29, 46, 47, **65**, 67) لا 4؛ والـ :65 سالب `-0.35px` فيفلت من grep المقترح `"letter-spacing: [0-9]"`.
- `config.css:262` يحتوي `letter-spacing: 0` فيطابق نفس الـ grep، فالنتيجة المتوقعة «1» خاطئة حتى بعد الإصلاح.
- `chat.css:319-325` يُسنَد إلى `.bubble__time` وهو فعلاً في `:44-49`؛ النطاق 319-325 يخص `.bubble__tools`.
- `chat.css:264` مقابل `account-view__items button` الفعلي في `:266`.

**E18 — بوابات acceptance غير موجودة.** `audit-keyboard.mjs` (مُشار إليه في :676, :854, :860) و`npm run test:contrast` (:1116) كلاهما **مخطط** في `IMPROVEMENT_ROADMAP.md:54,57` كملفات/سكربتات جديدة في Stage 0، ولا يوجدان على `6fa473d`. الموجود فعلاً `apps/web/scripts/audit-product.mjs` (ويتحقق من بعض تركيز settings في :155-159) و`scripts/verify-frontend-scope.mjs` (بصمة SHA-256 صحيحة كما ادّعى التقرير في :7 — تحققت منها). يجب إعادة صياغة Acceptance بصيغة «بعد تنفيذ Stage 0» أو استبدالها ببوابات موجودة.

### P2 — تناقضات داخلية ونقص في الحالات

**E19 — تناقضConnectCard acceptance.** :309 ينصّ «لا تغلق ال popup عند فشل شبكي قبل معرفة URL»، و:347 «يُغلق popup فقط إن لم ينتقل»، لكن :354 «failed connect leaves the popup closed». ثلاثة أقوال في قسم واحد. اختر واحداً واكتب اختباراً له.

**E20 — بوابة «أكبر عرض» في §17.** :1058 «العنوان هو النص الوحيد 28px في المنتج» — لا يوجد فحص يُثبت ذلك، و`--text-2xl:28` مخطط له في roadmap (:78) ليُستخدم في مواضع أخرى (empty-state title, preview filename — انظر DESIGN_AUDIT.md:537)، فالادّعاء سيتعارض مع Stage 1.5. صغها كـ «داخل `.chat/.sidebar/.details` لا يوجد ≥22px».

**E21 — `__name/__line` مقابل `__title/__sub`** (جزء من E9) و`.chip` غير معرَّف.

**E22 — checklist #5 (:1119) يطلب الصمود أمام `0.12em letter-spacing` بينما القسم 9 والقسم :1120 يمنعان الـ letter-spacing على العربية.** توضيح: اذكر أن المقصود «الصمود عند حقن قيمة قسرية» لا «السماح بها»، وإلا بدا تناقضاً.

---

## 4. مكوّنات فاتت (لم تُذكر أو ذُكرت عَرَضاً بلا حالات)

التقرير يغطي 19 مكوّناً من 40+ ملف TSX. المهمّات التالية إمّا غائبة تماماً أو مذكورة في سطر واحد ضمن «button heights» دون حالات/قبول:

| المكوّن / الصنف | المسار | لماذا يجب إضافته |
|---|---|---|
| `SearchModal` | `components/modals/SearchModal.tsx:24` | حوار رابع يستخدم Modal؛ ذُكر في :793 بلا States ولا Acceptance |
| `ComputerViewer` | `components/ComputerViewer.tsx:20-25,46` | حوار خاص (`role="dialog"`) مع Escape فقط — P0-03 الحقيقي؛ نُسب خطأً إلى Modal |
| `Menu` / `.menu__item` | `components/Menu.tsx`, `base.css:92-115` | ارتفاع 30px، `${menu-in}` بحركة spring، هدف لمس صغير؛ مذكور في :976 كرقم فقط |
| `ToolkitLogo` | `components/ToolkitLogo.tsx:13,25`, `base.css:85-90` | inline styles + `background:#FFFFFF` ثابت (لا يتبع الثيم)؛ القسم 1 يدّعي حذف «آخر inline styles» |
| `Icon` / `glyphs` | `components/Icon.tsx:38,48`, `config/glyphs.tsx:25,32` | inline styles ممنهجة؛ تؤثر على «لا inline style» كقاعدة كلية |
| `ReferenceIcon` / `.reference-icon` | `components/ReferenceIcon.tsx:29`, `content.css:14` | inline size + `background:#FFFFFF` ثابت في الثيم الداكن |
| `.cite-chip` | `content.css` + `Transcript.tsx:76` | chip فعلي قابل للنقر (رابط) لم يُذكر؛ يمثل نمط الـ chips الذي طلب التكليف التحقق منه |
| `.cat-pill` / `.cat-pill.is-active` | `modals.css:81-83` | يستخدم `--color-bg-chrome` كلون نص على `--color-primary` — نفس خطأ P0-01؛ مذكور كارتفاع 28 فقط |
| `Switch` / `.toggle` | `config/ui.tsx:4-5`, `details.css:54` | عنصر تحكّم تفاعلي كامل بلا حالات؛ `--bot-action` يعتمد على لون البوت (تباين غير مضمون) |
| `LookPicker` / `.swatch-cell` | `BotSettingsModal.tsx:79`, `CreateBotModal.tsx:70` | inline `background: palette(c).fill`، حالة اختيار، radiogroup — شكل «chip» آخر فات |
| `ConversationHistory` / `ConversationsView` | `components/ConversationHistory.tsx`, `ConversationsView.tsx` | قوائم/صفوف/empty states؛ :916 يُسند إليها إعلان التغيير دون أي قسم أو States |
| `ActivityLine`, `MobileBackButton`, `ComputerLivePreview` | `components/` | عناصر واجهة لها حالات loading/error وهدف لمس؛ غائبة |
| BotAvatar / expressions | `avatar/BotAvatar.tsx:179`, `avatar/*` | القسم 15 يستخدمه كـ «الرسم التوضيحي الوحيد» لكنه لا يحدد حالاته (`speaking/reacting/working/stage`) ولا تقليل الحركة له |
| `voice` / `.vcall` | `styles/voice.css:2-7` + `voice/*` | واجهة كاملة بحركة وطبقة `z-index:180` وأزرار صوت؛ لا States ولا تقليل حركة |
| حقول `.text-input` الأساسية | `base.css:60-66` |Placeholder بـ quaternary (2.42:1) في **كل** النماذج، لا المكوّنات الستة فقط؛ CTA/Field في §12 يعالج جزئياً |
| `.panel-row / .panel-card / .panel-empty` | `details.css` | صفوف المهام/الحاسوب داخل details panel؛ القسم 10 لا يغطيها |
| `.task-list--compact` | `config.css:149-157` | صنف CSS بلا مستهلك في TSX — إمّا ميت أو يجب وصله تمهيداً لإصلاح §11 |
| `.theme-tile*` | `config.css:270-289` | CSS ميت (انظر E1) — يجب حذفه أو وصله قبل إصلاحه |

---

## 5. تغطية الحالات الخمس وحالات التفاعل

الحالات الخمس (`default · loading · empty · error · success`) **موجودة في جدول كل أقسام الـ 19** — هذا إنجاز حقيقي ويطابق تعريف التقرير في :18 ويطابق `craft-floor → States`. الإضافات التفاعلية (hover / focus-visible / active / disabled) مذكورة صراحةً في 9 أقسام فقط، ومُحالة إلى §16 في 3، و**ناقصة أو غائبة** في 7:

| القسم | default/loading/empty/error/success | hover | focus-visible | active | disabled | ملاحظة |
|---|---|---|---|---|---|---|
| 1 Card | كامل | عبر عناصر التحكّم | «عدم ابتلاع الحلقة» | عبر عناصر التحكّم | عبر الأزرار | ذكر وصفي لا جدولي |
| 2 Approval | كامل | نعم | نعم (§16) | نعم | نعم | الأكمل بعد §16 |
| 3 Question | كامل | نعم | نعم (داخل الخيار) | نعم | `opacity:1` عن قصد | missing `radiogroup` (E11) |
| 4 Connect | كامل | «كـ §16» | «كـ §16» | «كـ §16» | «كـ §16» | مقبول لكن يُفضَّل ذكر صريح |
| 5 Draft | كامل | نعم | نعم | — | «لا يُعطَّل أبداً» | copy states مكتملة |
| 6 Composer | كامل | نعم | نعم | نعم (scale 90ms) | نعم | الحالة الحالية خاطئة (E2) |
| 7 Bubble/tile | كامل | **غائب** | **غائب** | **غائب** | **غائب** | الـ attachment زر والردّ زر؛ tools على hover فقط |
| 8 Reaction | كامل | N/A عن قصد | N/A | N/A | N/A | غير تفاعلي بقرار المنتج — مقبول |
| 9 Bot row | كامل | نعم | نعم | نعم | N/A | مقبول |
| 10 Tabs | كامل | **غائب** | **غائب** (ذكر في Acceptance فقط) | **غائب** | N/A | أضف صفوف الحالات للتبويبات |
| 11 Task row | كامل | **غائب** | **غائب** | **غائب** | **غائب** | الصف زر + أزرار إجراءات |
| 12 Settings + Field | كامل | مذكور في Default | **غائب** | **غائب** |部分 (control disabled) | أضف focus/active للصفوف القابلة للنقر |
| 13 Modal | كامل | — | نعم (resolve) | — | close disabled في Loading | مقبول نسبياً |
| 14 Toast | كامل | — | « keyboard reach » | — | — | مقبول؛ زر الإغلاق بلا States |
| 15 Empty | كامل | **غائب** | **غائب** | **غائب** | **غائب** | الـ starters أزرار |
| 16 Buttons | كامل | نعم | نعم | نعم | نعم | **النموذج الأفضل**؛ انسخ جدوله للباقي |
| 17 Sign-in | كامل | **غائب** | **غائب** | **غائب** | زر Google في Loading | أضف الأربعة للزرين |
| 18 Theme tiles | كامل (3 N/A) | **غائب** | **غائب** | **غائب** | **غائب** | والمكوّن أصلاً غير موجود (E1) |
| 19 Attachment | كامل | **غائب** | **غائب** | **غائب** | expand معطَّل | أزرار التنزيل/الفتح/التكبير |

**نقص منهجي إضافي مقابل `craft-floor`:** بند «Browser surfaces» غير مغطّى إطلاقاً في checklist §20 — لا ذكر لتحديد النص (selection)، ولا المؤشر (caret)، ولا أشرطة التمرير، ولا `text-underline-offset`، ولا أرقام جدولية إلا في §8. هذا أرخص إشارة إلى أن الصفحة بُنيت لا جُمعت، كما تقول impeccable، وهو غائب عن التقرير.

كذلك `craft-floor → Motion` («لحظة واحدة مؤلَّفة») عولج جيداً في §7 (إضافة `.is-new`) و§17 (إيقاف `bob`) و§6 (الـ bounce الوحيد المسموح)، لكن لا يوجد بند في checklist §20 يمنع «نفس الـ entrance على كل قسم» صراحةً — أضف بنداً 13.

---

## 6. تلائم المقترحات مع impeccable / frontend-design

| المعيار | الحكم | الدليل |
|---|---|---|
| `shape` قبل الكود | جزئي | الوثيقة تبدأ بالحلول دون discovery interview/brief مكتوب؛ لكنها تُحيل إلى `IMPROVEMENT_ROADMAP` و`DESIGN_AUDIT`، وهو ما يعوّض جزئياً |
| `critique` ثم `audit` قبل الإصلاح | مُتَّبع جزئياً | `DESIGN_AUDIT.md` موجود كسابقة؛ لكن 3 ادّعاءات حالة حالية خاطئة تعني أن الـ critique لم يتحقق من الكود قبل الكتابة (E1/E2/E3) |
| `polish` يحفظ الهوية | مُتَّبع | :3 من الوثيقة يعلن «proposals only» ويحترم بصمة `verify-frontend-scope.mjs` وقيود AGENTS.md — سلوك impeccable سليم |
| `harden` ( RTL / i18n / overflow ) | قوي | `dir="auto"`، `text-align:start`، `margin-inline-start`، تجنّب `marginLeft`، 44px hit area، empty/error/loading صريحة — متوافق مع `audit.md:56-61` و`harden.md:101-129` |
| `craft-floor → Refuse` (anti-slop) | قوي | §8 يزيل الـ `·` والـ cursor:default؛ §18 يكشف معاينة كاذبة؛ §15 يرفض الرسوم/التدرّجات ويجعل الأفاتار هو الرسم؛ §7 يوقف حركة الـ 40 رسالة؛ §3 يرفض الـ keycap الكاذب — كلها قرارات impeccable صحيحة |
| `frontend-design` — لا بطاقات متطابقة كهيكل | مُتَّبع | §1 يوحّد البطاقات ويمنع أن تصبح البطاقات حاويةً كسولة للصفحة |
| `frontend-design` — خطوط ونسخ | مُتَّبع جزئياً | نسخ الأخطاء يسمّي المشكلة والحل (:211, :383, :1053)؛ لكن `--font-sans` خاطئ (E4) |
| `frontend-design` — «أنفق جرأتك في مكان واحد» | مُتَّبع | §17 يمنح شاشة الدخول لحظة واحدة ويُسكت البقية |
| `craft-floor → States` | مُتَّبع | خمس حالات في كل قسم (انظر §5) |
| `craft-floor → Browser surfaces` | **غائب** | انظر §5 |
| Booleans/attrs بتقنية صحيحة | **مُخِلّ** | `inert` (E13)، `aria-keyshortcuts` بلا radiogroup (E11)، `role=alert` مقابل status (E12) |

---

## 7. هل معايير القبول قابلة للقياس؟

| النوع | أمثلة | الحكم |
|---|---|---|
| قابلة للقياس فعلاً | `grep -n "style={{" Cards.tsx → 0`؛ `grep -rn "reaction-chip" → 0`؛ قياس 480/560px عبر `audit-product.mjs`؛ Tab×n+1 + Escape؛ ±2px عرض الزر؛ 0 حركة عند فتح محادثة و1 عند الإرسال | ممتاز — هذه هي «alt evidence over assumptions» |
| قابلة للقياس لكنها تحتاج بوابة غير موجودة | `npm run test:contrast` (:1116)؛ `audit-keyboard.mjs` (:676, :854, :860) | **غير قابلة للتنفيذ الآن**؛ مخططة في Stage 0/E18 |
| غير قابلة للقياس | «Title is the only 28px text in the product» (:1058)؛ «Copy success announced exactly once» (:410)؛ «Every mutation announces exactly once» (:916)؛ «nothing on screen is a lie» (:1126)؛ «survives 1.5× line-height» (:619 — قابل عبر injected CSS لكن بلا سكربت حافظ) | تحتاج سكربت/أداة أو صياغة أدق |
| خاطئة رياضياً | `grep -c "letter-spacing: [0-9]"` → 1 (:619)؛ أطوال الأسطر (:48-51)؛ عدد 3.29:1/etc. لم يُعَد حسابها هنا | انظر E17 — لا تُستخدم كما هي |

**توصية:** أرفق كل معيار بـ «الأداة + الأمر + القيمة المتوقعة + الحالة على 6fa473d (fail/pass)»، على غرار ما فعلته `IMPROVEMENT_ROADMAP.md:54-57` — هذه هي أفضل ممارسة في الملفات المرافقة، وقد غابت عن COMPONENT_FIXES.

---

## 8. توصيات الأولوية

**P0 — قبل أي تنفيذ:**
1. صحّح E1 (احذف/أعد صياغة القسم 18)، E2 (`role="alert"` موجود + `.composer-area`)، E3 (`cards.css:34` موجودة). هذه الأخطاء الثلاثة تُبطل الثقة في «الحالة الحالية».

**P1 — قبل اعتماد المقتطفات:**
2. استبدل `--font-sans` بـ `--font-stack` في 12 موضعاً، و`--color-bg-secondary` بـ `--color-bg-tertiary`، وأضف `--text-xl` إلى كتلة §0 أو استخدم `--text-lg`.
3. نفّذ `composer.fill` أو بدّله； أضف `.chip` أو استخدم `.cat-pill`؛ وحّد `__name/__line` مع `__title/__sub`.
4. اجعل `ConfirmButton` حقيقياً في §2، و`role="radiogroup"` حقيقياً في §3، و`role="alert"` حقيقياً في §14.
5. وحّد قائمة حوارات §13 مع `IMPROVEMENT_ROADMAP.md:57` وصحّح `inert` وdependency الـ hook.

**P2 — قبل إعلان الاكتمال:**
6. أضف صفوف hover/focus/active/disabled للأقسام 7، 10، 11، 12، 15، 17، 18، 19 (انسخ جدول §16).
7. أضف بند «browser surfaces» وبند «لحظة حركة واحدة» إلى checklist §20.
8. أعد كتابة Acceptance ببوابات موجودة أو بصيغة «بعد Stage 0»، وصحّح الأرقام في E17 والتناقض في E19.

**P3 — تحسينات:**
9. أضف أقساماً للمكوّنات الناقصة في §4 (ابدأ بـ SearchModal، ComputerViewer، `.cite-chip`، `.cat-pill`، Switch، حقول `.text-input`).
10. استبدل الـ hex الصريح في المقترحات بـ tokens/color-mix لتتوافق مع checklist #7.

---

## 9. الخلاصة المطلوبة

- **مطابق:** 0
- **يحتاج تعديل:** 16
- **خاطئ:** 3 (الأقسام 3، 6، 18)
- **أهم 3 أخطاء:** (1) قسم 18 يصف مكوّناً غير موجود بأصناف متخيّلة؛ (2) قسم 6 يدّعي غياب `role="alert"` وهو موجود في `Composer.tsx:152` ويستخدم selector خاطئاً؛ (3) قسم 3 يبني إصلاحه على أن الإجابة المختارة غير مقروءة بينما `cards.css:34` يحفظ تباينها أصلاً.
- **ما أُنجز فعلاً:** قرأت المهارات والمجلدات المطلوبة، وقرأت التقرير كاملاً، وتحققت من كل قسم مقابل الكود (`Cards.tsx`, `cards.css`, `tokens.css`, `base.css`, `chat.css`, `content.css`, `config.css`, `shell.css`, `details.css`, `modals.css`, `ui.tsx`, `Modal.tsx`, `AttachmentPreview.tsx`, `DetailsPanel.tsx`, `Composer.tsx`, `Transcript.tsx`, `Sidebar.tsx`, `BotSettingsModal.tsx`, `AppSettings.tsx`, `colors.ts`, `main.tsx`, بوابات السكربتات، وخارطة الطريق)، وكتبت هذا الملف وحده.
- **ما لم أستطع فعله / لم أفعله:** لم أشغّل متصفحاً أو سكربتات UI (بما في ذلك `audit-product.mjs`) لأن التكليف منع build طويلاً وتثبيت حزم؛ لم أحسب نسب التباين بنفسي (اعتمدتُ الأرقام المعلَنة في المستندات المرافقة ووسمتُ ما لم أتحقق منه حسابياً)； لم أ reading محتوى `docs/DESIGN_AUDIT.md` كاملاً (93KB) بل استخدمتُ الإشارات المحددة التي استشهد بها التقرير، وهذا مُعلَن هنا. لم يحدث أي تعديل لملف آخر.
