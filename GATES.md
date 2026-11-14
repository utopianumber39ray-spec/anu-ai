# بوابات قبول ANU

النطاق: باك إند ANU وواجهة React المستنسخة وربطهما، مع الأشكال الهندسية والحركات وحقل Upcoming وإزالة Slack وتنقل الهاتف ومعاينته على الحاسوب المطلوبة صراحة من المستخدم.

- [x] G1: فحص الأنواع والاختبارات الحالية للباك إند والعقود المشتركة ينجح دون تراجع
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm run typecheck && PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm test
  EXPECT: ANU_SERVER_TESTS_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=f75059ffdc2176aa07ed8d47d52f465dfb6cd497d2ddfbe2ce583e6328f0baca; exit=0; EXPECT=matched; output-sha256=cdcfbe6ce86de4702bd59268fe8a7082f4deddb7a25cadc55b4ea4ccc95083d5; output-bytes=2947; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G2: بناء الباك إند وواجهة React للإنتاج ينجح
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm run build
  EXPECT: ANU_BUILD_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=fbf1673be6cd66fdd50e4bd1d712cc50c207f87b449cbba488067712b9ba3f7e; exit=0; EXPECT=matched; output-sha256=daac89d54a2f5c7dcc77592333b2bd06c0e173a2110c5a2ca8b18b7626803035; output-bytes=752; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G3: رحلة API الأصلية عبر HTTP تبقى ناجحة
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm run test:e2e
  EXPECT: ANU_E2E_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=804279efb98e126305be15c13a069676244ef702d4ccef119e90ba0df69f4982; exit=0; EXPECT=matched; output-sha256=bc62867dfe84cab6115dc518a9236423c1e2958586f14c3b10e666336c58f167; output-bytes=73; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G4: جلسة الواجهة وإنشاء بوت بوظيفة Upcoming تعمل، مع حفظ المحادثات واستعادتها ورفع المرفقات وتنزيلها دون تكرارها في ردود البوت
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm run test:web-api
  EXPECT: ANU_WEB_API_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c97578b5c38a42ef8ffc21f3bc96ffb4f13815e2354e28bb6e3f53a49d289f7a; exit=0; EXPECT=matched; output-sha256=0885b87ef5e05cd01647aec62dd34fc797d86723d7c77d0aef13e40b0200195f; output-bytes=256; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G5: صور البوتات أشكال هندسية مختلفة بعمق مرسوم داخل المسار وعيون مفرّغة بأسلوب المرجع الأصلي دون إمالة مسطّحة، ولا يوجد تغيير CSS إلا التعديلات المطلوبة صراحة للهاتف وإزالة نقاط Mac والحركات
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH node scripts/verify-frontend-scope.mjs
  EXPECT: ANU_FRONTEND_SCOPE_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=5bef3d0a0dace976de34ddbc1b35c520381d25db304b48a6d1ac381d3c1fc593; exit=0; EXPECT=matched; output-sha256=4eb9d5330cba2c6a608016d743dd1f837accb7ac23504b149b3a621db86e326b; output-bytes=28; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G6: سياسة AGENTS.md تمنع تغيير الواجهة دون طلب وموافقة وتناسق كلي
  CHECK: node scripts/verify-agent-policy.mjs
  EXPECT: ANU_AGENT_POLICY_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=c7d066aeb19f1a2e81b74a4ad720c8c28803258ce01c9f053f5babe95952e638; exit=0; EXPECT=matched; output-sha256=75a6438efe304602eab995ff59dda1d588c5e52f9e3ddad04c3064feb22dab5d; output-bytes=26; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries

- [x] G7: الهاتف واللوحي والحاسوب يعملون بلا أخطاء console؛ الهاتف بلا رأس كبير أو شريط جانبي، وأدواته وإعداداته وسجل محادثاته ومرفقاته وحركة الإرسال تعمل، ومعاينة `?view=mobile` تبقى داخل الإطار
  CHECK: PATH=/home/ai/aa/.tools/node-v22.22.0-linux-x64/bin:$PATH npm run test:ui
  EXPECT: ANU_UI_VERIFIED
  EVIDENCE: automatic-evidence=v1; definition-sha256=e135748cd535c3a2a41d66fce3385850368eb9a784a90a8c1ddab912e70b8e61; exit=0; EXPECT=matched; output-sha256=965a54d0dff8efda4b1ef4bca21729abac1be4553ba76b3cc990eb73602bc737; output-bytes=250; shell=/bin/sh; cwd=/home/ai/aa/anu-ai; path=06b25048c271/13 entries
