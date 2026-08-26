import React, { useState } from 'react';
import {
  Plus,
  Calendar,
  ArrowRightLeft,
  Sun,
  Moon,
  Trash2,
  Filter,
  FileText,
  Clock,
  Sparkles,
  Plane,
  HeartHandshake,
  CheckCircle2,
  Users,
  UserCheck,
} from 'lucide-react';
import { ShiftProfile, DayOverride } from '../types';
import {
  toPersianDigits,
  MONTH_NAMES_FA,
  getTodayJalali,
  formatJalaliReadable,
} from '../utils/jalali';
import { DayDetailsModal } from './DayDetailsModal';
import { LeaveBalanceTracker } from './LeaveBalanceTracker';

interface SwapsAndLeavesTabProps {
  profiles: ShiftProfile[];
  activeProfileId: string;
  dayOverrides: DayOverride[];
  onSaveOverride: (override: DayOverride) => void;
  onDeleteOverride: (id: string) => void;
  onSelectProfile: (id: string) => void;
}

export const SwapsAndLeavesTab: React.FC<SwapsAndLeavesTabProps> = ({
  profiles,
  activeProfileId,
  dayOverrides,
  onSaveOverride,
  onDeleteOverride,
  onSelectProfile,
}) => {
  const today = getTodayJalali();
  const [filterType, setFilterType] = useState<'all' | 'leave' | 'swap' | 'note'>('all');
  const [selectedYear, setSelectedYear] = useState(today.year);
  const [selectedMonth, setSelectedMonth] = useState(today.month);
  const [selectedDay, setSelectedDay] = useState(today.day);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOverride, setEditingOverride] = useState<DayOverride | undefined>(undefined);

  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) || profiles[0];

  // Filter overrides for current profile
  const profileOverrides = dayOverrides.filter(
    (o) => o.profileId === activeProfile.id
  );

  const filteredOverrides = profileOverrides.filter((o) => {
    if (filterType === 'all') return true;
    return o.type === filterType;
  });

  const handleOpenAdd = () => {
    setEditingOverride(undefined);
    setIsModalOpen(true);
  };

  const handleEdit = (override: DayOverride) => {
    setSelectedYear(override.jalaliYear);
    setSelectedMonth(override.jalaliMonth);
    setSelectedDay(override.jalaliDay);
    setEditingOverride(override);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-4 pb-20 animate-in fade-in duration-300">
      {/* Registered Personnel Selector Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-400 flex items-center justify-center font-bold">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                لیست پرسنل و همکاران ثبت‌شده ({toPersianDigits(profiles.length)} نفر)
              </h3>
              <p className="text-[11px] text-slate-400">
                انتخاب پرسنل جهت ثبت یا مشاهده سوابق مرخصی، جابجایی و مانده مرخصی سالیانه
              </p>
            </div>
          </div>
        </div>

        {/* Personnel Pills List */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          {profiles.map((p) => {
            const isSelected = p.id === activeProfile.id;
            const pOverridesCount = dayOverrides.filter((o) => o.profileId === p.id).length;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectProfile(p.id)}
                className={`px-3.5 py-2 rounded-2xl font-bold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-blue-900 text-white shadow-md ring-2 ring-blue-500/50'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: p.colorTheme || '#3b82f6' }}
                />
                <span>{p.personName || p.name}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {toPersianDigits(pOverridesCount)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Leave Balance Tracker (Iranian Labor Law) */}
      <LeaveBalanceTracker
        activeProfile={activeProfile}
        dayOverrides={dayOverrides}
        currentYear={today.year}
      />

      {/* Top Banner & Quick Action */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <HeartHandshake className="w-5 h-5 text-amber-500" />
              <span>مدیریت جابجایی شیفت، مرخصی‌ها و یادداشت‌ها</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              ثبت استثناها، تعویض نوبت با همکاران، مرخصی استحقاقی/استعلاجی و یادداشت روزها برای {activeProfile.personName}
            </p>
          </div>

          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-blue-900 hover:bg-blue-800 text-white text-xs font-black rounded-2xl shadow-sm transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ ثبت جابجایی یا مرخصی جدید</span>
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 overflow-x-auto text-xs">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
              filterType === 'all'
                ? 'bg-blue-900 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            همه موارد ({toPersianDigits(profileOverrides.length)})
          </button>

          <button
            onClick={() => setFilterType('leave')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 cursor-pointer ${
              filterType === 'leave'
                ? 'bg-pink-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            <span>✈️ مرخصی‌ها</span>
            <span>(</span>
            {toPersianDigits(profileOverrides.filter((o) => o.type === 'leave').length)}
            <span>)</span>
          </button>

          <button
            onClick={() => setFilterType('swap')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 cursor-pointer ${
              filterType === 'swap'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            <span>🔄 جابجایی با همکار</span>
            <span>(</span>
            {toPersianDigits(profileOverrides.filter((o) => o.type === 'swap').length)}
            <span>)</span>
          </button>

          <button
            onClick={() => setFilterType('note')}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1 cursor-pointer ${
              filterType === 'note'
                ? 'bg-slate-700 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            <span>📝 یادداشت‌ها</span>
            <span>(</span>
            {toPersianDigits(profileOverrides.filter((o) => o.type === 'note').length)}
            <span>)</span>
          </button>
        </div>
      </div>

      {/* Overrides Cards List */}
      {filteredOverrides.length > 0 ? (
        <div className="space-y-3">
          {filteredOverrides.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm flex items-center justify-between gap-3 hover:border-blue-900 transition-all"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-blue-900 dark:text-sky-400" />
                    <span>
                      {toPersianDigits(item.jalaliDay)} {MONTH_NAMES_FA[item.jalaliMonth - 1]} {toPersianDigits(item.jalaliYear)}
                    </span>
                  </span>

                  {item.type === 'leave' && (
                    <span className="px-2.5 py-0.5 rounded-xl bg-pink-100 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 font-bold text-[11px] border border-pink-200 dark:border-pink-800">
                      مرخصی {item.leaveType === 'sick' ? 'استعلاجی' : item.leaveType === 'unpaid' ? 'بدون حقوق' : 'استحقاقی'}
                    </span>
                  )}

                  {item.type === 'swap' && (
                    <span className="px-2.5 py-0.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold text-[11px] border border-amber-200 dark:border-amber-800">
                      🔄 جابجایی با {item.swapPerson || 'همکار'}
                    </span>
                  )}

                  {item.type === 'note' && (
                    <span className="px-2.5 py-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[11px]">
                      📝 یادداشت کاری
                    </span>
                  )}
                </div>

                {item.type === 'swap' && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    {item.swapDirection === 'take_shift'
                      ? `من بجای ${item.swapPerson} سر شیفت رفتم (ساعت: ${item.startTime || '07:00'} تا ${item.endTime || '19:00'})`
                      : `${item.swapPerson} بجای من سر شیفت آمد (من در استراحت بودم)`}
                  </p>
                )}

                {item.noteText && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                    توضیحات: {item.noteText}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleEdit(item)}
                  className="p-2 text-xs font-bold text-blue-900 dark:text-sky-300 bg-blue-50 dark:bg-blue-950 hover:bg-blue-100 rounded-xl transition-colors cursor-pointer"
                >
                  ویرایش
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteOverride(item.id)}
                  className="p-2 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                  title="حذف"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            موردی برای {activeProfile.personName} ثبت نشده است
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            شما می‌توانید برای روزهای شیفت یا استراحت خود مرخصی، جابجایی با همکار و یادداشت‌های مهم کاری را ثبت کنید.
          </p>
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-blue-900 text-white font-bold text-xs rounded-xl hover:bg-blue-800 transition-colors cursor-pointer"
          >
            + ثبت اولین جابجایی یا مرخصی
          </button>
        </div>
      )}

      {/* Day Details Modal */}
      {isModalOpen && (
        <DayDetailsModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          year={selectedYear}
          month={selectedMonth}
          day={selectedDay}
          activeProfile={activeProfile}
          allProfiles={profiles}
          currentOverride={editingOverride}
          onSaveOverride={onSaveOverride}
          onDeleteOverride={onDeleteOverride}
          onSelectProfile={onSelectProfile}
        />
      )}
    </div>
  );
};
