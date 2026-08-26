import React, { useState } from 'react';
import {
  X,
  Github,
  Download,
  Terminal,
  CheckCircle2,
  Copy,
  Check,
  Cpu,
  Layers,
  Smartphone,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

interface GithubGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GithubGuideModal: React.FC<GithubGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const gitCommands = `# ۱. افزودن آدرس ریپازیتوری شما در گیت‌هاب:
git remote add origin https://github.com/saeid-eskandary/shityarnew.git

# ۲. ایجاد شاخه اصلی و ارسال کدها (Push):
git branch -M main
git push -u origin main`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(gitCommands);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden my-4 text-right animate-in fade-in zoom-in-95">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <Github className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                راهنمای انتقال به گیت‌هاب و دریافت فایل نصبی APK اندروید
              </h3>
              <p className="text-[11px] text-slate-400">
                پروژه shityarnew در حساب کاربری saeid-eskandary
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {/* Quick Notice */}
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-3.5 flex items-start gap-2.5 text-emerald-900 dark:text-emerald-200">
            <Smartphone className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block text-xs mb-0.5">
                ربات خودکار ساخت APK روی گیت‌هاب شما فعال است!
              </span>
              <p className="text-[11px] leading-normal opacity-90">
                فایل ورک‌فلو <code>.github/workflows/flutter-apk.yml</code> در پروژه قرار دارد و به محض ارسال کدها، سرورهای ابری گیت‌هاب فایل APK نسخه اندروید را به رایگان برای شما کامپایل و آماده دانلود می‌کنند.
              </p>
            </div>
          </div>

          {/* Step 1: Push to GitHub */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-900 text-white flex items-center justify-center text-[10px]">
                ۱
              </span>
              <span>نحوه ارسال کدها به مخزن GitHub:</span>
            </h4>
            <p className="text-[11px] text-slate-500">
              از منوی بالا دکمه <strong>Export / Settings</strong> را بزنید یا در ترمینال دستورات زیر را کپی و اجرا کنید:
            </p>

            <div className="relative bg-slate-950 text-slate-200 p-3 rounded-xl font-mono text-[11px] text-left ltr">
              <pre className="overflow-x-auto whitespace-pre">{gitCommands}</pre>
              <button
                type="button"
                onClick={copyToClipboard}
                className="absolute top-2 right-2 p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs flex items-center gap-1 text-slate-300"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'کپی شد' : 'کپی'}</span>
              </button>
            </div>
          </div>

          {/* Step 2: How to download APK */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-blue-900 text-white flex items-center justify-center text-[10px]">
                ۲
              </span>
              <span>مراحل دریافت و دانلود فایل APK برای گوشی اندروید:</span>
            </h4>

            <ol className="space-y-2 list-decimal list-inside pr-1 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700/60 text-[11px]">
              <li>
                در مرورگر به آدرس ریپازیتوری خود در گیت‌هاب بروید:{' '}
                <a
                  href="https://github.com/saeid-eskandary/shityarnew"
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-900 dark:text-sky-400 font-bold underline dir-ltr inline-block"
                >
                  github.com/saeid-eskandary/shityarnew
                </a>
              </li>
              <li>
                در نوار بالای ریپازیتوری روی تب <strong>Actions</strong> (آیکون پلی ▶) کلیک کنید.
              </li>
              <li>
                روی جدیدترین اجرای پروسه با عنوان <strong>Build Android APK (Shiftyar)</strong> کلیک کنید.
              </li>
              <li>
                در پایین صفحه، در بخش <strong>Artifacts</strong>، یک فایل به نام{' '}
                <strong className="text-blue-900 dark:text-sky-400">shiftyar-app-debug</strong> قرار دارد.
              </li>
              <li>
                روی آن کلیک کنید تا فایل Zip دانلود شود. با استخراج آن، فایل <code>app-debug.apk</code> را مستقیماً روی گوشی اندرویدی خود نصب کنید.
              </li>
            </ol>
          </div>

          {/* Step 3: Progressive Web App / Add to Home Screen */}
          <div className="p-3.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 space-y-1">
            <span className="font-bold text-amber-900 dark:text-amber-300 text-xs flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>نصب فوری وب‌اپلیکیشن (PWA) روی گوشی:</span>
            </span>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              همچنین می‌توانید همین لینک وب‌اپلیکیشن را در مرورگر کروم گوشی باز کرده و از منوی سه‌نقطه گزینه <strong>«افزودن به صفحه اصلی (Add to Home screen)»</strong> را بزنید تا بدون نیاز به نصب APK مانند یک نرم‌افزار مستقل و تمام‌صفحه اجرا شود.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-white bg-blue-900 hover:bg-blue-800 rounded-xl transition-colors shadow-xs"
          >
            متوجه شدم، بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};
