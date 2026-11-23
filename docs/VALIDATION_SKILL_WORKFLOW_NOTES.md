# تحقق نقدي من `SKILL_WORKFLOW_NOTES.md`

**الموضوع:** مراجعة منهجية لملف `docs/SKILL_WORKFLOW_NOTES.md` في مشروع `anu-ai` (@ `6fa473d`) مقابل مهارات `frontend-design` و`impeccable`.
**المنهج:** `frontend-design` + `impeccable` (الإصدار `4.10.0`)، مع قراءة جدول الأوامر و`command-metadata.json` ومراجع الأوامر ومستندات المشروع.
**التاريخ:** 2026-11-23 · **الناتج:** هذا الملف فقط؛ لم يُعدّل أي ملف آخر، ولا يوجد commit أو push أو build أو وكيل فرعي.

---

## 0. نطاق القراءة (بصراحة)

- **قرأت كاملاً:** `COMPARISON.md`؛ `frontend-design/SKILL.md` (71 سطراً)؛ `impeccable/SKILL.md` المثبّت و`skill/SKILL.src.md`؛ `scripts/command-metadata.json`؛ `README.md` و`DESIGN.md` و`CLAUDE.md` و`AGENTS.md` و`PRODUCT.md` للاستنساخ؛ ومراجع `craft-floor` و`hooks` و`critique` و`critique-rubric` و`audit` و`harden` و`init` و`document` و`shape` و`polish` و`routing` و`live` و`generate` و`new-work` و`mode-operate` و`mode-persuade` و`mode-read` و`craft`؛ و`docs/HARNESSES.md` و`docs/PLAN-REVIEW.md` و`docs/STYLE.md` و`docs/CLI-CONTRACT.md`.
- **تحققت من التماثل:** مجلد `reference/` المثبّت هو النسخة المُحلّلة من `skill/reference/` (الفرق فقط في العناصر النائبة `{{...}}` وتعليقات `<!-- rule:... -->`)، لذا قراءة أحدهما تغني عن الآخر.
- **لم أقرأ سطراً بسطر:** بقية ملفات `docs/` الهندسية (`ENGINE.md`, `DEVELOP.md`, `COMP-*`, signing, `PORTING-GUIDE`, `RUNTIME-ENV`, ADR… ) وبقية المراجع الطويلة (`new-work-world`, `new-work-comp`, `component-review`, `visualize`, `degraded/*`, `doctor`, `foundations`, `ios`, `android`, `adapt*`, `animate`, `bolder`, `clarify`, `colorize`, `delight`, `distill`, `extract`, `layout`, `onboard`, `operate`, `optimize`, `overdrive`, `quieter`, `region-map`, `typeset`, `live-setup`, `audit.native`). هذه ملفات تنفيذ/محرك ولا تمسّ الحكم أدناه؛ لكن لا أدّعي أنني قرأت كل سطر منها.

---

## 1. الحكم الإجمالي

**التقرير جيد في جوهره، لكنه ليس دقيقاً في التفاصيل التي يدّعي التحقّق منها.** هو أداة توثيق ممتازة من حيث ترتيب الأفكار (mode أولاً، قياس لا رأي، شدة حسب الأثر، حالات متعددة، anti-slop كقائمة، رفض إعادة التصميم، الاعتراف بغياب العرض)، وأرقامه الداخلية عن التقرير المرافق صحيحة تماماً. لكنه يحتوي على **19 خطأً/قصوراً قابلاً للتحقق**: 6 في الأوامر وأسمائها، 5 في نسب المصادر، 2 في شكل بذري `PRODUCT.md`/`DESIGN.md`، 4 في القيود وقابلية التطبيق، و2 إغفالات منهجية. أهم ثلاثة: `context` و`hooks` ليسا أمرَي تصميم، والخطاف غير متاح في OpenCode أصلاً؛ نسبة "بطاقة 8 صفوف × /20" إلى `critique-rubric.md` غير صحيحة؛ بذرا `PRODUCT.md`/`DESIGN.md` لا يطابقان الصيغة التي تفرضها المهارة (وتحديداً: الـ modes لا تُكتب في `PRODUCT.md`).

ما **صحّ** ويستحق التثبيت:

- عدّ الأوامر الـ24 بأسمائها في جدول `SKILL.md` و`README.md` (و`craft` هو فعلاً alias مهمل).
- المبادئ الأربعة: `brief wins`، `refinement preserves; redesign replaces`، `visual authority is evidence`، اختيار الـ mode من السطح لا من المنتج.
- الأرقام: `DESIGN_AUDIT.md` يحتوي فعلاً 3 P0 + 12 P1 + 14 P2 + 7 P3 = 36 findingاً، وبطاقة 8 أبعاد × /20 = 97/160 (تحقّقتُ من العناوين `P0-01..P3-07` والجدول في السطر 83).
- عيوب البوابتين في §3 صحيحة حرفياً: `audit-product.mjs:19,182` يقيس `document.documentElement.scrollWidth`، و`shell.css:2` فيه `.app { overflow: hidden }`، ومُحدّد اللمس في `audit-product.mjs:171` هو `.sidebar__controls button, .account__btn` فقط.
- حكم "لم يُعرض في المتصفح" صادق، وهو فعلاً أكبر دين منهجي.

---

## 2. تصحيحات الأوامر والأسماء

جدول `SKILL.md` (و`command-metadata.json`) يحتوي 24 أمراً بالأسماء: `craft, shape, init, document, extract, critique, audit, polish, bolder, quieter, distill, harden, onboard, animate, colorize, typeset, layout, delight, overdrive, clarify, adapt, optimize, live, generate`. من الأوامر الـ13 في §4، **11 موجودة بأسمائها الصحيحة** (`init, document, shape, critique, audit, clarify, adapt, polish, harden, live, generate`) و**اثنان ليسا من الـ24** (`context`, `hooks`). الأسماء نفسها مكتوبة بشكل صحيح؛ المشكلة في التصنيف والصيغة والترتيب والمنطق.

| # | ما جاء في التقرير | الحكم | التصحيح |
|---|---|---|---|
| E1 | `/impeccable context --target ...` (الخطوة 3) | **خطأ** | `context` ليس أمراً من الـ24 ولا يوجد في `command-metadata.json`؛ هو **verb للمُشغّل** يُشغّل مرة لكل جلسة عبر `<skill-base-dir>/scripts/impeccable context --target <path>` (Setup step 1 في `SKILL.md:22`). كتابته `/impeccable context` غير صالحة كأمر slash. علاوة على ذلك `SKILL.md:83` يقول صراحة: بعد أن يكتب `init` ملف `PRODUCT.md` **لا تُعد تشغيل `context`** — فالخطوة 3 بعد الخطوة 1 زائدة. |
| E2 | `/impeccable hooks on` (الخطوة 13) مع "Detector findings on every UI file edit" | **خطأ مزدوج** | `hooks` بأمر `on/off/status/...` **أداة مساعدة** على نمط `pin`/`doctor`/`foundations` (`SKILL.md:87-91`؛ `CLAUDE.md:87` تنص أن `doctor` لا يُحسب ضمن الـ24 ويتبع نمط `hooks` و`pin`)، وليس أمر تصميم. والأسوأ: **OpenCode لا يدعم خطافاً أصلاً** (`docs/HARNESSES.md:87`: "All other harnesses — No / No"; `reference/hooks.md:17` تسرد الثمانية Harnesses المدعومة ولا بينها OpenCode). النتيجة المتوقعة في جدول التقرير مستحيلة في هذه البيئة. |
| E3 | `/impeccable generate 3 "approval card action grouping"` — "Only if `live` is unavailable" | **خطأ منطقي** | `generate.md:3,7` يسمّيه "the fast lane **into live mode**": هو يقلع نفس تراكب المتصفح الحيّ ويحتاج خادم dev ومتصفحاً، تماماً كـ `live`. ليس بديلاً عن تعذّر `live`؛ إن تعذّر `live` تعذّر `generate` كذلك. كما أن توقيعه `[n] [action] [element]`؛ والعبارة المقترحة لا تحمل كلمة اتجاه من مفردات `generate.md:20-33`، فالواجب وفق السطر 34 أن يُسأل الاتجاه أولاً. |
| E4 | `/impeccable live apps/web/src/components/cards/Cards.tsx` | **ملاحظة تصحيحية** | جدول الأوامر يعرّف `live` بلا `[target]`؛ و`live.md:13` ي documented الصيغة كخيار `--target <path>` لأمر الإقلاع. استخدم `--target` لا positioned arg. |
| E5 | `/impeccable adapt --target ...` و`/impeccable harden --target ...` (8 و10) | **عدم اتساق** | `argumentHint` في `command-metadata.json` لهذين الأمرين هو `[target]` (موضعي)، و`--target` هو خيار `context` (Setup) و`live` (boot)، لا أوامر التصميم العامة. عُدّل إلى صيغة موحّدة. |
| E6 | "13 is a standing guard, best enabled right after `init`" بينما الجدول يضعه أخيراً؛ و"commands 1–3 are setup" مع `context` بعد `init` | **تناقض داخلي** | إمّا أن تُقدَّم `hooks` مباشرة بعد `init` (وهو ما تقوله الملاحظة)، وإمّا أن تُوضَع في نهاية الجدول وتُشطب العبارة. ولا يجوز أن يلي `init` تشغيل `context` (انظر E1). |
| E7 | "**Do not run `craft`** — deprecated alias" | **صحيح** | `SKILL.md:50,81` و`craft.md` يؤكدان ذلك حرفياً. يُبقى كما هو. |

**ترتيب مقترح مصحّح:** (0) `impeccable context` عبر مسار المُشغّل إن لزم قبل `init`؛ (1) `init`؛ (2) `document`؛ (3) `hooks status` ثم `impeccable detect` يدوياً في OpenCode (انظر E15)؛ (4) `shape`؛ (5) `critique`؛ (6) `audit`؛ (7) `clarify`؛ (8) `adapt`؛ (9) `polish`؛ (10) `harden`؛ (11) `live`/`generate` بصيغتهما الصحيحة؛ مع إدراج `shot` و`detect` كخطوات تحقّق (E19).

---

## 3. أخطاء وصف المصادر ("مساهمات المصادر")

| # | الادعاء في التقرير | الوقائع | الحكم |
|---|---|---|---|
| E8 | "reference/critique-rubric.md — الأبعاد التي أصبحت بطاقة 8 صفوف × /20 في `DESIGN_AUDIT.md` §1" | `critique-rubric.md` يحتوي: قائمة **8 عناصر** للحمل المعرفي (تُعدّ الإخفاقات لا تُوزن /20)، و**10 قواعد نيلسن** تُقيّم **0–4**، و**5 شخصيات**. `critique.md:119-139,302-314` يعطي المجموع **/40** (أو /32 عند n/a). أما **/20** فهو مجموع **5 أبعاد** في `audit.md:77-86`. البطاقة 8×/20 = /160 هي **اجتهاد خاص بهذا التقرير**، لا رُبطة من impeccable. | **خطأ جوهري في النسبة** |
| E9 | "`reference/audit.md` — سُلّم P0–P3" | صحيح جزئياً: السُلّم موجود في `audit.md:99-103` **و**في `critique.md:318-329` (وهناك يُستخدم في التقرير). لكن التقرير في §2.3 says "P0 = core task **or AA conformance fails**" ويُصنّف التباين/التركيز/الحوار كـ P0، بينما `audit.md:101` يضع "WCAG AA violation" صراحة تحت **P1**، و`critique.md:325` يعرّف P1 بـ "significant difficulty". إذن ادّعاء "طبّقنا السُلّم بصرامة" غير متسق مع التصنيم الفعلي (وإن كان الدفاع عنه ممكناً: عدم الرؤية يمنع إتمام المهمة). | **خطأ في النسبة + تناقض منهجي** |
| E10 | "`harden.md` + `craft-floor.md` يطلبان الحكم في default/loading/empty/error/success" | `craft-floor.md:14` تقول حرفياً: **hover, disabled, loading, error, empty**. `polish.md:42` تقول: loading, empty, error, success, disabled, permission (6). `shape.md:30` تسرد 8 حالات. "الخمس حالات" صيغة التقرير الخاصة، ليست نصّ المرجع. | **خطأ نقل** |
| E11 | §1.3.2 و`DESIGN_AUDIT.md` §10: كل الـ14 "tell" منسوبة إلى `frontend-design` | الموجود فعلاً في `frontend-design/SKILL.md`: cream+serif+terracotta (سطر 39)، near-black+neon (40)، card kit + gradient washes (42)، ALL-CAPS eyebrow / middle dots / em-dash labels / `→` / mono labels (43). **غير موجود فيه:** "emoji as icon" (هو من `craft-floor.md:40`)، "gradient text" (من `craft-floor.md:33`)، "Inter as default" (من `README.md:25` لـ impeccable)، و"fake screenshots" و"9999px" و"centred everything" و"placeholder-as-label" و"lorem metrics" و"generic hero on a tool" (اجتهاد عام؛ frontend-design يتكلّم فقط عن خطأ "big number + small label + gradient accent" وعن خطر placeholder copy في السطر 34). | **خطأ نسب واسع** |
| E12 | "السطر الحاسم في COMPARISON.md: impeccable يقرر ماذا نبني **ويتحقق منه**، frontend-design طبقة ذوق" | `COMPARISON.md:39` يقول حرفياً: "الأول يقرر ماذا نبني، والثاني يضمن كيف نبنيه ونتحقق منه". حكم التقرير (النسبة للتحقق إلى impeccable) **أصح تقنياً** — لأن impeccable يملك `critique`/`audit`/`detect`/`shot` — لكنه **ليس ما تقوله المقارنة**، فلا يجوز وصفه بـ "السطر الحاسم" كاقتباس. | **اقتباس خاطئ** |
| E13 | "`reference/routing.md` استُخدم لاختيار أوامر §4" | `routing.md` يعرض قائمة الـ24 commands فقط؛ لا `context` ولا `hooks` فيها. خطوتا 3 و13 لم تُشتقّا منه. | **ادعاء مبالغ فيه** |

**ما صحّ في المصادر:** أن impeccable "يُهيكل التدقيق" وfrontend-design "يمنع الافتراضي" فكرة سليمة عملياً (وإن احتاجت تصحيح E12)؛ وأن 62 قاعدة حتمية بلا LLM صحيح (`README.md:29`)؛ وأن frontend-design 71 سطراً بلا تبعيات صحيح؛ وأن impeccable "بدأ من frontend-design" صحيح (`README.md:248`).

---

## 4. بذرا `PRODUCT.md` و`DESIGN.md` غير مطابقين للصيغة

| # | البذرة المقترحة | ما تفرضه المهارة | الحكم |
|---|---|---|---|
| E14 | `PRODUCT.md` كقائمة نقاط بعناوين عريضة: "What it is / Who / Truth constraints / **Surfaces and modes** / What success looks like"، بلا `## Platform` وبلا ختم | `init.md:62-100` يعطي قالباً إلزامياً: `# Product` + `<!-- impeccable:product-schema 1 -->` + `## Platform` (القيمة المجردة `web`/`ios`/…)+ `## Users` + `## Product Purpose` + `## Positioning` + `## Operating Context` + `## Capabilities and Constraints` + `## Brand Commitments` + `## Evidence on Hand` + `## Product Principles` + `## Accessibility & Inclusion`. **والأخطر:** `init.md:54` يضع "visitor mode ... or other surface strategy" صراحة تحت **"What does not belong here"**، و`CLAUDE.md:42-44` يؤكد أن الـ mode لا يُخزّن في PRODUCT.md بل في `.impeccable/surfaces/*.md` فقط. | **خطأ جوهري**: البذرة تحتوي على ما يمنعه القالب وتفتقد ختم المخطط وحقل `Platform`. |
| E15 | `DESIGN.md` كقائمة نقاط: World / Colour / Type / Shape / Motion / Direction / Hard rules | `document.md:3,9-41,51-62` يفرض صيغة **Google DESIGN.md**: frontmatter YAML ب توكينز قابلة للقراءة آلياً (`colors`, `typography`, `rounded`, `spacing`, `components` مع مراجع `{path.to.token}`) يليها حتى 8 أقسام بترتيب ثابت: `Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Components, Do's and Don'ts`. البذرة بلا frontmatter وبعناوين غير canon (`World`, `Direction`, `Hard rules`) وتفتقد `## Layout`. قيم الـ hex مقبولة (`document.md:46`)، لكن الشكل لا يجعل الملف متوافقاً مع `document`/الـ detector. | **خطأ جوهري في الشكل** |

> مُلاحظة إضافية: §5 تقول "If `/impeccable init` and `document` are not run, these are the facts the next session needs anyway." هذا صحيح كـ *ملاحظات وقائع*، لكن يجب ألا تُسمّى "بذرة `PRODUCT.md`/`DESIGN.md`" ما لم تُعاد بصيغة المهارة؛ و`init.md:33` يحذّر من اختلاق حقائق في جلسة بلا مُجيب — يجب وسم الوقائع المستنتجة صراحةً.

---

## 5. القيود: ما صحّ، وما فات التقرير

### 5.1 ما صحّ

- **غياب العرض في المتصفح:** صحيح ومُعترف به بصراحة في §0.2 و§2.7 و§7.1. `critique.md:12` تشترط فحص المتصفح عند توفره؛ و`craft-floor.md:7` تشترط `impeccable shot`. الدين حقيقي.
- **عدم تشغيل الكاشف:** صحيح (`docs/` لا يحتوي `.impeccable/`، وgit status يُظهر 4 ملفات docs غير متتبّعة فقط).
- **ملفات المستخدم غير المتتبّعة:** صحيح حسب `HANDOFF.md` و`AGENTS.md:54`.
- **`test:ui` و`test:audit` موجودة فعلاً** في `package.json`، ووصف بوابات المشروع في §3 دقيق كما تحقّقتُ أعلاه.

### 5.2 أخطاء في القيود

| # | الادعاء | التصحيح |
|---|---|---|
| E16 | §4: `npx impeccable install # skill + commands + detector hook` والخطوة 13 تفترض خطافاً بعد تثبيته | `npx impeccable install` "يعرض الخطاف حيث يدعم Harness ذلك" (`README.md:119`)، و**OpenCode غير مدعوم** (`HARNESSES.md:87`, `hooks.md:17`). حتى النسخ اليدوي في `COMPARISON.md:56` يقول إن الخطاف يحتاج `npx install`، لكن حتى `npx install` لن يثبّت خطافاً لـ OpenCode. البديل الصحيح وفق `hooks.md:9`: يُصدر `impeccable context` توجيهاً واحداً `MANUAL_DETECTOR_REQUIRED` يطلب تشغيل `impeccable detect` مرة واحدة في نهاية الجلسة. |
| E17 | §7.3: الكاشف "would have flagged the `0.5px` borders and the hex literals automatically" | غير دقيق: سجل الـ62 قاعدة في `docs/CLI-CONTRACT.md:328` لا يحتوي قاعدة لـ `0.5px` borders (أقربها `gpt-thin-border-wide-shadow`/`hard-offset-shadow`، وكلاهما مختلف). وقاعدة `design-system-color` (الـhex المُقنّن) تحتاج `DESIGN.md` للمقارنة، وANU لا يملكه. هذه النتائج جاءت من التدقيق اليدوي، لا من الكاشف. |
| E18 | §1.4/§7 لا يذكران قيد **`AGENTS.md` الحاكم** على خطة الأوامر | `AGENTS.md:5-8,54` يمنع أي تغيير بصري من تلقاء الوكيل ويشترط طلباً صريحاً **وموافقة صريحة على النطاق** قبل التنفيذ، ويُغلق `apps/web/src/styles` خصوصاً. أوامر مثل `polish`/`harden`/`adapt`/`clarify`/`live`/`generate` **تُحرّر المصدر**؛ إدراجها كـ "طلبات حقيقية تُشغّل بالترتيب" يتعارض مع هذه القاعدة إن نُفّذت آلياً. `critique`/`audit` آمنان نسبياً، لكن `critique` يكتب snapshotاً و`init`/`document`/`hooks on` تكتب ملفات `.impeccable/` و`PRODUCT.md`/`DESIGN.md`. يجب إضافة سطر "موافقة نطاق صريحة مطلوبة قبل أي أمر مُعدِّل". |
| E19 | §4 لا يتضمّن `detect` ولا `shot` رغم أن §7 يعترف بغيابهما | **إغفال منهجي**: خطة "الخطوة التالية" لا تُعالج الدَينين اللذين اعترف بهما التقرير. المطلوب: `impeccable detect --json <targets>` (أو `npx impeccable detect --json apps/web`) و`impeccable shot <page>` عند 375/768/1440، وكلاهما في Stage 0 قبل أي تعديل. كما فات `extract` (بخصوص تدقيق التوكينز في §6.1) و`new-work` (مبرر استبعاده، لكن يُذكر صراحةً لسبب "refinement not redesign"). |

### 5.3 قيود إضافية كان ينبغي ذكرها

- `critique.md:7-16,41-44` يفرض تقييمَين **A وB عبر وكيلين فرعيين معزولين**، ويجب إصدار راية `⚠️ DEGRADED: single-context (...)` إن جرى inline، والسؤال يجب أن يكون **آخر** شيء في الرد. التقرير لم يذكر شيئاً من هذا، رغم أن تدقيقه الفعلي كان read-only بلا متصفح — أي أن `/impeccable critique` الحقيقي في هذه الحالة سيكون degraded ويلزمه إعلان.
- `live`/`generate` **web-only** وتحتاج خادم dev (`live.md:5`)؛ المشروع يوفّره عبر `npm run dev:web`، وهذا يُذكر كPoints إيجابية لا كعائق.
- `document` لا يُعيد كتابة `DESIGN.md` بصمت بل يسأل (refresh/overwrite/merge — `document.md:71`)، و§4.2 يفترض "تcompare then fix drift" كأنه تلقائي.
- `impeccable` **مثبّت فعلاً بشكل عام** في هذه البيئة على `~/.config/opencode/skills/impeccable/`؛ عبارة §4 "not installed in this repo" صحيحة عن *المشروع* لكنها تُوهم بعدم توفر المهارة في الجلسة القادمة. ول命令 slash يلزم `.opencode/commands/impeccable.md` (كما في `COMPARISON.md:177`).

---

## 6. قابلية المنهجية على `anu-ai`

**قابلة للتطبيق مع تحفّظات:** المشروع تطبيق React + Vite + Zustand (`AGENTS.md:55`, `package.json`)، به `npm run dev:web` و`test:ui` و`test:audit`، وكل ملفات JavaScript/TSX وCSS تقع تحت نطاق الكاشف. تقسيم الـ modes على الشاشات (Operate للقوائم والمحادثة، Persuade لتسجيل الدخول، Read لمعاينة المرفقات، Experience لعارض الحاسوب/المكالمة) يتفق مع تعريف `SKILL.md:39-42` ("اختر من السطح لا من المنتج"). منهج "القياس لا الرأي" يخدم المشروع تحديداً لأن `tokens.css` يحتوي قيمًا حسابية قابلة لإعادة التحقق، وهو ما فعل التقرير فعلاً في §0.3.

لكن ثلاث نقاط تُقيّد التنفيذ العملي:

1. **الحاكِم الأعلى هو `AGENTS.md` لا المهارة.** أي أمر مُعدِّل يخضع لموافقة نطاق صريحة (E18).
2. **لا خطاف في OpenCode** (E16)، فانضباط الكاشف يجب أن يكون يدوياً/مُجدولاً في Stage 0 بدل الاعتماد على "الفشل الفوري عند التعديل".
3. **`critique` و`audit` على ملفات `.tsx` يُعطيان نتائج regex-only** (`CLI-CONTRACT.md:258`)، أي أن "النتائج النظيفة" ليست تأكيداً بصرياً؛ وهذا يبرّر.StringStage 0 بدل أن يُقرأ كـ green.

---

## 7. إضافات مقترحة (لا تُحسب أخطاءً)

1. أضف قسماً قصيراً "**كيف يُشغّل الكاشف يدوياً في OpenCode**": `impeccable detect --json apps/web` + `impeccable detect http://localhost:5173 --viewport 375x844`، مع تفسير أن exit 2 = findings و1 = تعذّر مسح (`CLI-CONTRACT.md:185-193`).
2. أعد صياغة §5 بقالبَي `init.md` و`document.md` فعلياً (أضف `## Platform: web` وختم `product-schema 1`؛ وحوّل DESIGN.md إلى frontmatter + الأقسام الثمانية)، مع وسم الوقائع المستنتجة.
3. أضف عمود "Source" في §1 يربط كل ادعاء بملف وسطر، وصحّح E8–E13 حتى يبقى التقرير قابلاً لإعادة التحقق.
4. أدرج في §4命令 `detect` و`shot` و`extract`، واذكر صراحةً سبب استبعاد `craft` و`new-work`.
5. أضف سطر حوكمة: "كل أمر يُعدّل UI يتطلب طلباً صريحاً وموافقة على النطاق وفق `AGENTS.md`؛ الأوامر ذات القراءة فقط (`critique`, `audit`, `detect`, `shot`) هي الوحيدة المسموح بها دون موافقة جديدة".

---

## 8. الخلاصة

`SKILL_WORKFLOW_NOTES.md` وثيقة منهجية قيّمة، صحيحة في حكمها العام وفي أرقامها عن `DESIGN_AUDIT.md`، لكنها **تخلط بين ما قرأته وما استنتجته**: تنسب بطاقة تقييم من اختراعها إلى `critique-rubric.md`، وتنسب قوائم anti-slop الخاصة بـ impeccable إلى `frontend-design`، وتقدّم بذرتي ملفّين لا تلبيان صيغة المهارة، وتتعامل مع خطاف لا يوجد في OpenCode، وتضع في خطة التنفيذ أوامر غير صالحة (`context` كـ slash، `generate` كبديل لـ `live`) وتغفل الكاشف والعرض اللذين اعترفت بغيابهما.

**عدد الأخطاء التي وجدتها: 19** (6 أوامر/أسماء، 5 مصادر، 2 بذور، 4 قيود/تطبيق، 2 إغفالات).

**أهم 3 تصحيحات:**
1. `context` ليس أمراً من الـ24 بل verb للمُشغّل، ولا يُعاد تشغيله بعد `init`؛ و`hooks` أداة مساعدة **بلا خطاف في OpenCode أصلاً** — استبدلا الخطوة 13 بتشغيل `impeccable detect` يدوياً.
2. بطاقة "8 صفوف × /20" ليست من `critique-rubric.md` (ذاك: 8 عناصر حمل معرفي + 10 قواعد /40 + 5 شخصيات؛ و/20 تعود لـ `audit.md`)؛ وقائمة الـ slop منسوبة جزئياً لغير `frontend-design` (emoji/gradient من `craft-floor`، Inter من `README`).
3. بذرا `PRODUCT.md`/`DESIGN.md` غير صالحين: أضف `## Platform: web` وختم `<!-- impeccable:product-schema 1 -->`، وانقل الـ modes إلى `.impeccable/surfaces/` (ممنوعة في PRODUCT.md)، واكتب DESIGN.md بـ frontmatter توكينز + الأقسام الثمانية canonical.

*ملاحظة ختامية: هذا الملف هو الآن خامس ملف في `docs/`؛ لم يمسّ أي ملف آخر، ولم يُنفَّذ أي commit أو push أو build أو وكيل فرعي.*
