# بوابات قبول ANU

النطاق الحالي: باك إند ANU وواجهة React العربية المربوطة به، بشخصيات SVG العشر كاملة الأجسام وتعابير `REFERENCE_AVATARS`. لا متصفح داخلي ولا مكتبة جهاز الوكيل في البروفايل؛ المهام العامة للقراءة، والجدولة في «النشاط» وتُدار عبر المحادثة. لا يُعد اختبار الواجهة إثباتاً لخدمة صوت أو حاسوب سحابي أو تحكم في نظام الهاتف غير مهيأة.

- [x] G1: فحص الأنواع واختبارات الباك إند والعقود المشتركة ينجح.
  CHECK: `npm run typecheck && npm test`
  EXPECT: `ANU_SERVER_TESTS_VERIFIED`

- [x] G2: بناء الباك إند وواجهة React للإنتاج ينجح.
  CHECK: `npm run build`
  EXPECT: `ANU_BUILD_VERIFIED`

- [x] G3: رحلة API الأصلية عبر HTTP تنجح.
  CHECK: `npm run test:e2e`
  EXPECT: `ANU_E2E_VERIFIED`

- [x] G4: جلسة الواجهة وإنشاء بوت بوظيفته وحفظ المحادثات ورفع المرفقات وتنزيلها وعزل المستخدمين تنجح.
  CHECK: `npm run test:web-api`
  EXPECT: `ANU_WEB_API_VERIFIED`

- [x] G5: نطاق تعديل الواجهة مطابق للطلبات المصرح بها وبصمة CSS محدثة.
  CHECK: `node --import tsx scripts/verify-frontend-scope.mjs`
  EXPECT: `ANU_FRONTEND_SCOPE_VERIFIED`

- [x] G6: سياسة `AGENTS.md` تمنع تغيير الواجهة دون طلب وموافقة وتناسق كلي.
  CHECK: `node scripts/verify-agent-policy.mjs`
  EXPECT: `ANU_AGENT_POLICY_VERIFIED`

- [x] G7: الواجهة تعمل على الهاتف واللوحي والحاسوب والوضع الداكن و`?view=mobile` دون تمرير أفقي أو أخطاء Console غير متوقعة.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui`
  EXPECT: `ANU_UI_VERIFIED`

- [x] G8: الروابط والملفات والمجلدات تظهر بمراجع مضمنة وأيقونات مناسبة، وتفتح الملفات والصور والنصوص للمعاينة مع استعادة التركيز.
  CHECK: `node --import tsx scripts/verify-references.ts && CHROME_BIN=/usr/bin/chromium npm run test:ui`
  EXPECT: `ANU_REFERENCES_VERIFIED` و`ANU_UI_VERIFIED`

- [x] G9: إنشاء التذكيرات اليومية والساعوية ومرة واحدة عبر API يحفظ الموعد التالي ويتحقق من المدخلات وعزل المستخدمين.
  CHECK: `npm run test:web-api`
  EXPECT: `ANU_WEB_API_VERIFIED`

- [x] G10: البروفايل يقتصر على النشاط والمحادثات والإعدادات، والحاسوب بطاقته الأصلية، ولا متصفح داخلي أو مكتبة، والفقاعة غير مفعلة افتراضياً.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui`
  EXPECT: `ANU_UI_VERIFIED`

- [x] G11: المهام العامة قراءة فقط بلا نماذج أهداف أو مواعيد، والجدولة للمتابعة داخل «النشاط»، والإنشاء والإدارة عبر المحادثة والباك إند.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui && npm run test:web-api`
  EXPECT: `ANU_UI_VERIFIED` و`ANU_WEB_API_VERIFIED`

- [x] G12: نسختا الشخصيات العشر موجودتان، والنشطة هي المرجعية، والمحيطات ناعمة وكاملة والحركات تحترم تقليل الحركة.
  CHECK: `node apps/web/scripts/verify-avatar-variants.mjs`
  EXPECT: `AVATAR_VARIANTS_VERIFIED`

- [x] G13: المرفقات الثنائية الناتجة عن الوكيل تصل برسالته ويحافظ تنزيلها على البايتات نفسها.
  CHECK: `npm run test:web-api`
  EXPECT: `ANU_WEB_API_VERIFIED`

- [x] G14: محاولة المكالمة تعرض رد 501 بصدق بالعربية ولا تظهر اتصالاً ناجحاً؛ رفض مشاركة الشاشة واضح ويدعم Escape وحصر التركيز واستعادته.
  CHECK: `CHROME_BIN=/usr/bin/chromium npm run test:ui`
  EXPECT: `ANU_UI_VERIFIED`

- [x] G15: خادم الإنتاج والنفق يستجيبان عبر `/health` محلياً وعبر HTTPS، مع إبقاء النفق يعمل للتجربة.
  CHECK: طلبا HTTP فعليان إلى `/health` بعد تشغيل البناء النهائي والنفق.
  EXPECT: استجابة JSON صحية في المسارين.
