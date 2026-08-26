# 📱 راهنمای دریافت فایل نصب برنامه یارشیفت (Android APK)

این مخزن مجهز به **GitHub Actions خودکار** است که به محض بارگذاری کدها، فایل نصبی اندروید (`app-debug.apk`) را به صورت کامپایل‌شده و آماده در اختیارتان قرار می‌دهد.

---

## 🚀 روش اول: دانلود مستقیم APK از گیت‌هاب (GitHub Actions)

1. وارد صفحه ریپازیتوری خود در **GitHub** شوید.
2. از تب‌های بالای صفحه روی تب **Actions** کلیک کنید.
3. گردش‌کار با نام **Build Android APK** را مشاهده خواهید کرد که به صورت اتوماتیک اجرا شده یا در حال اجراست.
4. روی اجرای اخیر کلیک کنید.
5. در انتهای صفحه در بخش **Artifacts**، فایل **`shiftyar-debug-apk`** قرار دارد. با کلیک روی آن، فایل APK را دانلود و مستقیماً روی گوشی اندرویدی خود نصب کنید.

---

## ⚡ روش دوم: نصب آنی بدون نیاز به دانلود APK (PWA)
اپلیکیشن یارشیفت با استانداردهای Progressive Web App (PWA) ساخته شده است:
1. لینک برنامه را با مرورگر گوشی (Chrome یا Safari) باز کنید.
2. روی منوی ۳ نقطه یا دکمه اشتراک‌گذاری کلیک کرده و گزینه **«افزودن به صفحه اصلی» (Add to Home Screen)** یا **«Install App»** را بزنید.
3. برنامه با آیکون اختصاصی و عملکرد ۱۰۰٪ آفلاین روی گوشی شما نصب خواهد شد.

---

## 🛠️ روش سوم: ساخت فایل APK روی سیستم خودتان (Local Build)

اگر می‌خواهید روی سیستم خودتان فایل خروجی بگیرید:

```bash
# ۱. نصب پیش‌نیازها
npm install

# ۲. خروجی وب
npm run build

# ۳. آماده‌سازی پروژه اندروید با Capacitor
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "یارشیفت" "com.shiftyar.app" --web-dir dist
npx cap add android
npx cap sync android

# ۴. باز کردن در اندروید استودیو یا بیلد مستقیم
npx cap open android
# یا اجرای دستور:
# cd android && ./gradlew assembleDebug
```
فایل نصبی در مسیر زیر تولید می‌شود:
`android/app/build/outputs/apk/debug/app-debug.apk`
