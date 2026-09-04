import React from 'react';
import { X, HeartHandshake, Sparkles, Moon } from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import { HealthAdvisor } from './HealthAdvisor';
import { useModalBackButton } from '../utils/backButtonManager';

interface SleepEnergyModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProfile: ShiftProfile;
  dayOverrides: DayOverride[];
  onOpenAlarmConfig?: () => void;
}

export const SleepEnergyModal: React.FC<SleepEnergyModalProps> = ({
  isOpen,
  onClose,
  activeProfile,
  dayOverrides,
  onOpenAlarmConfig,
}) => {
  useModalBackButton(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-4xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col my-auto text-right">
        {/* Modal Top Bar */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-md shadow-indigo-500/20">
              <Moon className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>دستیار جامع سلامت، خواب و بیوریتم شیفت‌کاران</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold">
                  کاربردی
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ماشین‌حساب هوشمند چرخه‌های خواب، ردیاب کافئین و هیدراتاسیون، تایمر چرت و کارنامه ماهانه سلامت
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
            title="بستن پنجره"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
          <HealthAdvisor
            activeProfile={activeProfile}
            dayOverrides={dayOverrides}
            onOpenAlarmConfig={() => {
              onClose();
              if (onOpenAlarmConfig) {
                onOpenAlarmConfig();
              }
            }}
          />
        </div>
      </div>
    </div>
  );
};
