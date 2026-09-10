import React from 'react';
import { Phone, CheckCircle2, AlertCircle } from 'lucide-react';
import { toPersianDigits, toEnglishDigits } from '../utils/jalali';

export interface IranMobileInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  id?: string;
  className?: string;
  disabled?: boolean;
  name?: string;
}

/**
 * Validates an Iranian mobile number:
 * Must be empty (if optional) or exactly 11 digits starting with "09"
 */
export function validateIranMobile(phone: string | undefined | null): {
  isValid: boolean;
  cleanPhone: string;
  message: string;
} {
  if (!phone || !phone.trim()) {
    return { isValid: true, cleanPhone: '', message: '' };
  }

  const clean = toEnglishDigits(phone).replace(/\D/g, '');

  if (!clean.startsWith('09')) {
    return {
      isValid: false,
      cleanPhone: clean,
      message: 'شماره موبایل باید با ۰۹ شروع شود (مثال: ۰۹۱۲۳۴۵۶۷۸۹)',
    };
  }

  if (clean.length < 11) {
    const remaining = 11 - clean.length;
    return {
      isValid: false,
      cleanPhone: clean,
      message: `شماره موبایل ناقص است (${toPersianDigits(clean.length)} از ۱۱ رقم - ${toPersianDigits(remaining)} رقم دیگر وارد کنید)`,
    };
  }

  if (clean.length > 11) {
    return {
      isValid: false,
      cleanPhone: clean.slice(0, 11),
      message: 'شماره موبایل حداکثر باید ۱۱ رقم باشد',
    };
  }

  return {
    isValid: true,
    cleanPhone: clean,
    message: 'شماره موبایل ۱۱ رقمی معتبر است',
  };
}

export const IranMobileInput: React.FC<IranMobileInputProps> = ({
  value,
  onChange,
  label = 'شماره موبایل (جهت تماس و سرویس):',
  placeholder = 'مثال: 09121110001',
  required = false,
  id,
  className = '',
  disabled = false,
  name = 'mobilePhone',
}) => {
  const cleanValue = toEnglishDigits(value || '').replace(/\D/g, '').slice(0, 11);
  const validation = validateIranMobile(cleanValue);
  const isStarted = cleanValue.length > 0;
  const isComplete = cleanValue.length === 11 && cleanValue.startsWith('09');
  const isInvalid = isStarted && !isComplete;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Normalize Persian/Arabic digits and filter non-digits
    const english = toEnglishDigits(raw);
    const digitsOnly = english.replace(/\D/g, '').slice(0, 11);
    onChange(digitsOnly);
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <div className="flex items-center justify-between gap-1 flex-wrap">
          <label
            htmlFor={id}
            className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
          >
            <Phone className="w-3.5 h-3.5 text-blue-900 dark:text-sky-400" />
            <span>{label}</span>
            {required && <span className="text-rose-500 font-black">*</span>}
          </label>

          {isStarted && (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-md font-mono ${
                isComplete
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {toPersianDigits(cleanValue.length)} / {toPersianDigits(11)} رقم
            </span>
          )}
        </div>
      )}

      <div className="relative">
        <input
          id={id}
          name={name}
          type="tel"
          inputMode="numeric"
          pattern="09[0-9]{9}"
          autoComplete="tel"
          maxLength={11}
          disabled={disabled}
          value={cleanValue}
          onChange={handleChange}
          placeholder={placeholder}
          dir="ltr"
          className={`w-full px-3 py-2.5 rounded-xl border text-sm font-mono font-bold transition-all focus:outline-none focus:ring-2 ${
            isComplete
              ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-100 focus:ring-emerald-400'
              : isInvalid
              ? 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20 text-amber-900 dark:text-amber-100 focus:ring-amber-400'
              : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:ring-blue-400'
          }`}
        />

        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none flex items-center gap-1">
          {isComplete && (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-in zoom-in-50" />
          )}
          {isInvalid && (
            <AlertCircle className="w-4 h-4 text-amber-500 dark:text-amber-400 animate-in zoom-in-50" />
          )}
        </div>
      </div>

      {/* Real-time Status Feedback */}
      {isStarted ? (
        <div className="flex items-center gap-1.5 text-[11px] pt-0.5">
          {isComplete ? (
            <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
              <span>✓</span>
              <span>شماره موبایل ۱۱ رقمی معتبر است</span>
            </span>
          ) : (
            <span className="text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>{validation.message}</span>
            </span>
          )}
        </div>
      ) : (
        <p className="text-[10px] text-slate-400 dark:text-slate-500">
          شماره موبایل استاندارد ۱۱ رقمی ایران شروع با ۰۹ (صفحه‌کلید عددی خودکار)
        </p>
      )}
    </div>
  );
};
