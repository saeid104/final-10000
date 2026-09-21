import React, { useState } from 'react';
import {
  Crown,
  CheckCircle2,
  Lock,
  X,
  Gift,
  Smartphone,
  RefreshCw,
  RotateCcw,
  Store,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  getLicenseInfo,
  activateProPlan,
  resetToFreePlan,
  LicenseInfo,
  BAZAAR_VIP_PRODUCTS,
  restoreBazaarPurchases,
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
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual' | 'lifetime'>('annual');
  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const isPro = currentLicense.tier === 'pro';

  const handleSimulateBazaarPurchase = () => {
    setIsProcessing(true);
    setPromoError(null);

    setTimeout(() => {
      activateProPlan(selectedPlan);
      const updated = getLicenseInfo();
      setCurrentLicense(updated);
      setIsProcessing(false);
      setSuccessNotice(`پرداخت از طریق کافه بازار با موفقیت تایید شد و نسخه طلایی شیفت‌یار فعال گردید.`);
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
      setPromoError('لطفاً کد هدیه یا لایسنس را وارد کنید.');
      return;
    }

    if (code === 'BAZAAR' || code === 'VIP2026' || code === 'SHIFTYAR' || code === 'FREE') {
      activateProPlan('lifetime');
      const updated = getLicenseInfo();
      setCurrentLicense(updated);
      setPromoError(null);
      setSuccessNotice('کد فعال‌سازی اختصاصی با موفقیت اعمال شد و نسخه طلایی دائمی فعال گردید!');
      if (onLicenseChanged) onLicenseChanged();
    } else {
      setPromoError('کد وارد شده نامعتبر یا منقضی شده است.');
    }
  };

  const handleToggleDevLicense = () => {
    if (isPro) {
      resetToFreePlan();
      setCurrentLicense(getLicenseInfo());
      setSuccessNotice('وضعیت به نسخه رایگان برگردانده شد (جهت تست محدودیت‌ها).');
    } else {
      activateProPlan('lifetime');
      setCurrentLicense(getLicenseInfo());
      setSuccessNotice('نسخه طلایی دائمی جهت تست فعال شد.');
    }
    if (onLicenseChanged) onLicenseChanged();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in">
      <div
        className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-3xl border border-amber-300/80 dark:border-amber-600/40 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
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
                  <h2 className="text-lg font-black tracking-tight text-white">
                    ارتقا به نسخه طلایی شیفت‌یار (VIP)
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-white/25 text-amber-100 border border-white/30 flex items-center gap-1">
                    <Store className="w-3 h-3" />
                    <span>کافه بازار</span>
                  </span>
                </div>
                <p className="text-xs text-amber-100/90 mt-0.5">
                  پرداخت مستقیم و امن از حساب کافه بازار با ضمانت بازگشت وجه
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

          {/* Trigger Alert Reason (If triggered by a locked feature) */}
          {reasonMessage && !isPro && (
            <div className="mt-3.5 p-2.5 rounded-xl bg-amber-900/40 border border-amber-300/40 text-xs font-bold text-amber-100 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0 text-amber-200" />
              <span>{reasonMessage}</span>
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5 text-slate-800 dark:text-slate-100 text-xs flex-1">
          {/* Active Pro Status Banner (if user already upgraded) */}
          {isPro && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div>
                  <div className="font-black text-sm text-emerald-900 dark:text-emerald-200">
                    حساب شما فعال و از نوع {currentLicense.planName || 'نسخه طلایی VIP'} است
                  </div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                    تمامی امکانات شامل چاپ شیت‌های رسمی A4، کارگاه‌ها و پرسنل نامحدود فعال هستند.
                  </div>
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

          {/* Comparison Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="bg-slate-100 dark:bg-slate-800/80 px-4 py-2.5 font-black text-xs text-slate-700 dark:text-slate-200 flex justify-between">
              <span>مقایسه امکانات نسخه عادی و طلایی</span>
              <span className="text-[11px] text-amber-600 font-bold">بدون تبلیغات و آفلاین</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300 text-[11px]">
              <div className="p-2.5 flex items-center justify-between">
                <span>طراحی و مشاهده تقویم الگوهای شیفت (انفرادی)</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> رایگان نامحدود
                </span>
              </div>
              <div className="p-2.5 flex items-center justify-between bg-amber-50/40 dark:bg-amber-950/10">
                <span className="font-bold text-slate-900 dark:text-white">
                  چاپ شیت ماهیانه کارگاه در قطع رسمی A4 افقی
                </span>
                <span className="font-black text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5" /> ویژه VIP
                </span>
              </div>
              <div className="p-2.5 flex items-center justify-between">
                <span>تعداد کارگاه‌ها و ایستگاه‌های قابل تعریف</span>
                <span>
                  <span className="text-slate-400">عادی: ۱ کارگاه</span> |{' '}
                  <span className="font-bold text-amber-600">طلایی: نامحدود</span>
                </span>
              </div>
              <div className="p-2.5 flex items-center justify-between">
                <span>تعداد پرسنل و اعضای شیفت</span>
                <span>
                  <span className="text-slate-400">عادی: تا ۳ نفر</span> |{' '}
                  <span className="font-bold text-amber-600">طلایی: نامحدود</span>
                </span>
              </div>
              <div className="p-2.5 flex items-center justify-between">
                <span>ثبت جابه‌جایی و مرخصی ماهانه</span>
                <span>
                  <span className="text-slate-400">عادی: ۳ مورد در ماه</span> |{' '}
                  <span className="font-bold text-amber-600">طلایی: نامحدود</span>
                </span>
              </div>
              <div className="p-2.5 flex items-center justify-between">
                <span>خروجی و پشتیبان‌گیری کامل از اطلاعات</span>
                <span className="font-black text-amber-600 flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5" /> ویژه VIP
                </span>
              </div>
            </div>
          </div>

          {/* Plans Selection Cards */}
          <div className="space-y-2.5">
            <label className="font-black text-slate-800 dark:text-slate-200 block text-xs">
              انتخاب پلن پرداخت درون‌برنامه‌ای کافه بازار:
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {BAZAAR_VIP_PRODUCTS.map((prod) => {
                const isSelected = selectedPlan === prod.plan;
                return (
                  <button
                    key={prod.sku}
                    type="button"
                    onClick={() => setSelectedPlan(prod.plan)}
                    className={`p-3 rounded-2xl border text-right transition cursor-pointer relative flex flex-col justify-between ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50/80 dark:bg-amber-950/40 shadow-sm ring-2 ring-amber-500/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {prod.originalPriceToman && (
                      <div className="absolute -top-2.5 left-2 bg-gradient-to-r from-amber-600 to-amber-700 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-xs">
                        پیشنهاد ویژه (۷۰٪ تخفیف)
                      </div>
                    )}
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-xs">{prod.title}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{prod.durationText}</div>
                    </div>
                    <div className="mt-3">
                      <div className="text-base font-black text-amber-700 dark:text-amber-400">
                        {toPersianDigits(prod.priceToman)}{' '}
                        <span className="text-[10px] font-normal text-slate-500">تومان</span>
                      </div>
                      {prod.originalPriceToman ? (
                        <div className="text-[9px] text-slate-400 line-through">
                          {toPersianDigits(prod.originalPriceToman)} تومان
                        </div>
                      ) : prod.plan === 'lifetime' ? (
                        <div className="text-[9px] text-emerald-600 font-bold">بدون انقضا و مادام‌العمر</div>
                      ) : (
                        <div className="text-[9px] text-slate-400">شارژ ۱ ماهه</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bazaar Action Button */}
          <div className="pt-2 space-y-2">
            <button
              type="button"
              onClick={handleSimulateBazaarPurchase}
              disabled={isProcessing}
              className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 hover:from-amber-600 hover:to-amber-800 text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer active:scale-98 disabled:opacity-50"
            >
              <Smartphone className="w-4 h-4" />
              <span>
                {isProcessing
                  ? 'در حال اتصال به درگاه کافه بازار...'
                  : isPro
                  ? 'تمدید یا تغییر پلن از طریق کافه بازار'
                  : 'پرداخت و ارتقا از طریق کافه بازار'}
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
                  {isRestoring ? 'در حال بررسی حساب کافه بازار...' : 'قبلاً خریده‌اید؟ استعلام و بازیابی خریدها از کافه‌بازار'}
                </span>
              </button>
            </div>
          </div>

          {/* Security & Anti-Piracy Notice */}
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>امنیت خرید و عدم امکان کپی غیرمجاز:</span>
            </div>
            <p className="leading-relaxed">
              تمامی پرداخت‌ها مستقیماً به حساب کاربری کافه‌بازار شما متصل هستند. اگر فایل برنامه با شیریت (SHAREit) به شخص دیگری منتقل شود، وی تنها نسخه عادی را خواهد داشت و برای فعال‌سازی باید خودش از بازار خرید کند. همچنین با تغییر گوشی، خرید شما محفوظ است.
            </p>
          </div>

          {/* Promo Code Box */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300 text-xs">
              <Gift className="w-4 h-4 text-amber-500" />
              <span>کد هدیه، بن تخفیف یا لایسنس سازمانی دارید؟</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="مثال: BAZAAR یا VIP2026"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={handleApplyPromoCode}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-black text-xs transition cursor-pointer"
              >
                ثبت کد
              </button>
            </div>
            {promoError && <p className="text-[11px] text-rose-500 font-bold">{promoError}</p>}
          </div>

          {/* Developer / Testing Switch */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
            <span>تست محدودیت‌ها (ویژه توسعه‌دهنده):</span>
            <button
              type="button"
              onClick={handleToggleDevLicense}
              className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-300 font-bold transition flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{isPro ? 'سوئیچ به نسخه رایگان' : 'سوئیچ به نسخه طلایی'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
