# PROJECT_ANALYSIS — FoxPipo v0.17.0 (مرحله ۱: فقط تحلیل، بدون تغییر کد)

## ۱. فناوری
- Vanilla JS/CSS/HTML؛ بدون فریم‌ورک و بدون build (۴۱ اسکریپت سراسری، ۱۴ CSS، ۹۰ فایل، ۶٫۷MB).
- ترتیب اسکریپت‌ها در index.html مهم است؛ هر فایل با FP.mod('مسیر') ثبت می‌شود و boot.js کامل‌بودن را کنترل می‌کند.
- PWA (sw.js + manifest)، اندروید با Capacitor و GitHub Actions، ابزارهای پایتون (check.py, bundle.py).
- تنها وابستگی خارجی: فونت Vazirmatn از Google Fonts.
- dist/FOXPIPO.single.html خروجی bundle.py است؛ دستی ویرایش نشود و بعد از تغییرات باید دوباره ساخته شود (MANIFEST.json هم).

## ۲. نقشه ارتباط (موارد مأموریت ← فایل‌ها)
| موضوع | فایل‌ها | ریسک |
|---|---|---|
| لوگو/هدر | icons/logo-header.png (256×256 RGBA)، logo-master.png (1500×1892)، css/brand.css (.fx-logo 36×46، منو 26×33)، index.html خط 34 و 54 | متوسط |
| رنگ/تم | css/theme.css (تنها منبع رنگ) | کم |
| ذرات/۳D | js/effects/hero3d.js + css/hero3d.css (شمش طلا)، flag: hero3d در config/app.config.js | کم (مستقل) |
| مکعب‌نمای چرخان + روباه | js/effects/menu-cubes.js، fox-player.js (WebGL کلید سبز)، config/fox.config.js، css/menu-effects.css، css/fox.css | زیاد |
| کلیپ‌ها | fox/menu/effect-1,2.mp4؛ fox/cubes/journal,education.mp4؛ fox/splash | — |
| منوی سه‌خط | index.html خط 38–45 (data-act="test"، id=tst)، router.js (a==='test' → tests())، دکمه «تست روباه» در menu-cubes.js ~خط 116 | کم |
| شروع برنامه | js/effects/splash.js، css/splash.css، fox.config.js → splash | متوسط |
| صفحات «در دست توسعه» (شامل نمودار زنده) | views/dev.view.js، js/pages/dev-pages.js | کم |
| ماشین‌حساب/ژورنال/قیمت | calc-core, run, form, open-trades, auto-close, price-feed, journal* | زیاد — دست نخورد |

## ۳. یافته‌های مهم
1. لوگو فقط PNG است (SVG ندارد). لایهٔ مشکی زیر لوگو فقط وقتی کار می‌کند که یک «سیلوئت توپُر» (خارج شفاف، داخل مشکی) ساخته شود؛ کپی مشکی ساده خودش حفره دارد و چیزی را پر نمی‌کند. لبه‌های anti-alias ممکن است هالهٔ تیره بدهند. نیاز به ساخت دارایی جدید.
2. فقط ۲ از ۶ کلیپ مکعب موجود است (journal, education). فایل‌های live-chart, sessions, collaboration, strategy در کانفیگ هست ولی در پروژه نیست. کلیپ «واکنش روباه» هم در ZIP نیست.
3. اسپلش روی وب و اپ یکسان اجرا می‌شود؛ تشخیص وب/اپ در کد وجود ندارد.
4. در هدر، متن Latin «FOX/PIPO» است؛ «پیپا» فارسی در این نسخه دیده نشد.
5. دکمه «بازگشت به ماشین‌حساب» در dev-pages.js پیدا نشد؛ باید مشخص شود دقیقاً کدام صفحه مدنظر است.
6. افکت‌های جدید باید با flag قابل خاموش‌شدن و با prefers-reduced-motion سازگار باشند (الگوی فعلی همین است).
7. هیچ کتابخانهٔ ۳D خارجی نیست؛ ذرات باید با Canvas/WebGL سبک و بدون وابستگی ساخته شوند (برای WebView اندروید).

## ۴. نتایج تست واقعی (این مرحله)
- tools/check.py: PASS (۴۱ اسکریپت، ۱۴ CSS).
- تست‌های فرمول (js/tests/tests.js، ۲۹ مورد) در Node با DOM ساختگی: PASS ۲۹/۲۹.
- بقیه (UI، انیمیشن، تم، موبایل، Console/Network، ویدیو): NOT TESTED — مرورگر در این محیط اجرا نشد.
