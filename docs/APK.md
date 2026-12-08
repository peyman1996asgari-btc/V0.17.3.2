# ساخت فایل APK اندروید (Capacitor + GitHub Actions)

APK روی کامپیوتر شما ساخته نمی‌شود؛ GitHub آن را می‌سازد (رایگان):
1. همه فایل‌های پروژه (شامل پوشه‌های `android/`، `.github/`، `tools/`) را در مخزن GitHub بگذارید.
2. در GitHub: تب **Actions** ← **Build Android APK** ← **Run workflow**.
3. بعد از چند دقیقه، در پایین صفحه اجرا بخش **Artifacts** فایل `FOXPIPO-apk` (حاوی `app-debug.apk`) را دانلود کنید و روی گوشی نصب کنید (نصب از منبع ناشناس را اجازه دهید).
- آیکن و صفحه ابتدایی اندروید از `android/resources/icon.png` و `splash.png` (لوگوی رنگی جدید) ساخته می‌شود.
- شناسه برنامه: `com.bitpey.foxpipo` (در `android/capacitor.config.json`).
- نسخه امضاشده برای Play Store: کلید امضا را در Secrets مخزن بگذارید و `assembleRelease` را جایگزین کنید (جزئیات در مستندات Capacitor).
- هر بار که کد وب عوض شد، فقط همین Workflow را دوباره اجرا کنید.
