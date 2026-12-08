# DEPLOYMENT_GUIDE
1. ZIP را استخراج کنید؛ محتوای پوشهٔ FoxPipo_v0.17.1 را روی شاخهٔ main مخزن کپی کنید (جایگزین فایل‌های قبلی؛ فایل‌های .github و android حفظ شده‌اند).
2. در ریشه: `python3 tools/check.py` باید OK بدهد.
3. `git add -A && git commit -m "v0.17.1"` سپس Push (فقط با تأیید خودتان).
4. GitHub Pages بدون تغییر؛ بعد از استقرار یک‌بار صفحه را Hard Refresh کنید (cache سرویس‌ورکر foxpipo-v0.17.1).
5. APK: workflow موجود بدون تغییر.
6. حالت توسعه: آدرس با ?dev (خاموش: ?dev=0).

## بارگذاری مستقیم ZIP با workflow (zip-import.yml)
1. یک‌بار: Settings → Actions → General → Workflow permissions → «Read and write permissions» → Save.
2. فایل zip-import.yml را یک‌بار دستی در مسیر .github/workflows/ مخزن بگذارید (از ZIP خودکار جایگزین نمی‌شود).
3. ZIP را در پوشهٔ incoming/ آپلود کنید (Add file → Upload files → Commit changes به main).
4. workflow خودکار اجرا می‌شود: ZIP را باز و با check.py کنترل می‌کند، تگ پشتیبان backup/before-v<نسخه>-<شماره> می‌سازد، فایل‌ها را جایگزین می‌کند و روی main کامیت می‌کند. اگر check خطا بدهد هیچ چیز تغییر نمی‌کند.
5. بازگشت به نسخهٔ قبل: در تب Releases/Tags تگ backup/... را پیدا کنید.
