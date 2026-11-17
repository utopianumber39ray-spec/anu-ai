# بوابات قبول ANU

النطاق الحالي: باك إند ANU وواجهة React العربية المربوطة به، بشخصيات SVG العشر كاملة الأجسام وتعابير `REFERENCE_AVATARS`. لا متصفح داخلي ولا مكتبة جهاز الوكيل في البروفايل ولا قائمة `Steps`. الجدولة يطلبها المستخدم من الوكيل في المحادثة وتُتابع في «النشاط» وصفحة المهام، والمحادثات مدمجة أسفل «النشاط» والإعدادات نافذة مستقلة. تفاعلات الإيموجي من الوكيل فقط. الحاسوب اختياري ومشاهدته فقط ويحتاج متغيري البيئة الخاصين به؛ لا يُعد اختبار الواجهة أو RFB إثباتاً لخدمة صوت خارجية أو آلة افتراضية سحابية أو تحكم في نظام الهاتف غير مهيأة.

- [x] G1: فحص الأنواع واختبارات الباك إند والعقود المشتركة ينجح.
  CHECK: `npm run typecheck && npm test`
  EXPECT: `ANU_SERVER_TESTS_VERIFIED`

- [x] G2: بناء الباك إند وواجهة React للإنتاج ينجح بعد التعديلات الحالية.
  CHECK: `npm run build`
  EXPECT: `ANU_BUILD_VERIFIED`

- [x] G3: رحلة API الأصلية عبر HTTP تنجح بعد التعديلات الحالية.
  CHECK: `npm run test:e2e`
  EXPECT: `ANU_E2E_VERIFIED`

- [x] G4: جلسة الواجهة وإنشاء بوت بوظيفته وحفظ المحادثات والردود ورفع المرفقات وتنزيلها وعزل المستخدمين تنجح.
  CHECK: `npm run test:web-api`
  EXPECT: `ANU_WEB_API_VERIFIED`

- [x] G5: نطاق تعديل الواجهة مطابق للطلبات المصرح بها وبصمة CSS محدثة.
  CHECK: `node --import tsx scripts/verify-frontend-scope.mjs`
  EXPECT: `ANU_FRONTEND_SCOPE_VERIFIED`

- [x] G6: سياسة `AGENTS.md` تمنع تغيير الواجهة دون طلب وموافقة وتناسق كلي.
  CHECK: `node scripts/verify-agent-policy.mjs`
  EXPECT: `ANU_AGENT_POLICY_VERIFIED`

- [x] G7: الواجهة تعمل على الهاتف واللوحي والحاسوب والوضع الداكن و`?view=mobile` دون تمرير أفقي أو أخطاء Console غير متوقعة، والرسائل العربية الطويلة والمحرر لا يتداخلان.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui`
  EXPECT: `ANU_UI_VERIFIED`

- [x] G8: الروابط والملفات والمجلدات تظهر بمراجع مضمنة وأيقونات مناسبة، بما فيها Markdown وRuby، وتفتح الملفات والصور والنصوص للمعاينة مع التنزيل والتوسيع واستعادة التركيز.
  CHECK: `node --import tsx scripts/verify-references.ts && CHROME_BIN=/usr/bin/chromium npm run test:ui`
  EXPECT: `ANU_REFERENCES_VERIFIED` و`ANU_UI_VERIFIED`

- [x] G9: أداة جدولة الوكيل تحفظ الموعد التالي وتنفذ المهام مرة واحدة وساعوياً ودورياً مع عزل المستخدمين، ولا يوجد مسار ويب لإنشاء جدولة يدوياً، ولا يُقبل تأكيد موعد دون نجاح الأداة.
  CHECK: `npm test`
  EXPECT: `ANU_SERVER_TESTS_VERIFIED`

- [x] G10: البروفايل بلا تبويبات؛ المحادثات مدمجة في النشاط، القلم يسار الوجه يفتح الإعدادات المستقلة، وعارض الحاسوب متجاوب، ولا متصفح داخلي أو مكتبة أو `Steps`، والفقاعة غير مفعلة افتراضياً.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui`
  EXPECT: `ANU_UI_VERIFIED`

- [x] G11: لا يوجد نموذج جدولة يدوي في البروفايل أو صفحة المهام، بينما تنشئ أداة الوكيل الجدولة وتعرضها القائمتان مع نشاط المهام والأهداف عبر الباك إند.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui && npm run test:web-api && npm test`
  EXPECT: `ANU_UI_VERIFIED` و`ANU_WEB_API_VERIFIED` و`ANU_SERVER_TESTS_VERIFIED`

- [x] G12: شخصيات Frostlings العشر المُتتبّعة من الصورة المرجعية (10 أجسام × 9 تعابير = 90 وجهاً) هي المجموعة النشطة في كل مواضع الظهور، وبياناتها مطابقة بايتاً لملفات SVG المحلية، ولا تبقى أشكال الأجسام الهندسية القديمة المولّدة، والحركات تحترم تقليل الحركة.
  CHECK: `node apps/web/scripts/gen-frostlings.mjs && node --import tsx apps/web/scripts/verify-avatar-variants.mjs && node --import tsx apps/web/scripts/verify-avatar-visual.mjs`
  EXPECT: `FROSTLINGS_GENERATED` و`AVATAR_VARIANTS_VERIFIED` و`AVATAR_VISUAL_VERIFIED` مع فحص صورة المصفوفة `/tmp/opencode/avatar-visual-proof.png`.

- [x] G13: المرفقات الثنائية الناتجة عن الوكيل تصل برسالته ويحافظ تنزيلها على البايتات نفسها.
  CHECK: `npm run test:web-api`
  EXPECT: `ANU_WEB_API_VERIFIED`

- [x] G14: صفحة مكالمة المتصفح الكاملة ترسل العبارة إلى الوكيل وتستلم الرد وتنطقه، ويعمل الكتم والإنهاء والتنظيف؛ المتصفح غير الداعم يرى خطأ صادقاً. محاكاة SpeechRecognition وspeechSynthesis في الاختبار ليست إثباتاً لميكروفون بشري.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui`
  EXPECT: `ANU_UI_VERIFIED`

- [x] G15: خادم الإنتاج والنفق يستجيبان عبر `/health` محلياً وعبر HTTPS، مع إبقاء النفق يعمل للتجربة.
  CHECK: طلبا HTTP فعليان إلى `/health` بعد تشغيل البناء النهائي والنفق.
  EXPECT: استجابة JSON صحية في المسارين مع اسم النموذج المهيأ.

- [x] G16: الردود والنسخ وتفاعلات الوكيل فقط محفوظة ومعزولة، ولا منتقي إيموجي للمستخدم ولا مداخل محادثات جماعية.
  CHECK: `npm test && npm run test:web-api && CHROME_BIN=/usr/bin/chromium npm run test:ui`
  EXPECT: `ANU_SERVER_TESTS_VERIFIED` و`ANU_WEB_API_VERIFIED` و`ANU_UI_VERIFIED`

- [x] G17: نموذج OpenAI-compatible الحقيقي يستقبل رسالة عبر API ويعيد رداً بعلامة اختبار فريدة بدلاً من الرد المحلي، ويستمر عند تأخر أول رد أكثر من 20 ثانية، مع محاولة ثانية لمهلة النموذج والأخطاء المؤقتة المحددة.
  CHECK: رحلة HTTP على قاعدة مؤقتة مع `ANU_MODEL_URL` و`ANU_MODEL_NAME` و`ANU_MODEL_KEY`.
  EXPECT: `ANU_LIVE_MODEL_VERIFIED` ثم إثبات مماثل على خادم الإنتاج.

- [x] G18: المحادثة الجديدة لا تعيد `Unsupported Media Type`، واتجاه الصفحة RTL، وزر رجوع الإعدادات يسار، والنشاط يعكس الأداة الفعلية، ولا تظهر صفحة التطبيقات بحثاً أو تصنيفات عند غياب التطبيقات.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui` ومراجعة لقطات الرحلة.
  EXPECT: `ANU_UI_VERIFIED` وصور سليمة على المقاسات المعتمدة.

- [x] G19: رفع الصورة والفيديو وتشغيل الفيديو وتنزيلهما بايتاً ببايت ومعايناتهما تعمل على الهاتف، والوسائط المرفقة من الوكيل تُعرض أيضاً.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui`
  EXPECT: `ANU_UI_VERIFIED` مع فحص لقطات الصورة والفيديو.

- [x] G20: بطاقة الحاسوب المصغرة تظهر داخل المحادثة أثناء استخدامه، ويعرض noVNC بكسلات إطار RFB حقيقي، وتُرفض اللقطة وWebSocket لغير المصرح لهما.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui`
  EXPECT: `ANU_UI_VERIFIED` ثم `ANU_COMPUTER_VERIFIED`. خادم RFB فعلي مخصص للاختبار، لا إثبات لآلة افتراضية خارجية.

- [x] G21: النموذج الحقيقي ينجح في حساب يومي وإنشاء Markdown وتنزيل محتواه وإنشاء موعد بعد ساعة وحذفه وإعادة الصورة والفيديو دون تغيير، ويعمل أيضاً عبر نفق HTTPS.
  CHECK: `node scripts/verify-live-agent.mjs` ثم `ANU_LIVE_SCENARIO=smoke ANU_LIVE_BASE_URL=<tunnel> node scripts/verify-live-agent.mjs`
  EXPECT: `ANU_LIVE_DAILY_VERIFIED` ثم `ANU_LIVE_SMOKE_VERIFIED`.

- [x] G22: رحلة تدقيق شاملة تفتح قائمة الوكلاء والمحادثة والبروفايل والإعدادات وإنشاء وكيل والبحث والمهام والمكالمة ومعاينات المرفقات على الهاتف والحاسوب، وتفحص الأخطاء والتجاوب والتفاعلات ولوحة المفاتيح.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui && CHROME_BIN=/usr/bin/chromium node apps/web/scripts/audit-product.mjs`
  EXPECT: `ANU_UI_VERIFIED` و`ANU_COMPUTER_VERIFIED` و`ANU_PRODUCT_AUDIT_VERIFIED`

- [x] G23: تدقيق 320px وتكبير 200% والوضع الداكن وأسماء عناصر التحكم والتركيز وعدم وجود تمرير أفقي أو أخطاء شبكة/console غير متوقعة ينجح في الشاشات المشمولة، وأهداف اللمس الرئيسية على الهاتف لا تقل عن 44px.
  CHECK: `CHROME_BIN=/usr/bin/chromium node apps/web/scripts/audit-product.mjs`
  EXPECT: `ANU_PRODUCT_AUDIT_VERIFIED`

- [x] G24: مهام إنتاجية حقيقية عبر النموذج تشمل بحثاً موثقاً وكتابة ملف وتلخيص مرفق ومحادثة بسياق وجدولة فعلية وهدفاً متعدد الخطوات ووسائط، مع التحقق من النتائج والملفات وعدم قبول الادعاءات دون أدوات.
  CHECK: `node scripts/verify-productive-agent.mjs`
  EXPECT: `ANU_PRODUCTIVE_LIVE_VERIFIED`
  ملاحظة تحقق (2026-11-17): أُعيد تشغيل الفحص فعلياً على البناء الحالي عبر جسر النموذج المحلي `moonshotai/kimi-k3.1-pro`، فنجحت الفحوص السبع وطُبعت `ANU_PRODUCTIVE_LIVE_VERIFIED`؛ مشكلة `MODEL_MAX_STEPS` الموثقة سابقاً في `PLAN.md` §10 لم تعد تظهر. هذه نتيجة تشغيل حقيقية وليست افتراضاً، ويجب إعادة الفحص بعد أي تغيير في المحرك أو النموذج.

- [x] G25: مقارنة موثقة بالمستودع الأصلي تغطي الوظائف والحالات الأساسية، وتبقى الاختلافات مقصودة ومطلوبة دون إعادة العناصر التي حذفها المستخدم.
  CHECK: `node scripts/verify-reference-parity.mjs`
  EXPECT: `ANU_REFERENCE_PARITY_VERIFIED`

- [x] G26: محرك DSH يعمل خلف علم `ANU_AGENT_ENGINE=dsh`؛ رسالة حقيقية تمر عبر SDK JSON-RPC وتُحفظ كرد نموذج فعلي، مع سياسة أدوات fail-closed وترجمة أحداث بلا `Steps`، بينما يبقى `current` هو الافتراضي.
  CHECK: `npm test` (وحدة الترجمة والسياسة) ثم تشغيل خادم بـ`ANU_AGENT_ENGINE=dsh` و`node scripts/verify-dsh-engine.mjs`
  EXPECT: `ANU_SERVER_TESTS_VERIFIED` و`DSH_ENGINE_LIVE_VERIFIED`.
  ملاحظة (2026-11-17): DSH مُثبّت عند `ca33fd68` ومبني بالكامل، ويوجَّه إلى جسر النموذج المحلي عبر `config/dsh-local-bridge.patch.yml`. تحققت من رحلة رسالة واحدة حقيقية فقط؛ **تكافؤ السيناريوهات الاثني عشر في `PLAN.md` §12 لم يُثبت بعد**، لذلك لا يجوز جعل DSH افتراضياً ولا الادعاء بأنه يغطي البحث/الجدولة/الأهداف/المرفقات كما يغطيها المحرك الحالي.
