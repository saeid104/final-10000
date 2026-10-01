import React, { useState } from 'react';
import {
  Crown,
  CheckCircle2,
  Lock,
  X,
  Smartphone,
  RotateCcw,
  Store,
  ShieldCheck,
  Sparkles,
  Clock,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import {
  getLicenseInfo,
  activateProPlan,
  resetToFreePlan,
  LicenseInfo,
  BAZAAR_LIFETIME_PRODUCT,
  restoreBazaarPurchases,
  resetTrialForTesting,
  expireTrialForTesting,
} from '../utils/licenseManager';
import { toPersianDigits } from '../utils/jalali';

interface VipUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLicenseChanged?: () => void;
  reasonMessage?: string;
}

export const VipUpgradeModal: React.FC<VipUpgradeModalProps> = ({
  isOpen,
  onClose,
  onLicenseChanged,
  reasonMessage,
}) => {
  const [currentLicense, setCurrentLicense] = useState<LicenseInfo>(getLicenseInfo());
  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [showDevTools, setShowDevTools] = useState(false);

  if (!isOpen) return null;

  const isLifetime = currentLicense.isLifetime === true;
  const isTrial = currentLicense.isTrial === true && !isLifetime;
  const isExpired = currentLicense.isTrialExpired === true && !isLifetime;

  const handleSimulateBazaarPurchase = () => {
    setIsProcessing(true);
    setPromoError(null);

    setTimeout(() => {
      activateProPlan('lifetime');
      const updated = getLicenseInfo();
      setCurrentLicense(updated);
      setIsProcessing(false);
      setSuccessNotice('پرداخت با موفقیت در کافه بازار تایید شد و لایسنس مادام‌العمر برای شما فعال گردید!');
      if (onLicenseChanged) onLicenseChanged();
    }, 900);
  };

  const handleRestorePurchases = () => {
    setIsRestoring(true);
    setPromoError(null);
    setSuccessNotice(null);

    setTimeout(() => {
      const res = restoreBazaarPurchases();
      setIsRestoring(false);
      if (res.success && res.license) {
        setCurrentLicense(res.license);
        setSuccessNotice(res.message);
        if (onLicenseChanged) onLicenseChanged();
      } else {
        setPromoError(res.message);
      }
    }, 750);
  };

  const handleApplyPromoCode = () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) {
      setPromoError('لطفاً کد فعال‌سازی یا تخفیف را وارد کنید.');
      return;
    }

    if (code === 'BAZAAR' || code === 'VIP2026' || code === 'SHIFTYAR' || code === 'FREE') {
      activateProPlan('lifetime');
      const updated = getLicenseInfo();
      setCurrentLicense(updated);
      setPromoError(null);
      setSuccessNotice('کد فعال‌سازی اختصاصی با موفقیت اعمال شد و لایسنس دائمی فعال گردید!');
      if (onLicenseChanged) onLicenseChanged();
    } else {
      setPromoError('کد وارد شده نامعتبر یا منقضی شده است.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in">
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl border border-amber-400/80 dark:border-amber-600/50 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        dir="rtl"
      >
        {/* Header with Royal Gold Gradient */}
        <div className="relative bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white p-5 shrink-0 shadow-md">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-inner">
                <Crown className="w-7 h-7 text-amber-100" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-black tracking-tight text-white">
                    لایسنس مادام‌العمر شیفت‌یار
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-white/25 text-amber-100 border border-white/30 flex items-center gap-1">
                    <Store className="w-3 h-3" />
                    <span>کافه بازار</span>
                  </span>
                </div>
                <p className="text-xs text-amber-100/90 mt-0.5">
                  یک‌بار پرداخت برای همیشه — بدون نیاز به اشتراک یا تمدید ماهانه
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-black/10 hover:bg-black/20 text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Trigger Alert Reason */}
          {reasonMessage && !isLifetime && (
            <div className="mt-3.5 p-2.5 rounded-xl bg-amber-900/50 border border-amber-300/40 text-xs font-bold text-amber-100 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0 text-amber-200" />
              <span>{reasonMessage}</span>
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-slate-800 dark:text-slate-100 text-xs flex-1">
          {/* Active Lifetime Pro Status Banner */}
          {isLifetime && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <div className="font-black text-sm text-emerald-900 dark:text-emerald-200">
                  لایسنس دائمی و مادام‌العمر شما فعال است
                </div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                  تمام امکانات، خروجی‌های رسمی PDF، کارگاه‌ها و محاسبات مالی تا ابد برای شما نامحدود است.
                </div>
              </div>
            </div>
          )}

          {/* Active Trial Notice */}
          {isTrial && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <div className="font-bold text-xs text-amber-950 dark:text-amber-200">
                    دوره آزمایشی رایگان فعال است
                  </div>
                  <div className="text-[11px] text-amber-800 dark:text-amber-300">
                    {toPersianDigits(currentLicense.trialDaysLeft || 0)} روز از مهلت تست رایگان ۱۰ روزه شما باقی مانده است.
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900 text-amber-900 dark:text-amber-200">
                تست رایگان
              </span>
            </div>
          )}

          {/* Expired Trial Notice */}
          {isExpired && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              <div>
                <div className="font-bold text-xs text-rose-950 dark:text-rose-200">
                  مهلت ۱۰ روزه تست رایگان به پایان رسیده است
                </div>
                <div className="text-[11px] text-rose-800 dark:text-rose-300">
                  برای ادامه استفاده و حفظ تمامی شیفت‌ها و سوابق ثبت‌شده، نسخه دائمی را با یک‌بار پرداخت فعال کنید.
                </div>
              </div>
            </div>
          )}

          {/* Success notification banner */}
          {successNotice && (
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 font-bold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>{successNotice}</span>
            </div>
          )}

          {/* Single Lifetime Offer Card */}
          <div className="relative overflow-hidden rounded-3xl border-2 border-amber-500 bg-gradient-to-br from-amber-50/90 via-white to-amber-50/40 dark:from-slate-800 dark:via-slate-800/90 dark:to-amber-950/30 p-4 sm:p-5 shadow-lg shadow-amber-500/10">
            {/* Top Badge */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[11px] font-black shadow-xs mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>پیشنهاد ویژه کافه‌بازار (یک‌بار برای همیشه)</span>
            </div>

            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  {BAZAAR_LIFETIME_PRODUCT.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {BAZAAR_LIFETIME_PRODUCT.description}
                </p>
              </div>

              {/* Price Tag */}
              <div className="text-left shrink-0">
                <div className="text-xl font-black text-amber-600 dark:text-amber-400">
                  {toPersianDigits(BAZAAR_LIFETIME_PRODUCT.priceToman)}{' '}
                  <span className="text-xs font-normal text-slate-500">تومان</span>
                </div>
                {BAZAAR_LIFETIME_PRODUCT.originalPriceToman && (
                  <div className="text-[11px] text-slate-400 line-through">
                    {toPersianDigits(BAZAAR_LIFETIME_PRODUCT.originalPriceToman)} تومان
                  </div>
                )}
              </div>
            </div>

            {/* Included Features Bullet Points */}
            <div className="mt-4 pt-3 border-t border-amber-200/60 dark:border-slate-700/80 space-y-2">
              <div className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>دسترسی همیشگی و نامحدود به تقویم، الگوها و ثبت شیفت‌ها</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>صدور و چاپ شیت رسمی کارکرد ماهانه A4 و خروجی اکسل</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>محاسبه دقیق فیش حقوقی، حق‌شیفت، شب‌کاری و جمعه‌کاری قانون کار</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>تعریف ایستگاه‌ها و کارگاه‌های نامحدود به همراه پرسنل</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>پشتیبان‌گیری هوشمند، اشتراک در ایتا و بله، و آپدیت‌های آینده رایگان</span>
              </div>
            </div>
          </div>

          {/* Bazaar Action Button */}
          {!isLifetime ? (
            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={handleSimulateBazaarPurchase}
                disabled={isProcessing}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white font-black text-xs shadow-lg shadow-amber-600/25 transition flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
              >
                <Smartphone className="w-4 h-4" />
                <span>
                  {isProcessing
                    ? 'در حال اتصال به کافه بازار...'
                    : `پرداخت ${toPersianDigits(BAZAAR_LIFETIME_PRODUCT.priceToman)} تومان و فعال‌سازی دائمی`}
                </span>
              </button>

              {/* Restore purchases button */}
              <div className="flex items-center justify-center pt-1">
                <button
                  type="button"
                  onClick={handleRestorePurchases}
                  disabled={isRestoring}
                  className="text-[11px] text-slate-600 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 font-bold flex items-center gap-1.5 transition cursor-pointer p-1"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isRestoring ? 'animate-spin' : ''}`} />
                  <span>
                    {isRestoring ? 'در حال بررسی حساب کافه بازار...' : 'قبلاً خریده‌اید؟ استعلام و بازیابی لایسنس از کافه‌بازار'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition cursor-pointer"
              >
                متوجه شدم — بازگشت به برنامه
              </button>
            </div>
          )}

          {/* Promo code accordion */}
          {!isLifetime && (
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800 text-[11px]">
              <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                کد تخفیف یا لایسنس سازمانی دارید؟
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="مثال: SHIFTYAR"
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono uppercase"
                />
                <button
                  type="button"
                  onClick={handleApplyPromoCode}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 dark:bg-slate-700 text-white font-bold text-xs hover:bg-slate-900 transition cursor-pointer"
                >
                  ثبت کد
                </button>
              </div>
              {promoError && (
                <div className="text-rose-600 dark:text-rose-400 text-[10px] mt-1.5 font-bold">
                  {promoError}
                </div>
              )}
            </div>
          )}

          {/* Developer / Testing Panel Toggle */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col items-center">
            <button
              type="button"
              onClick={() => setShowDevTools(!showDevTools)}
              className="text-[10px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition cursor-pointer"
            >
              {showDevTools ? 'بستن ابزار تست توسعه‌دهنده' : 'ابزار تست وضعیت لایسنس (ویژه توسعه‌دهنده)'}
            </button>

            {showDevTools && (
              <div className="w-full mt-2 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[10px] space-y-1.5 animate-in fade-in">
                <div className="font-bold text-slate-700 dark:text-slate-300">تست وضعیت‌های مختلف:</div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetTrialForTesting();
                      setCurrentLicense(getLicenseInfo());
                      setSuccessNotice('دوره تست ۱۰ روزه مجدداً از امروز آغاز شد.');
                      if (onLicenseChanged) onLicenseChanged();
                    }}
                    className="p-1.5 rounded-lg bg-amber-500 text-white font-bold hover:bg-amber-600 transition cursor-pointer"
                  >
                    شروع تست ۱۰ روزه
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      expireTrialForTesting();
                      setCurrentLicense(getLicenseInfo());
                      setSuccessNotice('مهلت آزمایشی منقضی شد.');
                      if (onLicenseChanged) onLicenseChanged();
                    }}
                    className="p-1.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 transition cursor-pointer"
                  >
                    اتمام مهلت تست
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      activateProPlan('lifetime');
                      setCurrentLicense(getLicenseInfo());
                      setSuccessNotice('لایسنس مادام‌العمر فعال شد.');
                      if (onLicenseChanged) onLicenseChanged();
                    }}
                    className="p-1.5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition cursor-pointer"
                  >
                    لایسنس دائمی
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
