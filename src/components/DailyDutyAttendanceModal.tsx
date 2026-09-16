import React, { useState, useMemo } from 'react';
import {
  X,
  Printer,
  Copy,
  Calendar,
  ChevronRight,
  ChevronLeft,
  Sun,
  Moon,
  Palmtree,
  CheckCircle2,
  Users,
  Building2,
  FileSpreadsheet,
  ArrowRightLeft,
  Clock,
  Download,
  ShieldCheck,
  Wrench,
  AlertTriangle,
} from 'lucide-react';
import {
  Workshop,
  WorkshopStaffMember,
  WorkshopDayOverride,
  GroupRosterConfig,
} from '../types';
import {
  getTodayJalali,
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getWeekdayIndex,
  toPersianDigits,
  JalaliDateObj,
} from '../utils/jalali';
import {
  resolveDayAttendanceForGroup,
  getShiftKindMeta,
  DEFAULT_ROSTER_CONFIG,
} from '../utils/rosterCalculator';
import { useModalBackButton } from '../utils/backButtonManager';

interface DailyDutyAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  workshops: Workshop[];
  staffList: WorkshopStaffMember[];
  workshopOverrides: WorkshopDayOverride[];
  rosterConfig: GroupRosterConfig;
  initialDate?: JalaliDateObj;
}

export const DailyDutyAttendanceModal: React.FC<DailyDutyAttendanceModalProps> = ({
  isOpen,
  onClose,
  workshops = [],
  staffList = [],
  workshopOverrides = [],
  rosterConfig = DEFAULT_ROSTER_CONFIG,
  initialDate,
}) => {
  useModalBackButton(isOpen, onClose);
  const today = getTodayJalali();

  const [targetDate, setTargetDate] = useState<JalaliDateObj>(initialDate || today);
  const [selectedWorkshopFilter, setSelectedWorkshopFilter] = useState<string>('all');
  const [copySuccess, setCopySuccess] = useState(false);

  const weekdayName = WEEKDAY_NAMES_FA[getWeekdayIndex(targetDate)];

  // Navigation handlers
  const handlePrevDay = () => {
    setTargetDate((prev) => {
      let d = prev.day - 1;
      let m = prev.month;
      let y = prev.year;
      if (d < 1) {
        m = m - 1;
        if (m < 1) {
          m = 12;
          y = y - 1;
        }
        d = m <= 6 ? 31 : m <= 11 ? 30 : 29;
      }
      return { year: y, month: m, day: d };
    });
  };

  const handleNextDay = () => {
    setTargetDate((prev) => {
      const maxDays = prev.month <= 6 ? 31 : prev.month <= 11 ? 30 : 29;
      let d = prev.day + 1;
      let m = prev.month;
      let y = prev.year;
      if (d > maxDays) {
        d = 1;
        m = m + 1;
        if (m > 12) {
          m = 1;
          y = y + 1;
        }
      }
      return { year: y, month: m, day: d };
    });
  };

  const handleGoToday = () => {
    setTargetDate(today);
  };

  const filteredWorkshops = useMemo(() => {
    if (selectedWorkshopFilter === 'all') return workshops;
    return workshops.filter((w) => w.id === selectedWorkshopFilter);
  }, [workshops, selectedWorkshopFilter]);

  // Generate WhatsApp / Messaging plain text summary
  const generateTextMessage = (): string => {
    let text = `📋 *گزارش شیفت و حاضرین کارگاه‌ها*\n`;
    text += `📅 تاریخ: ${weekdayName} ${toPersianDigits(targetDate.day)} ${MONTH_NAMES_FA[targetDate.month - 1]} ${toPersianDigits(targetDate.year)}\n`;
    text += `━━━━━━━━━━━━━━━━━━━━\n\n`;

    filteredWorkshops.forEach((ws) => {
      text += `🏢 *${ws.name}*\n`;
      rosterConfig.groups.forEach((g) => {
        const att = resolveDayAttendanceForGroup(
          ws.id,
          g,
          targetDate,
          staffList,
          workshopOverrides,
          rosterConfig
        );

        const meta = getShiftKindMeta(att.scheduledShiftKind);
        const kindLabel =
          att.scheduledShiftKind === 'DAY_12H'
            ? '☀️ روزکار (۱۲ ساعته)'
            : att.scheduledShiftKind === 'NIGHT_12H'
            ? '🌙 شب‌کار (۱۲ ساعته)'
            : att.scheduledShiftKind === 'SHIFT_24H'
            ? '⏰ شیفت ۲۴ ساعته'
            : att.scheduledShiftKind === 'EVENING_8H'
            ? '🌇 عصرکار (۸ ساعته)'
            : att.scheduledShiftKind === 'OFF'
            ? '🏖️ استراحت / آف'
            : meta?.label || 'شیفت کاری';

        text += `🔹 ${g.name} (${kindLabel}):\n`;
        if (att.workingStaff.length > 0) {
          text += `  • حاضرین: ${att.workingStaff.join('، ')}\n`;
        } else {
          text += `  • پرسنل در شیفت: -\n`;
        }

        if (att.onLeaveStaff.length > 0) {
          const leavesStr = att.onLeaveStaff
            .map((l) => `${l.name} (${l.leaveType === 'hourly' ? `${l.hourlyHours}س ساعتی` : 'مرخصی'})`)
            .join('، ');
          text += `  ⚠️ مرخصی: ${leavesStr}\n`;
        }

        if (att.swappedStaff.length > 0) {
          const swapsStr = att.swappedStaff
            .map((s) => `${s.name} ⟵ جانشین: ${s.substituteName}`)
            .join('، ');
          text += `  🔄 جابجایی: ${swapsStr}\n`;
        }

        if (att.overtimeStaff && att.overtimeStaff.length > 0) {
          const otStr = att.overtimeStaff
            .map((o) => `${o.name} (${toPersianDigits(o.hours || 0)} ساعت)`)
            .join('، ');
          text += `  ⏱️ اضافه‌کاری: ${otStr}\n`;
        }

        if (att.repairStaff && att.repairStaff.length > 0) {
          const repStr = att.repairStaff
            .map(
              (r) =>
                `${r.name} (${
                  r.repairType === 'overhaul'
                    ? 'اورهال'
                    : r.repairType === 'emergency'
                    ? 'تعمیر اضطراری'
                    : r.repairType === 'on_call'
                    ? 'کشیک تعمیرات'
                    : 'تعمیرات PM'
                })`
            )
            .join('، ');
          text += `  🛠️ تعمیرات و اورهال: ${repStr}\n`;
        }
      });
      text += `\n`;
    });

    text += `\nسامانه جامع نوبت‌کاری شیفت‌یار`;
    return text;
  };

  const handleCopyText = () => {
    const text = generateTextMessage();
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 max-w-3xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right max-h-[92vh] overflow-y-auto print:max-h-none print:shadow-none print:border-none">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 print:border-black">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 print:hidden">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                گزارش دقیق حاضرین سرکار و شیفت روزانه
              </h3>
              <p className="text-xs text-slate-400">
                محاسبه بلادرنگ بر اساس مرخصی‌ها، جابجایی‌ها، جانشینان و اضافه‌کاری‌ها
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 print:hidden">
            <button
              onClick={handlePrint}
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
              title="چاپ گزارش A4"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={handleCopyText}
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
              title="کپی متن گزارش"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Copy Toast */}
        {copySuccess && (
          <div className="p-2.5 bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-md print:hidden">
            <CheckCircle2 className="w-4 h-4" />
            <span>متن گزارش کامل برای اشتراک در پیام‌رسان‌ها کپی شد.</span>
          </div>
        )}

        {/* Date Selector & Workshop Filter Ribbon */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 print:hidden">
          {/* Date Navigator */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleNextDay}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
              title="روز بعد"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="px-3 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-500" />
              <span>
                {weekdayName} {toPersianDigits(targetDate.day)} {MONTH_NAMES_FA[targetDate.month - 1]} {toPersianDigits(targetDate.year)}
              </span>
            </div>
            <button
              onClick={handlePrevDay}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
              title="روز قبل"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleGoToday}
              className="px-2.5 py-1 text-xs font-bold rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100 cursor-pointer"
            >
              امروز
            </button>
          </div>

          {/* Workshop Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-500">کارگاه:</span>
            <select
              value={selectedWorkshopFilter}
              onChange={(e) => setSelectedWorkshopFilter(e.target.value)}
              className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
            >
              <option value="all">🏢 تمام کارگاه‌ها</option>
              {workshops.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Print Header */}
        <div className="hidden print:block text-center border-b border-black pb-2 mb-2">
          <h2 className="text-base font-black">گزارش شیفت و اسامی حاضرین در محل کار</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            تاریخ: {weekdayName} {toPersianDigits(targetDate.day)} {MONTH_NAMES_FA[targetDate.month - 1]} {toPersianDigits(targetDate.year)}
          </p>
        </div>

        {/* Workshops & Shifts Breakdown */}
        <div className="space-y-4">
          {filteredWorkshops.map((workshop) => {
            return (
              <div
                key={workshop.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden print:border-black"
              >
                {/* Workshop Header */}
                <div className="p-3 bg-slate-100/80 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between print:bg-slate-200 print:border-black">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-blue-600 print:text-black" />
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white print:text-black">
                      {workshop.name}
                    </h4>
                    {workshop.managerName && (
                      <span className="text-[10px] text-slate-500 font-bold">
                        (مدیر: {workshop.managerName})
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500 font-bold flex items-center gap-2">
                    {workshop.minStaffRequired && workshop.minStaffRequired > 0 && (
                      <span className="text-[10px] bg-slate-200/80 dark:bg-slate-700/80 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded-full font-bold">
                        حد نصاب استاندارد: {toPersianDigits(workshop.minStaffRequired)} نفر
                      </span>
                    )}
                    <span>{toPersianDigits(staffList.filter((s) => s.workshopId === workshop.id).length)} نفر کل پرسنل</span>
                  </span>
                </div>

                {/* Groups Matrix for this day */}
                <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {rosterConfig.groups.map((group) => {
                    const att = resolveDayAttendanceForGroup(
                      workshop.id,
                      group,
                      targetDate,
                      staffList,
                      workshopOverrides,
                      rosterConfig
                    );

                    const isDay = att.scheduledShiftKind === 'DAY_12H';
                    const isNight = att.scheduledShiftKind === 'NIGHT_12H';
                    const is24h = att.scheduledShiftKind === 'SHIFT_24H';
                    const isEvening = att.scheduledShiftKind === 'EVENING_8H';
                    const isOff = att.scheduledShiftKind === 'OFF';

                    return (
                      <div
                        key={group.id}
                        className={`p-3 rounded-xl border transition ${
                          isDay
                            ? 'border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-amber-950/20'
                            : isNight
                            ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50/40 dark:bg-indigo-950/20'
                            : is24h
                            ? 'border-purple-300 dark:border-purple-700 bg-purple-50/40 dark:bg-purple-950/20'
                            : isEvening
                            ? 'border-cyan-300 dark:border-cyan-700 bg-cyan-50/40 dark:bg-cyan-950/20'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50'
                        } print:border-black print:bg-transparent`}
                      >
                        {/* Group Header & Shift Status */}
                        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2 mb-2 print:border-black">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: group.color || '#3b82f6' }}
                            />
                            <span className="text-xs font-black text-slate-900 dark:text-white print:text-black">
                              {group.name}
                            </span>
                            {!isOff && workshop.minStaffRequired && workshop.minStaffRequired > 0 && att.workingStaff.length < workshop.minStaffRequired && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-black px-1.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 animate-pulse print:border-black">
                                <AlertTriangle className="w-3 h-3 text-rose-600 dark:text-rose-400" />
                                <span>کمبود {toPersianDigits(workshop.minStaffRequired - att.workingStaff.length)} نفر</span>
                              </span>
                            )}
                          </div>

                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-md font-black flex items-center gap-1 ${
                              isDay
                                ? 'bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-200'
                                : isNight
                                ? 'bg-indigo-100 text-indigo-900 dark:bg-indigo-900 dark:text-indigo-200'
                                : is24h
                                ? 'bg-purple-100 text-purple-900 dark:bg-purple-900 dark:text-purple-200'
                                : isEvening
                                ? 'bg-cyan-100 text-cyan-900 dark:bg-cyan-900 dark:text-cyan-200'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {isDay ? (
                              <>
                                <Sun className="w-3 h-3 text-amber-600" />
                                <span>☀️ شیفت روزکار</span>
                              </>
                            ) : isNight ? (
                              <>
                                <Moon className="w-3 h-3 text-indigo-600" />
                                <span>🌙 شیفت شب‌کار</span>
                              </>
                            ) : is24h ? (
                              <>
                                <Clock className="w-3 h-3 text-purple-600" />
                                <span>⏰ شیفت ۲۴ ساعته</span>
                              </>
                            ) : isEvening ? (
                              <>
                                <Sun className="w-3 h-3 text-cyan-600" />
                                <span>🌇 عصرکار (۸ ساعته)</span>
                              </>
                            ) : isOff ? (
                              <>
                                <Palmtree className="w-3 h-3 text-emerald-600" />
                                <span>🏖️ استراحت / آف</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3 h-3 text-blue-600" />
                                <span>شیفت کاری</span>
                              </>
                            )}
                          </span>
                        </div>

                        {/* Working Staff List */}
                        <div className="space-y-1.5 text-xs">
                          <div>
                            <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 block mb-1">
                              {isOff ? 'پرسنل در نوبت استراحت:' : '✓ اسامی حاضرین در شیفت سرکار:'}
                            </span>

                            {att.workingStaff.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {att.workingStaff.map((name, i) => (
                                  <span
                                    key={i}
                                    className={`px-2 py-1 rounded-lg text-xs font-black shadow-2xs ${
                                      name.includes('بجای')
                                        ? 'bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300 border border-blue-300 dark:border-blue-800'
                                        : name.includes('اضافه‌کار')
                                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                                        : name.includes('🛠️') || name.includes('تعمیر') || name.includes('اورهال')
                                        ? 'bg-teal-100 dark:bg-teal-950 text-teal-900 dark:text-teal-300 border border-teal-300 dark:border-teal-800'
                                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700'
                                    }`}
                                  >
                                    {name}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">
                                {isOff ? 'تمام اعضای گروه در استراحت هستند.' : 'پرسنلی در این شیفت ثبت نشده است.'}
                              </span>
                            )}
                          </div>

                          {/* Leaves & Absences Info */}
                          {att.onLeaveStaff.length > 0 && (
                            <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-rose-600 dark:text-rose-400 font-bold flex flex-wrap items-center gap-1.5">
                              <span>⚠️ مرخصی‌ها:</span>
                              {att.onLeaveStaff.map((l, i) => (
                                <span
                                  key={i}
                                  className="bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.5 rounded-md border border-rose-200 dark:border-rose-800"
                                >
                                  {l.name} (
                                  {l.leaveType === 'sick'
                                    ? 'استعلاجی'
                                    : l.leaveType === 'unpaid'
                                    ? 'بدون حقوق'
                                    : l.leaveType === 'hourly'
                                    ? `${toPersianDigits(l.hourlyHours || 2)}س ساعتی`
                                    : 'استحقاقی'}
                                  )
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Swaps Info */}
                          {att.swappedStaff.length > 0 && (
                            <div className="pt-1 text-[11px] text-blue-600 dark:text-sky-400 font-bold flex flex-wrap items-center gap-1.5">
                              <ArrowRightLeft className="w-3 h-3 shrink-0" />
                              <span>جابجایی:</span>
                              {att.swappedStaff.map((s, i) => (
                                <span key={i}>
                                  {s.name} ⟵ {s.substituteName}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Repair & Overhaul Info */}
                          {att.repairStaff && att.repairStaff.length > 0 && (
                            <div className="pt-1 text-[11px] text-teal-700 dark:text-teal-300 font-bold flex flex-wrap items-center gap-1.5">
                              <Wrench className="w-3 h-3 shrink-0" />
                              <span>تعمیرات و اورهال:</span>
                              {att.repairStaff.map((r, i) => (
                                <span
                                  key={i}
                                  className="bg-teal-50 dark:bg-teal-950/60 px-1.5 py-0.5 rounded-md border border-teal-200 dark:border-teal-800 text-[10px]"
                                >
                                  {r.name} ({r.repairType === 'overhaul' ? 'اورهال اساسی' : r.repairType === 'emergency' ? 'اضطراری' : 'سرویس PM'})
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 print:hidden">
          <span>داده‌ها به طور زنده با هر تغییر در مرخصی و جابجایی همگام می‌شوند.</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold cursor-pointer"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};
