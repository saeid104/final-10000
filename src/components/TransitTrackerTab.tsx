import React, { useState } from 'react';
import {
  Bus,
  Car,
  Phone,
  Clock,
  MapPin,
  Plus,
  Trash2,
  Receipt,
  FileSpreadsheet,
  Check,
  CreditCard,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  User,
  ShieldCheck,
  HelpCircle,
  Copy,
} from 'lucide-react';
import { TransitServiceInfo, TransitExpense } from '../types';
import {
  getTodayJalali,
  MONTH_NAMES_FA,
  toPersianDigits,
  toEnglishDigits,
  getDaysInJalaliMonth,
} from '../utils/jalali';

interface TransitTrackerTabProps {
  serviceInfo?: TransitServiceInfo;
  expenses: TransitExpense[];
  onSaveServiceInfo: (info: TransitServiceInfo) => void;
  onAddExpense: (expense: TransitExpense) => void;
  onDeleteExpense: (id: string) => void;
}

export const TransitTrackerTab: React.FC<TransitTrackerTabProps> = ({
  serviceInfo,
  expenses,
  onSaveServiceInfo,
  onAddExpense,
  onDeleteExpense,
}) => {
  const today = getTodayJalali();
  const [selectedYear, setSelectedYear] = useState<number>(today.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(today.month);
  const [isEditingService, setIsEditingService] = useState<boolean>(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState<boolean>(false);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);

  // Service Info Form State
  const [driverName, setDriverName] = useState<string>(serviceInfo?.driverName || '');
  const [driverPhone, setDriverPhone] = useState<string>(serviceInfo?.driverPhone || '');
  const [pickupStation, setPickupStation] = useState<string>(serviceInfo?.pickupStation || '');
  const [pickupTime, setPickupTime] = useState<string>(serviceInfo?.pickupTime || '06:00');
  const [returnStation, setReturnStation] = useState<string>(serviceInfo?.returnStation || '');
  const [returnTime, setReturnTime] = useState<string>(serviceInfo?.returnTime || '19:15');
  const [vehicleModel, setVehicleModel] = useState<string>(serviceInfo?.vehicleModel || '');
  const [licensePlate, setLicensePlate] = useState<string>(serviceInfo?.licensePlate || '');
  const [notes, setNotes] = useState<string>(serviceInfo?.notes || '');

  // Add Expense Form State with full month and year access
  const [expYear, setExpYear] = useState<number>(today.year);
  const [expMonth, setExpMonth] = useState<number>(today.month);
  const [expDay, setExpDay] = useState<number>(today.day);
  const [expAmount, setExpAmount] = useState<string>('');
  const [expType, setExpType] = useState<TransitExpense['serviceType']>('snapp');
  const [expReason, setExpReason] = useState<TransitExpense['reason']>('no_service');
  const [expOrigin, setExpOrigin] = useState<string>('منزل');
  const [expDestination, setExpDestination] = useState<string>('محل کار / شرکت');
  const [expNote, setExpNote] = useState<string>('');
  const [expReceipt, setExpReceipt] = useState<string>('');

  const handleOpenAddExpense = () => {
    setExpYear(selectedYear);
    setExpMonth(selectedMonth);
    setExpDay(Math.min(today.day, getDaysInJalaliMonth(selectedYear, selectedMonth)));
    setIsAddExpenseOpen(true);
  };

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveServiceInfo({
      driverName: driverName.trim(),
      driverPhone: driverPhone.trim(),
      pickupStation: pickupStation.trim(),
      pickupTime,
      returnStation: returnStation.trim(),
      returnTime,
      vehicleModel: vehicleModel.trim(),
      licensePlate: licensePlate.trim(),
      notes: notes.trim(),
    });
    setIsEditingService(false);
  };

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawEnglish = toEnglishDigits(expAmount);
    const cleanAmount = parseInt(rawEnglish.replace(/\D/g, ''), 10);
    if (!cleanAmount || cleanAmount <= 0) {
      alert('لطفاً مبلغ هزینه را به درستی وارد کنید.');
      return;
    }

    const newExp: TransitExpense = {
      id: `exp-${Date.now()}`,
      jalaliYear: expYear,
      jalaliMonth: expMonth,
      jalaliDay: expDay,
      amount: cleanAmount,
      serviceType: expType,
      reason: expReason,
      origin: expOrigin.trim() || 'منزل',
      destination: expDestination.trim() || 'محل کار / شرکت',
      note: expNote.trim(),
      receiptNumber: expReceipt.trim(),
      createdAt: new Date().toISOString(),
    };

    onAddExpense(newExp);
    // Switch to that month view so user immediately sees their added expense
    setSelectedYear(expYear);
    setSelectedMonth(expMonth);
    setExpAmount('');
    setExpNote('');
    setExpReceipt('');
    setIsAddExpenseOpen(false);
  };

  // Filter expenses for selected month
  const monthlyExpenses = expenses.filter(
    (e) => e.jalaliYear === selectedYear && e.jalaliMonth === selectedMonth
  );

  const totalMonthlyAmount = monthlyExpenses.reduce((sum, e) => sum + e.amount, 0);

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  const handleExpPrevMonth = () => {
    if (expMonth === 1) {
      setExpMonth(12);
      setExpYear(expYear - 1);
    } else {
      setExpMonth(expMonth - 1);
    }
  };

  const handleExpNextMonth = () => {
    if (expMonth === 12) {
      setExpMonth(1);
      setExpYear(expYear + 1);
    } else {
      setExpMonth(expMonth + 1);
    }
  };

  const copyMonthlyReportText = () => {
    const lines = [
      `📊 گزارش هزینه‌های ایاب و ذهاب ${MONTH_NAMES_FA[selectedMonth - 1]} ${toPersianDigits(selectedYear)}:`,
      `جمع کل هزینه‌ها: ${toPersianDigits(totalMonthlyAmount.toLocaleString('fa-IR'))} تومان (${toPersianDigits(monthlyExpenses.length)} سفر)`,
      '--------------------------------',
      ...monthlyExpenses.map(
        (e) =>
          `• ${toPersianDigits(e.jalaliDay)} ${MONTH_NAMES_FA[selectedMonth - 1]}: ${toPersianDigits(
            e.amount.toLocaleString('fa-IR')
          )} تومان (${e.serviceType === 'snapp' ? 'اسنپ' : e.serviceType === 'tapsi' ? 'تپسی' : 'آژانس'}) - ${
            e.reason === 'no_service'
              ? 'عدم مراجعه سرویس'
              : e.reason === 'service_missed'
              ? 'جاماندن از سرویس'
              : 'اضافه‌کاری'
          } ${e.note ? `[${e.note}]` : ''}`
      ),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  return (
    <div className="space-y-5 pb-20 animate-in fade-in duration-300">
      {/* Tab Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-md border border-blue-800/50">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 rounded-full text-sky-200 text-xs font-bold border border-blue-400/30">
              <Bus className="w-3.5 h-3.5 text-sky-300" />
              <span>مدیریت هوشمند ایاب و ذهاب و هزینه رفت و آمد</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black">
              اطلاعات سرویس شرکت و ثبت هزینه‌های اسنپ / تپسی
            </h2>
            <p className="text-xs text-blue-200/90 leading-relaxed max-w-xl">
              ثبت مشخصات راننده و ایستگاه، و محاسبه خودکار جمع ماهیانه هزینه‌های تاکسی اینترنتی جهت ارائه به امور مالی و دریافت تنخواه
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenAddExpense}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-2xl text-xs font-black shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>+ ثبت هزینه جدید (اسنپ/تپسی)</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. Service Info Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-sky-400 flex items-center justify-center font-bold">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                مشخصات راننده و ایستگاه سرویس شرکت
              </h3>
              <p className="text-xs text-slate-400">
                اطلاعات دسترسی سریع به شماره راننده، ساعت سوار شدن و برگشت
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsEditingService(!isEditingService)}
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            {isEditingService ? 'بستن فرم' : serviceInfo?.driverName ? 'ویرایش مشخصات' : '+ ثبت مشخصات راننده'}
          </button>
        </div>

        {isEditingService ? (
          <form onSubmit={handleSaveService} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  نام راننده سرویس:
                </label>
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="مثلاً: آقای احمدی"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  شماره تماس راننده:
                </label>
                <input
                  type="tel"
                  value={driverPhone}
                  onChange={(e) => setDriverPhone(e.target.value)}
                  placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-left"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  ایستگاه سوار شدن (صبح):
                </label>
                <input
                  type="text"
                  value={pickupStation}
                  onChange={(e) => setPickupStation(e.target.value)}
                  placeholder="مثلاً: فلکه دوم صادقیه"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  ساعت حرکت صبح:
                </label>
                <input
                  type="time"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  ایستگاه پیاده شدن (برگشت):
                </label>
                <input
                  type="text"
                  value={returnStation}
                  onChange={(e) => setReturnStation(e.target.value)}
                  placeholder="مثلاً: درب نگهبانی شماره ۲"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  ساعت حرکت برگشت:
                </label>
                <input
                  type="time"
                  value={returnTime}
                  onChange={(e) => setReturnTime(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  مدل خودرو / نوع سرویس:
                </label>
                <input
                  type="text"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="مینی‌بوس ایسوزو / پژو ۴۰۵"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  شماره پلاک خودرو:
                </label>
                <input
                  type="text"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  placeholder="۱۲ ب ۳۴۵ ایران ۶۸"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditingService(false)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-blue-900 text-white rounded-xl text-xs font-bold shadow-md hover:bg-blue-800"
              >
                ذخیره مشخصات سرویس
              </button>
            </div>
          </form>
        ) : serviceInfo?.driverName ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
              <span className="text-[11px] text-slate-400">راننده:</span>
              <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-600" />
                <span>{serviceInfo.driverName}</span>
              </p>
              {serviceInfo.driverPhone && (
                <a
                  href={`tel:${serviceInfo.driverPhone}`}
                  className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1 hover:underline pt-1"
                >
                  <Phone className="w-3 h-3" />
                  <span>{serviceInfo.driverPhone}</span>
                </a>
              )}
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
              <span className="text-[11px] text-slate-400">ایستگاه و ساعت سوار شدن:</span>
              <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-rose-500" />
                <span>{serviceInfo.pickupStation || 'مشخص نشده'}</span>
              </p>
              <p className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3 text-amber-500" />
                <span>ساعت {serviceInfo.pickupTime}</span>
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
              <span className="text-[11px] text-slate-400">ایستگاه و ساعت برگشت:</span>
              <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                <span>{serviceInfo.returnStation || 'درب کارخانه'}</span>
              </p>
              <p className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3 text-amber-500" />
                <span>ساعت {serviceInfo.returnTime}</span>
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-1">
              <span className="text-[11px] text-slate-400">مشخصات خودرو:</span>
              <p className="font-bold text-slate-900 dark:text-white">
                {serviceInfo.vehicleModel || 'سرویس شرکتی'}
              </p>
              {serviceInfo.licensePlate && (
                <span className="inline-block px-2 py-0.5 bg-slate-200 dark:bg-slate-700 rounded-md font-mono text-[10px] text-slate-700 dark:text-slate-300">
                  {serviceInfo.licensePlate}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="p-6 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/30 border border-dashed border-slate-200 dark:border-slate-700 space-y-2">
            <Bus className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500">
              هنوز مشخصات راننده یا ایستگاه سرویس را ثبت نکرده‌اید. با ثبت شماره راننده، به راحتی قبل از شیفت با او هماهنگ شوید.
            </p>
            <button
              onClick={() => setIsEditingService(true)}
              className="px-3 py-1.5 bg-blue-900 text-white rounded-xl text-xs font-bold shadow-xs hover:bg-blue-800 cursor-pointer"
            >
              + ثبت مشخصات راننده سرویس
            </button>
          </div>
        )}
      </div>

      {/* 2. Monthly Expense Log & Summary */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
        {/* Month Picker & Summary */}
        <div className="flex items-center justify-between flex-wrap gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={handleNextMonth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="ماه بعد"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <h3 className="text-sm font-black text-slate-900 dark:text-white px-2">
              هزینه‌های ایاب و ذهاب {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
            </h3>
            <button
              onClick={handlePrevMonth}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="ماه قبل"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-bold border border-emerald-200 dark:border-emerald-800">
              جمع کل: <strong className="font-mono text-sm">{toPersianDigits(totalMonthlyAmount.toLocaleString('fa-IR'))}</strong> تومان
            </div>

            {monthlyExpenses.length > 0 && (
              <button
                onClick={copyMonthlyReportText}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl transition cursor-pointer"
                title="کپی متن گزارش برای ارسال به امور مالی و تنخواه"
              >
                {copySuccess ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copySuccess ? 'کپی شد!' : 'کپی گزارش برای شرکت'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Expenses List */}
        {monthlyExpenses.length > 0 ? (
          <div className="space-y-2.5">
            {monthlyExpenses.map((exp) => (
              <div
                key={exp.id}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 flex items-center justify-center font-bold text-xs">
                    {exp.serviceType === 'snapp' ? 'اسنپ' : exp.serviceType === 'tapsi' ? 'تپسی' : 'آژانس'}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-900 dark:text-white">
                        {toPersianDigits(exp.jalaliDay)} {MONTH_NAMES_FA[exp.jalaliMonth - 1]}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold">
                        {exp.reason === 'no_service'
                          ? 'عدم مراجعه سرویس'
                          : exp.reason === 'service_missed'
                          ? 'جاماندن از سرویس'
                          : exp.reason === 'overtime'
                          ? 'اضافه‌کاری'
                          : 'اضطراری'}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                      <span>از: {exp.origin}</span>
                      <span>به: {exp.destination}</span>
                      {exp.note && <span>• {exp.note}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-black font-mono text-slate-900 dark:text-white">
                    {toPersianDigits(exp.amount.toLocaleString('fa-IR'))} <span className="text-xs font-normal">تومان</span>
                  </span>

                  <button
                    onClick={() => onDeleteExpense(exp.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                    title="حذف این هزینه"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center rounded-2xl bg-slate-50 dark:bg-slate-800/20 border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
            <Receipt className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500">
              هیچ هزینه‌ای برای ماه {MONTH_NAMES_FA[selectedMonth - 1]} ثبت نشده است.
            </p>
          </div>
        )}
      </div>

      {/* Add Expense Modal with Month & Year Selectors */}
      {isAddExpenseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-5 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-500" />
                <span>ثبت هزینه ایاب و ذهاب (اسنپ / تپسی / آژانس)</span>
              </h3>
              <button
                onClick={() => setIsAddExpenseOpen(false)}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddExpenseSubmit} className="space-y-3 text-xs">
              {/* Month and Year Quick Selector for Previous/Next Months */}
              <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 space-y-1.5">
                <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 block">
                  ماه و سال ثبت هزینه:
                </span>
                <div className="flex items-center justify-between bg-white dark:bg-slate-900 px-2 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800">
                  <button
                    type="button"
                    onClick={handleExpNextMonth}
                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                    title="ماه بعد"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="font-black text-xs text-slate-800 dark:text-white">
                    {MONTH_NAMES_FA[expMonth - 1]} {toPersianDigits(expYear)}
                  </span>
                  <button
                    type="button"
                    onClick={handleExpPrevMonth}
                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                    title="ماه قبل"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    روز ماه:
                  </label>
                  <select
                    value={expDay}
                    onChange={(e) => setExpDay(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                  >
                    {Array.from({ length: getDaysInJalaliMonth(expYear, expMonth) }).map((_, i) => (
                      <option key={i + 1} value={i + 1}>
                        {toPersianDigits(i + 1)} {MONTH_NAMES_FA[expMonth - 1]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    نوع تاکسی:
                  </label>
                  <select
                    value={expType}
                    onChange={(e) => setExpType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                  >
                    <option value="snapp">🚖 اسنپ (Snapp)</option>
                    <option value="tapsi">🚕 تپسی (Tapsi)</option>
                    <option value="agency">🏢 آژانس / تاکسی سرویس</option>
                    <option value="other">سایر</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  مبلغ کرایه پرداختی (تومان): *
                </label>
                <input
                  type="text"
                  required
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="مثلاً: ۷۵,۰۰۰"
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-sm font-bold text-left"
                />

                {/* Quick Add Amount Pills */}
                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  {[45000, 60000, 80000, 100000, 120000, 150000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setExpAmount(String(amt))}
                      className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-bold cursor-pointer"
                    >
                      {toPersianDigits(amt.toLocaleString('fa-IR'))}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  علت استفاده از اسنپ / تاکسی:
                </label>
                <select
                  value={expReason}
                  onChange={(e) => setExpReason(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium"
                >
                  <option value="no_service">عدم مراجعه سرویس شرکت / خرابی سرویس</option>
                  <option value="service_missed">جاماندن از سرویس</option>
                  <option value="overtime">ماندن در اضافه‌کاری بعد از تایم سرویس</option>
                  <option value="emergency">کاری اضطراری / فورس‌ماژور</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    مبدأ:
                  </label>
                  <input
                    type="text"
                    value={expOrigin}
                    onChange={(e) => setExpOrigin(e.target.value)}
                    placeholder="منزل"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    مقصد:
                  </label>
                  <input
                    type="text"
                    value={expDestination}
                    onChange={(e) => setExpDestination(e.target.value)}
                    placeholder="محل کار"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                  توضیحات / شماره سفر:
                </label>
                <input
                  type="text"
                  value={expNote}
                  onChange={(e) => setExpNote(e.target.value)}
                  placeholder="مثلاً: هماهنگ‌شده با سرپرست جهت تنخواه"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddExpenseOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs shadow-md cursor-pointer"
                >
                  ثبت هزینه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
