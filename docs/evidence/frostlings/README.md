# حزمة أصول ANU Frostlings SVG

حزمة متجهة (SVG) لـ **10 مخلوقات × 9 تعابير = 90 صورة**، plus نسخ lineup و dark-row وأيقونات. كل رسم تم تتبّعه (traced) **مباشرةً من الصورة المرجعية الأصلية** `reference-original.png` بدقة 1400×1892 باستخدام `potrace` — لا يوجد أي رسم من كود قديم ولا أي تقريب يدوي للشكل.

## لماذا هذه النسخة مطابقة؟
النسخة الأولى من هذه الحزمة كانت مأخوذة من كود `anu-ai` القديم، وكانت أشكالها مختلفة عن الصورة. تم استبدالها بالكامل: الأشكال والألوان والتعبيرات كلها مُستخرجة من بكسلات الصورة نفسها. لا توجد نسخ قديمة متبقية في هذا المجلد.

## الألوان (مأخوذة من الصورة بالضبط)
| الاسم | HEX |
|---|---|
| Azure | `#2E86E0` |
| Violet | `#7B68E6` |
| Rose | `#E2588B` |
| Ember | `#E96D39` |
| Gold | `#E1A920` |
| Aurora | `#1FA189` |

## المحتويات
| المسار | العدد |
|---|---:|
| `avatars/{shape}--{expression}.svg` | 90 |
| `lineup/{shape}.svg` | 10 |
| `dark-row/{shape}.svg` | 10 |
| `expressions/{expression}.svg` | 9 |
| `app-icons/{expression}.svg` | 9 |
| `bodies/{shape}.svg` | 10 |
| `faces/{expression}.svg` | 9 |
| `sprite.svg` | 100 `<symbol>` |
| `manifest.json`, `config.json`, `reference-original.png`, `trace_from_image.py`, `verify.mjs`, `preview.html`, `reference-sheet.html` | ملفات مساعدة |

الأشكال: `hexa, flurry, sprig, stella, wisp, rime, cairn, bloom, gem, lynx`
التعابير: `deadpan, fierce, curious, goofy, wide-eyed, cozy, gentle, wink, starry`

كل ملف يستخدم `viewBox="0 0 144 144"`.

## الاستخدام
```html
<img src="avatars/hexa--starry.svg" width="144" height="144">
<svg><use href="sprite.svg#frostling-hexa--starry"></use></svg>
```

## إعادة التوليد والتحقق
المصدر الوحيد للحقيقة هو `reference-original.png` + `trace_from_image.py`:
```bash
PYTHONPATH=/home/ai/aa/.tools/potracer python3 trace_from_image.py
node verify.mjs
```
السكربت يعيد توليد كل مجلدات SVG و`sprite.svg` و`manifest.json` من الصورة.

## الصور المعروضة
- `screenshots/my-version-final.png` — النسخة كاملة
- `screenshots/compare-bloom-fixed.png` — مقارنة الأصلayan (فوق) بالنسخة المُولّدة (تحت)
- `screenshots/reference-sheet-final.png` — ورقة مرجعية إضافية

الحقوق: الأشكال مشتقة من الصورة المرجعية المقدمة من المستخدم؛ الملفات مقدمة كما هي للاستخدام.
