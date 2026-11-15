# بوابات قبول ANU

النطاق: باك إند ANU وواجهة React العربية المستنسخة وربطهما، مع شخصيات SVG العشر المسطحة من مرجع المستخدم والحركات وحقل وظيفة البوت وإزالة Slack وتنقل الهاتف ومعاينته على الحاسوب المطلوبة صراحة من المستخدم.

- [x] G1: فحص الأنواع والاختبارات الحالية للباك إند والعقود المشتركة ينجح دون تراجع
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm run typecheck && PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm test
  EXPECT: ANU_SERVER_TESTS_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f75059ffdc2176aa07ed8d47d52f465dfb6cd497d2ddfbe2ce583e6328f0baca; exit=0; EXPECT=matched; output-sha256=ee662c3df1929eed7ddec381b349b4bdf795effbfc22a7dda0ac5d056eb88efb; output-bytes=2947; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G2: بناء الباك إند وواجهة React للإنتاج ينجح
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm run build
  EXPECT: ANU_BUILD_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=fbf1673be6cd66fdd50e4bd1d712cc50c207f87b449cbba488067712b9ba3f7e; exit=0; EXPECT=matched; output-sha256=2ea3e683a0c529f40f8aace092915372b5b1853742f1faba25cd23f1129bfddc; output-bytes=752; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G3: رحلة API الأصلية عبر HTTP تبقى ناجحة
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm run test:e2e
  EXPECT: ANU_E2E_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=804279efb98e126305be15c13a069676244ef702d4ccef119e90ba0df69f4982; exit=0; EXPECT=matched; output-sha256=bc62867dfe84cab6115dc518a9236423c1e2958586f14c3b10e666336c58f167; output-bytes=73; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G4: جلسة الواجهة وإنشاء بوت بوظيفة Upcoming تعمل، مع حفظ المحادثات واستعادتها ورفع المرفقات وتنزيلها دون تكرارها في ردود البوت
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm run test:web-api
  EXPECT: ANU_WEB_API_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c97578b5c38a42ef8ffc21f3bc96ffb4f13815e2354e28bb6e3f53a49d289f7a; exit=0; EXPECT=matched; output-sha256=756aa0010b366f90303f6a1ddedf102b1c37ee8e38d72f147f987f87d0708c91; output-bytes=255; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G5: صور البوتات عشر شخصيات SVG مسطحة بأجسام هندسية مختلفة وعيون مفرّغة وحدقات وتعابير مستمدة من مرجع المستخدم، والواجهة عربية، ولا يوجد تغيير CSS إلا التعديلات المطلوبة صراحة للهاتف وإزالة نقاط Mac والحركات
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH node scripts/verify-frontend-scope.mjs
  EXPECT: ANU_FRONTEND_SCOPE_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=5bef3d0a0dace976de34ddbc1b35c520381d25db304b48a6d1ac381d3c1fc593; exit=0; EXPECT=matched; output-sha256=4eb9d5330cba2c6a608016d743dd1f837accb7ac23504b149b3a621db86e326b; output-bytes=28; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G6: سياسة AGENTS.md تمنع تغيير الواجهة دون طلب وموافقة وتناسق كلي
  CHECK: node scripts/verify-agent-policy.mjs
  EXPECT: ANU_AGENT_POLICY_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c7d066aeb19f1a2e81b74a4ad720c8c28803258ce01c9f053f5babe95952e638; exit=0; EXPECT=matched; output-sha256=75a6438efe304602eab995ff59dda1d588c5e52f9e3ddad04c3064feb22dab5d; output-bytes=26; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G7: الواجهة العربية والشخصيات العشر تعمل على الهاتف واللوحي والحاسوب بلا أخطاء console؛ الهاتف بلا رأس كبير أو شريط جانبي، والحساب يساراً و`+` أقصى اليمين، وحقل الرسالة غير مقتصّ، وقائمة `+` للمرفقات فقط بأيقوناتها، والتفاصيل تملأ الشاشة، والإعدادات وسجل المحادثات وحركة الإرسال والوضع الداكن ومعاينة `?view=mobile` تعمل داخل الإطار
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm run test:ui
  EXPECT: ANU_UI_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=e135748cd535c3a2a41d66fce3385850368eb9a784a90a8c1ddab912e70b8e61; exit=0; EXPECT=matched; output-sha256=9ab3749016593ba93e939961fce78f94282436af4280ea5eaa5fd0a8be6a90a5; output-bytes=249; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries
