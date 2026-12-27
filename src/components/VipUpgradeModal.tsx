import React from 'react';
import { X } from 'lucide-react';
import { getLicenseInfo } from '../utils/licenseManager';
import { useModalBackButton } from '../utils/backButtonManager';

interface VipUpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLicenseChanged?: () => void;
  reasonMessage?: string;
}

export const VipUpgradeModal: React.FC<VipUpgradeModalProps> = ({
  isOpen,
  onClose,
  reasonMessage,
}) => {
  useModalBackButton(isOpen, onClose);
  if (!isOpen) return null;

  const license = getLicenseInfo();

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="license-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3">
          <h2 id="license-title" className="text-lg font-bold text-slate-900 dark:text-white">وضعیت دسترسی</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="rounded-lg p-2 text-slate-600 dark:text-slate-300">
            <X size={22} />
          </button>
        </div>
        <p className="mt-4 text-sm leading-7 text-slate-700 dark:text-slate-200">
          {license.isLifetime ? 'دسترسی دائمی در این دستگاه ثبت شده است.' : 'امکانات برنامه در این نسخه در دسترس هستند.'}
        </p>
        {reasonMessage && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{reasonMessage}</p>}
        <p className="mt-3 text-sm leading-7 text-slate-700 dark:text-slate-200">
          خرید و بازیابی خرید از کافه‌بازار هنوز در این نسخه راه‌اندازی نشده است.
        </p>
        <button type="button" onClick={onClose} className="mt-5 w-full rounded-xl bg-blue-700 px-4 py-3 font-bold text-white">
          متوجه شدم
        </button>
      </div>
    </div>
  );
};
