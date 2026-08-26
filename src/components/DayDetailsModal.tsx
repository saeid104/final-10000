import React, { useState } from 'react';
import {
  X,
  Calendar,
  ArrowRightLeft,
  Sun,
  Moon,
  Coffee,
  HeartHandshake,
  FileText,
  Trash2,
  Check,
  CheckCircle2,
  Clock,
  Sparkles,
  AlertCircle,
  Users,
  User,
} from 'lucide-react';
import { ShiftProfile, DayOverride, ShiftPatternStep } from '../types';
import {
  formatJalaliReadable,
  toPersianDigits,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
} from '../utils/jalali';
import { getHolidayForDay, getEventForDay } from '../utils/holidays';
import { resolveShiftForDate } from '../utils/patternEngine';

interface DayDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  year: number;
  month: number;
  day: number;
  activeProfile: ShiftProfile;
  allProfiles: ShiftProfile[];
  currentOverride?: DayOverride;
  onSaveOverride: (override: DayOverride) => void;
  onDeleteOverride: (overrideId: string) => void;
  onSelectProfile: (profileId: string) => void;
}

export const DayDetailsModal: React.FC<DayDetailsModalProps> = ({
  isOpen,
  onClose,
  year,
  month,
  day,
  activeProfile,
  allProfiles,
  currentOverride,
  onSaveOverride,
  onDeleteOverride,
  onSelectProfile,
}) => {
  const [activeAction, setActiveAction] = useState<
    'view' | 'leave' | 'swap' | 'custom' | 'note'
  >(
    currentOverride
      ? (currentOverride.type as any)
      : 'view'
  );

  // Form states
  const [selectedTargetProfileId, setSelectedTargetProfileId] = useState<string>(activeProfile.id);
  const [leaveType, setLeaveType] = useState<DayOverride['leaveType']>(
    currentOverride?.leaveType || 'annual'
  );
  const [swapPerson, setSwapPerson] = useState(
    currentOverride?.swapPerson || ''
  );
  const [swapDirection, setSwapDirection] = useState<
    DayOverride['swapDirection']
  >(currentOverride?.swapDirection || 'take_shift');
  const [swapStartTime, setSwapStartTime] = useState(
    currentOverride?.startTime || '07:00'
  );
  const [swapEndTime, setSwapEndTime] = useState(
    currentOverride?.endTime || '19:00'
  );
  const [noteText, setNoteText] = useState(currentOverride?.noteText || '');

  if (!isOpen) return null;

  const targetDate = { year, month, day };
  const weekdayIdx = getWeekdayIndex(targetDate);
  const weekdayName = WEEKDAY_NAMES_FA[weekdayIdx];
  const holiday = getHolidayForDay(month, day);
  const event = getEventForDay(month, day);

  const targetProfile =
    allProfiles.find((p) => p.id === selectedTargetProfileId) || activeProfile;

  const resolved = resolveShiftForDate(
    targetProfile,
    targetDate,
    currentOverride ? [currentOverride] : []
  );

  const handleSaveLeave = (e: React.FormEvent) => {
    e.preventDefault();
    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'leave',
      leaveType,
      noteText,
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    onClose();
  };

  const handleSaveSwap = (e: React.FormEvent) => {
    e.preventDefault();
    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'swap',
      swapPerson: swapPerson.trim() || 'همکار',
      swapDirection,
      startTime: swapStartTime,
      endTime: swapEndTime,
      noteText,
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    onClose();
  };

  const handleSaveNoteOnly = (e: React.FormEvent) => {
    e.preventDefault();
    const newOverride: DayOverride = {
      id: currentOverride?.id || `override-${targetProfile.id}-${year}-${month}-${day}`,
      profileId: targetProfile.id,
      jalaliYear: year,
      jalaliMonth: month,
      jalaliDay: day,
      type: 'note',
      noteText,
      createdAt: new Date().toISOString(),
    };
    onSaveOverride(newOverride);
    onClose();
  };

  const handleClearOverride = () => {
    if (currentOverride) {
      onDeleteOverride(currentOverride.id);
    }
    onClose();
  };

  // Other colleagues for quick swap picking
  const otherColleagues = allProfiles.filter((p) => p.id !== targetProfile.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden my-4 text-right animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-blue-900 text-white flex items-center justify-center font-bold">
              <Calendar className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {weekdayName} {toPersianDigits(day)} {MONTH_NAMES_FA[month - 1]} {toPersianDigits(year)}
              </h3>
              <p className="text-[11px] text-slate-400">
                وضعیت شیفت {targetProfile.personName} ({targetProfile.name})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
          {/* Personnel Switcher inside Modal */}
          {allProfiles.length > 1 && (
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                پرسنل هدف برای ثبت اطلاعات:
              </label>
              <select
                value={selectedTargetProfileId}
                onChange={(e) => {
                  setSelectedTargetProfileId(e.target.value);
                  onSelectProfile(e.target.value);
                }}
                className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-800 dark:text-white"
              >
                {allProfiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.personName} - {p.name} ({p.companyName || 'شرکت'})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Iranian Holiday / Commemoration Notice */}
          {holiday ? (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-center gap-2.5 text-rose-800 dark:text-rose-300">
              <span className="px-2 py-0.5 rounded-lg bg-rose-500 text-white font-bold text-[10px]">
                تعطیل رسمی
              </span>
              <span className="font-bold text-xs">{holiday.title}</span>
            </div>
          ) : event ? (
            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span className="text-[10px] font-bold text-slate-500">مناسبت:</span>
              <span className="text-xs">{event.title}</span>
            </div>
          ) : null}

          {/* Current Day Shift Status Summary Card */}
          <div
            className="p-4 rounded-2xl border text-white shadow-xs space-y-2 relative overflow-hidden"
            style={{
              backgroundColor: resolved.displayColor,
              borderColor: resolved.displayColor,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold bg-black/20 backdrop-blur-xs px-2.5 py-1 rounded-xl">
                {resolved.displayTitle}
              </span>
              <span className="text-xs font-mono font-bold">
                {resolved.displayTime}
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px] text-white/90 pt-1 border-t border-white/20">
              <span>کارگاه / شرکت: {targetProfile.companyName || 'مشخص نشده'}</span>
              <span>
                {resolved.isOff ? 'روز استراحت' : 'روز کاری'}
              </span>
            </div>

            {resolved.override && (
              <div className="text-[11px] bg-white/20 p-2 rounded-xl text-white font-medium">
                {resolved.override.type === 'leave' && '✈️ مرخصی برای این روز ثبت شده است.'}
                {resolved.override.type === 'swap' && `🔄 جابجایی شیفت با ${resolved.override.swapPerson || 'همکار'}`}
                {resolved.override.noteText && (
                  <p className="mt-1 text-[10px] opacity-95">
                    یادداشت: {resolved.override.noteText}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Action Tabs for this day */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 dark:text-white">
                ثبت مرخصی، جابجایی یا یادداشت کاری:
              </label>
              {currentOverride && (
                <button
                  type="button"
                  onClick={handleClearOverride}
                  className="text-rose-500 hover:text-rose-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف تغییرات و بازگشت به الگو</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setActiveAction('leave')}
                className={`py-2 rounded-xl font-bold transition-all text-xs flex items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'leave'
                    ? 'bg-white dark:bg-slate-900 text-pink-600 dark:text-pink-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>✈️ مرخصی</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('swap')}
                className={`py-2 rounded-xl font-bold transition-all text-xs flex items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'swap'
                    ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>🔄 جابجایی شیفت</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveAction('note')}
                className={`py-2 rounded-xl font-bold transition-all text-xs flex items-center justify-center gap-1 cursor-pointer ${
                  activeAction === 'note'
                    ? 'bg-white dark:bg-slate-900 text-blue-900 dark:text-sky-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>📝 یادداشت</span>
              </button>
            </div>

            {/* Sub-form: Leave (مرخصی) */}
            {activeAction === 'leave' && (
              <form
                onSubmit={handleSaveLeave}
                className="p-4 rounded-2xl bg-pink-50/60 dark:bg-pink-950/20 border border-pink-200 dark:border-pink-900/50 space-y-3 animate-in fade-in"
              >
                <div>
                  <span className="text-[11px] font-bold text-pink-900 dark:text-pink-300 block mb-1">
                    نوع مرخصی برای {targetProfile.personName}:
                  </span>
                  <select
                    value={leaveType}
                    onChange={(e) => setLeaveType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-800 rounded-xl font-bold"
                  >
                    <option value="annual">مرخصی استحقاقی (روزانه)</option>
                    <option value="sick">مرخصی استعلاجی (پزشکی)</option>
                    <option value="unpaid">مرخصی بدون حقوق</option>
                    <option value="hourly">مرخصی ساعتی</option>
                  </select>
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">
                    توضیحات مرخصی (اختیاری):
                  </span>
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="مثلاً: هماهنگ‌شده با سرپرست نوبت"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-800 rounded-xl"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                  >
                    ثبت مرخصی در تقویم
                  </button>
                </div>
              </form>
            )}

            {/* Sub-form: Shift Swap (جابجایی شیفت) */}
            {activeAction === 'swap' && (
              <form
                onSubmit={handleSaveSwap}
                className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 space-y-3 animate-in fade-in"
              >
                <div>
                  <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 block mb-1">
                    جهت جابجایی شیفت:
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSwapDirection('take_shift')}
                      className={`p-2 rounded-xl border text-center font-bold text-xs cursor-pointer ${
                        swapDirection === 'take_shift'
                          ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-amber-200 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      من بجای همکار می‌روم (اضافه کار)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSwapDirection('give_shift')}
                      className={`p-2 rounded-xl border text-center font-bold text-xs cursor-pointer ${
                        swapDirection === 'give_shift'
                          ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-amber-200 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      همکار بجای من می‌آید (من آف می‌شوم)
                    </button>
                  </div>
                </div>

                {/* Pick from registered colleagues */}
                {otherColleagues.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 block mb-1">
                      انتخاب سریع از لیست همکاران ثبت‌شده:
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {otherColleagues.map((colleague) => (
                        <button
                          key={colleague.id}
                          type="button"
                          onClick={() => setSwapPerson(colleague.personName)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                            swapPerson === colleague.personName
                              ? 'bg-amber-500 text-white border-amber-600'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                          }`}
                        >
                          {colleague.personName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    نام همکار طرف جابجایی:
                  </span>
                  <input
                    type="text"
                    value={swapPerson}
                    onChange={(e) => setSwapPerson(e.target.value)}
                    placeholder="مثلاً: آقای رضایی"
                    required
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-1">از ساعت:</span>
                    <input
                      type="time"
                      value={swapStartTime}
                      onChange={(e) => setSwapStartTime(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-1">تا ساعت:</span>
                    <input
                      type="time"
                      value={swapEndTime}
                      onChange={(e) => setSwapEndTime(e.target.value)}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-lg text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                  >
                    ثبت جابجایی شیفت
                  </button>
                </div>
              </form>
            )}

            {/* Sub-form: Note only */}
            {activeAction === 'note' && (
              <form
                onSubmit={handleSaveNoteOnly}
                className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/50 space-y-3 animate-in fade-in"
              >
                <div>
                  <span className="text-[11px] font-bold text-blue-900 dark:text-sky-300 block mb-1">
                    یادداشت کاری یا وظایف شیفت:
                  </span>
                  <textarea
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    rows={3}
                    placeholder="مثلاً: تحویل گزارش شیفت شب به مهندس ناظر، بازدید از مخازن..."
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded-xl"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                  >
                    ذخیره یادداشت روز
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
