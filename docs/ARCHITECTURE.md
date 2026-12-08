# معماری FOXPIPO 0.17

## اصل‌ها
- **بدون فریمورک و بدون ابزار ساخت:** اسکریپت‌های ساده، ترتیب مشخص در `index.html`؛ هر فایل یک موضوع. همه‌چیز از `file://` تا GitHub Pages کار می‌کند.
- **همه فایل‌ها یک حوزه سراسری مشترک دارند** (اسکریپت‌های کلاسیک): تابع‌ها و `const` فایل‌های قبلی در فایل‌های بعدی در دسترس‌اند. پس ترتیب `<script>` مهم است؛ `boot.js` همیشه آخر.
- **ثبت ماژول:** هر فایل در پایان `FP.mod('مسیر')` را صدا می‌زند. `boot.js` فهرست اسکریپت‌های صفحه را با ثبت‌شده‌ها مقایسه می‌کند و فایل ناقص/مفقود را با نوار قرمز نشان می‌دهد.

## کجا چه چیزی را عوض کنم؟
| می‌خواهم… | فایل |
|---|---|
| متن/ترجمه | `js/i18n/lang.*.js` |
| زبان جدید | `docs/LANGUAGES.md` |
| رنگ/تم | `css/theme.css` |
| صحنه ۳بعدی صفحه اول | `js/effects/hero3d.js` + `css/hero3d.css` (خاموش: `flags.hero3d=false`) |
| جلوه ویدیویی منو | `config/fox.config.js` + پوشه `fox/` (`docs/ADDING-VIDEOS.md`) |
| افتتاحیه | `js/effects/splash.js`، `fox.config.js → splash` |
| معاملات باز/بستن خودکار | `js/logic/open-trades.js`، `auto-close.js` |
| ژورنال و نمودار | `js/pages/journal*.js` |
| ریسک روزانه | بخش ریسک در `js/pages/journal.js` (تابع `trailRisk`) |
| صفحه جدید | ۱) `views/x.view.js` ۲) اضافه به `VIEWS` در `js/core/router.js` ۳) اسکریپت در `index.html` |
| آیکن جدید | یک مورد در `ICONS` (`js/core/icons.js`) |
| ایده آینده (آموزش، سشن، استراتژی…) | صفحه‌های `dev` را در `js/pages/dev-pages.js` با صفحه واقعی جایگزین کنید |

## جلوه روباه چگونه کار می‌کند
`fox-player.js` ویدیوی سبز را در WebGL با یک شیدر (حذف سبز + جلوگیری از رنگ‌پریدگی سبز) روی یک بوم شفاف می‌کشد. بوم **داخل لایه‌ای چسبیده به منو** (`#foxLayer`) قرار می‌گیرد، نه روی صفحه ثابت؛ پس با اسکرول در جای خود می‌ماند. `menu-cubes.js` فیزیک لمس، همگام‌سازی چرخش منو با زمان ویدیو (چرخش ← کند شدن ← ترمز ← رها شدن) و کلیپ مکعب‌ها را اداره می‌کند.

## داده‌ها (localStorage) — بدون تغییر نسبت به نسخه‌های قبل
`bitpey_settings`، `bitpey_journal`، `risk_daily_bitpey`، `bitpey_open` (آرایه)، `bitpey_ticks`، `bitpey_theme/lang/banners`، و `fp_splash_seen` (جدید). تغییر ساختار فقط همراه مهاجرت.

## تست
منوی کشویی ← «اجرای تست فرمول‌ها» (۲۹ تست). «تست روباه» نمایش جلوه را بدون فلیک اجرا می‌کند.


## 0.17.3 — افزوده‌ها در معماری
- **ترتیب بوت:** `initSplash()` اول؛ کارهای سنگین (`initHero3D` اگر فعال، `buildMenuCubes`، `initTicker`، `initParticles`، `initMenuEffects`) با `FP.afterSplash(fn)` بعد از اسپلش اجرا می‌شوند (بدون اسپلش بلافاصله).
- **حالت‌ها:** `FP.mode` (config/app.config.js): `old` (`?fx=old`)، `dev`، `fps30`، `q`.
- **اندازه‌گیری:** `FP.perf` (level، work، dt، lines، visible، changes) و در `?dev` نوار کوچک `#fxperf`.
- **محتوا:** `content/banners` و `content/articles` → `tools/build-content.py` → `content/content.js` (`FP.content`) → `hero-banner.js` / `articles.js`.
- **نوار قیمت:** `js/ui/ticker.js` (`FP.ticker.add/remove` برای زیرنویس).

## 0.17.3.2
- **سشن‌ها:** یک موتور مشترک (`FP.session.engine`) را `session-box.js` می‌سازد؛ صفحهٔ سشن‌ها همان را به ماژول می‌دهد. متن/تنظیم هشدار: `config/sessions.config.js`؛ منطق: `session-alerts.js`.
- **محتوا:** `content-loader.js` فایل‌های `content/` را هنگام باز شدن می‌خواند (بدون build)؛ `content.js` فقط پشتیبان آفلاین/`file://` است.
- **router:** بعد از هر `show()` تابع `FP.hooks.afterShow(v)` صدا زده می‌شود (جدا از `FP.hooks.show` مکعب‌ها).
