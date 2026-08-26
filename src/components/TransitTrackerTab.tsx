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

  // Add Expense Form State
  const [expDay, setExpDay] = useState<number>(today.day);
  const [expAmount, setExpAmount] = useState<string>('');
  const [expType, setExpType] = useState<TransitExpense['serviceType']>('snapp');
  const [expReason, setExpReason] = useState<TransitExpense['reason']>('no_service');
  const [expOrigin, setExpOrigin] = useState<string>('');
  const [expDestination, setExpDestination] = useState<string>('');
  const [expNote, setExpNote] = useState<string>('');
  const [expReceipt, setExpReceipt] = useState<string>('');

  const handleSaveService = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveServiceInfo({
      driverName,
      driverPhone,
      pickupStation,
      pickupTime,
      returnStation,
      returnTime,
      vehicleModel,
      licensePlate,
      notes,
    });
    setIsEditingService(false);
  };

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAmount = parseInt(expAmount.replace(/\D/g, ''), 10);
    if (!cleanAmount || cleanAmount <= 0) return;

    const newExp: TransitExpense = {
      id: `exp-${Date.now()}`,
      jalaliYear: selectedYear,
      jalaliMonth: selectedMonth,
      jalaliDay: expDay,
      amount: cleanAmount,
      serviceType: expType,
      reason: expReason,
      origin: expOrigin || 'منزل',
      destination: expDestination || 'محل کار / شرکت',
      note: expNote,
      receiptNumber: expReceipt,
      createdAt: new Date().toISOString(),
    };

    onAddExpense(newExp);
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

  const copyReimbursementReport = () => {
    if (monthlyExpenses.length === 0) return;
    const lines = [
      `📋 صورت‌هزینه ایاب و ذهاب متفرقه (اسنپ / تاکسی)`,
      `📅 ماه: ${MONTH_NAMES_FA[selectedMonth - 1]} ${toPersianDigits(selectedYear)}`,
      `💰 جمع کل هزینه: ${toPersianDigits(totalMonthlyAmount.toLocaleString('fa-IR'))} تومان`,
      `🔢 تعداد دفعات: ${toPersianDigits(monthlyExpenses.length)} سفر`,
      `-----------------------------`,
      ...monthlyExpenses.map((exp, idx) => {
        const typeLabel =
          exp.serviceType === 'snapp'
            ? 'اسنپ'
            : exp.serviceType === 'tapsi'
            ? 'تپسی'
            : exp.serviceType === 'agency'
            ? 'آژانس / تاکسی'
            : 'خودرو شخصی';
        const reasonLabel =
          exp.reason === 'no_service'
            ? 'عدم مراجعه سرویس'
            : exp.reason === 'service_missed'
            ? 'جاماندن از سرویس'
            : exp.reason === 'overtime'
            ? 'شیفت اضافه‌کاری'
            : 'اضطراری';
        return `${idx + 1}. روز ${toPersianDigits(exp.jalaliDay)} ${MONTH_NAMES_FA[selectedMonth - 1]}: ${toPersianDigits(
          exp.amount.toLocaleString('fa-IR')
        )} تومان (${typeLabel} - ${reasonLabel})${exp.origin ? ` | مسیر: ${exp.origin} به ${exp.destination}` : ''}${
          exp.receiptNumber ? ` | کد پیگیری: ${exp.receiptNumber}` : ''
        }`;
      }),
      `-----------------------------`,
      `ثبت شده با سامانه یارشیفت`,
    ];

    navigator.clipboard.writeText(lines.join('\n'));
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 3000);
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-300">
      {/* 1. Shuttle Service Information Card */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-sky-300 flex items-center justify-center">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                مشخصات سرویس رفت‌وآمد
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                راننده، ایستگاه و ساعات حرکت سرویس
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsEditingService(!isEditingService)}
            className="text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-blue-800 dark:text-sky-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            {isEditingService ? 'انصراف' : serviceInfo?.driverName ? 'ویرایش' : 'ثبت اطلاعات'}
          </button>
        </div>

        {isEditingService ? (
          <form onSubmit={handleSaveService} className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  نام راننده سرویس:
                </label>
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="مثلاً: آقای احمدی"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  شماره موبایل راننده:
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={driverPhone}
                  onChange={(e) => setDriverPhone(e.target.value)}
                  placeholder="09123456789"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ایستگاه سوار شدن (رفت):
                </label>
                <input
                  type="text"
                  value={pickupStation}
                  onChange={(e) => setPickupStation(e.target.value)}
                  placeholder="مثلاً: فلکه اول، جنب داروخانه"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ساعت سوار شدن (رفت):
                </label>
                <input
                  type="time"
                  dir="ltr"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ایستگاه پیاده شدن / برگشت:
                </label>
                <input
                  type="text"
                  value={returnStation}
                  onChange={(e) => setReturnStation(e.target.value)}
                  placeholder="مثلاً: درب ورودی شرکت"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  ساعت حرکت سرویس برگشت:
                </label>
                <input
                  type="time"
                  dir="ltr"
                  value={returnTime}
                  onChange={(e) => setReturnTime(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  مدل و رنگ خودرو:
                </label>
                <input
                  type="text"
                  value={vehicleModel}
                  onChange={(e) => setVehicleModel(e.target.value)}
                  placeholder="مثلاً: مینی‌بوس ایویکو سفید"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  پلاک خودرو:
                </label>
                <input
                  type="text"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  placeholder="مثلاً: ۲۴ ب ۱۲۳ ایران ۶۸"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditingService(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-blue-900 text-white dark:bg-sky-500 dark:text-slate-950 text-xs font-bold shadow-md hover:bg-blue-800 transition cursor-pointer"
              >
                ذخیره اطلاعات سرویس
              </button>
            </div>
          </form>
        ) : serviceInfo?.driverName ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl flex items-center justify-between border border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-sky-300 flex items-center justify-center">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400">راننده سرویس</span>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{serviceInfo.driverName}</p>
                </div>
              </div>

              {serviceInfo.driverPhone && (
                <a
                  href={`tel:${serviceInfo.driverPhone}`}
                  className="flex items-center gap-1 bg-emerald-600 text-white px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm hover:bg-emerald-700 transition"
                  title="تماس مستقیم با راننده"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>تماس</span>
                </a>
              )}
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl flex items-center gap-2.5 border border-slate-100 dark:border-slate-800">
              <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400">ساعت و ایستگاه رفت</span>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  ساعت {toPersianDigits(serviceInfo.pickupTime || '--:--')} | {serviceInfo.pickupStation || 'ثبت نشده'}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl flex items-center gap-2.5 border border-slate-100 dark:border-slate-800">
              <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400">ساعت و ایستگاه برگشت</span>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  ساعت {toPersianDigits(serviceInfo.returnTime || '--:--')} | {serviceInfo.returnStation || 'ثبت نشده'}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-2xl flex items-center gap-2.5 border border-slate-100 dark:border-slate-800">
              <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center">
                <Car className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400">وسیله و پلاک</span>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {serviceInfo.vehicleModel || 'نامشخص'} {serviceInfo.licensePlate ? `(${serviceInfo.licensePlate})` : ''}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
            <Bus className="w-8 h-8 mx-auto text-slate-400 mb-1.5" />
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              اطلاعات راننده و ساعت سرویس خود را ثبت کنید تا همیشه در دسترس باشد.
            </p>
            <button
              onClick={() => setIsEditingService(true)}
              className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-900 dark:text-sky-300 text-xs font-bold hover:bg-blue-200 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>ثبت اطلاعات سرویس</span>
            </button>
          </div>
        )}
      </section>

      {/* 2. Snapp / Taxi Transit Expenses Tracker */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        {/* Header & Month Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                هزینه‌های اسنپ / تاکسی ماهانه
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ثبت هزینه‌های ایاب و ذهاب در روزهای نیامدن سرویس یا جابجایی
              </p>
            </div>
          </div>

          {/* Month Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl self-start sm:self-auto">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
              title="ماه قبل"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-xs font-black px-2.5 text-slate-800 dark:text-slate-200">
              {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
              title="ماه بعد"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Total Metric Card */}
        <div className="bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent dark:from-amber-950/40 dark:to-slate-900 rounded-2xl p-4 border border-amber-200 dark:border-amber-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-amber-900 dark:text-amber-400">
              مجموع پرداختی اسنپ و تاکسی در {MONTH_NAMES_FA[selectedMonth - 1]}:
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black text-slate-900 dark:text-white">
                {toPersianDigits(totalMonthlyAmount.toLocaleString('fa-IR'))}
              </span>
              <span className="text-xs font-bold text-slate-500">تومان</span>
              <span className="text-xs font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 px-2 py-0.5 rounded-full mr-2">
                {toPersianDigits(monthlyExpenses.length)} سفر ثبت‌شده
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAddExpenseOpen(true)}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black shadow-md hover:bg-amber-400 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>ثبت هزینه جدید</span>
            </button>

            {monthlyExpenses.length > 0 && (
              <button
                onClick={copyReimbursementReport}
                className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                title="کپی متن صورت‌حساب برای ایتا/واتساپ/حسابداری"
              >
                {copySuccess ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                <span>{copySuccess ? 'کپی شد' : 'گزارش'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Expenses List */}
        {monthlyExpenses.length > 0 ? (
          <div className="space-y-2.5">
            <h3 className="text-xs font-black text-slate-600 dark:text-slate-400">
              لیست هزینه‌های ثبت‌شده این ماه:
            </h3>

            {monthlyExpenses
              .sort((a, b) => b.jalaliDay - a.jalaliDay)
              .map((exp) => (
                <div
                  key={exp.id}
                  className="bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 hover:border-amber-300 dark:hover:border-amber-700 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 flex items-center justify-center font-black text-xs shrink-0">
                      {toPersianDigits(exp.jalaliDay)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                          {toPersianDigits(exp.amount.toLocaleString('fa-IR'))} تومان
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {exp.serviceType === 'snapp'
                            ? 'اسنپ'
                            : exp.serviceType === 'tapsi'
                            ? 'تپسی'
                            : exp.serviceType === 'agency'
                            ? 'آژانس'
                            : 'خودرو شخصی'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {exp.reason === 'no_service'
                          ? '🚫 عدم مراجعه سرویس'
                          : exp.reason === 'service_missed'
                          ? '⏳ جاماندن از سرویس'
                          : exp.reason === 'overtime'
                          ? '⚡ شیفت اضافه کاری'
                          : '🚨 مورد اضطراری'}
                        {exp.origin ? ` | مسیر: ${exp.origin} به ${exp.destination}` : ''}
                      </p>
                      {exp.receiptNumber && (
                        <span className="text-[10px] text-slate-400">کد پیگیری: {exp.receiptNumber}</span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => onDeleteExpense(exp.id)}
                    className="p-2 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                    title="حذف این هزینه"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
          </div>
        ) : (
          <div className="text-center py-6 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
            <Car className="w-8 h-8 mx-auto text-slate-400 mb-1.5" />
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              هنوز برای {MONTH_NAMES_FA[selectedMonth - 1]} هزینه‌ای ثبت نشده است.
            </p>
          </div>
        )}
      </section>

      {/* Modal: Add New Expense */}
      {isAddExpenseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-500" />
                <span>ثبت هزینه جدید اسنپ / تاکسی</span>
              </h3>
              <button
                onClick={() => setIsAddExpenseOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
              >
                بستن
              </button>
            </div>

            <form onSubmit={handleAddExpenseSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    روز ماه ({MONTH_NAMES_FA[selectedMonth - 1]}):
                  </label>
                  <select
                    value={expDay}
                    onChange={(e) => setExpDay(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {Array.from(
                      { length: getDaysInJalaliMonth(selectedYear, selectedMonth) },
                      (_, i) => i + 1
                    ).map((d) => (
                      <option key={d} value={d}>
                        {toPersianDigits(d)} {MONTH_NAMES_FA[selectedMonth - 1]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    سرویس / ناوگان:
                  </label>
                  <select
                    value={expType}
                    onChange={(e) => setExpType(e.target.value as TransitExpense['serviceType'])}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="snapp">اسنپ (Snapp)</option>
                    <option value="tapsi">تپسی (Tapsi)</option>
                    <option value="agency">آژانس / تاکسی</option>
                    <option value="personal_car">سوخت خودرو شخصی</option>
                    <option value="other">متفرقه</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  مبلغ پرداخت شده (تومان):
                </label>
                <input
                  type="text"
                  dir="ltr"
                  required
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="مثلاً: 85,000"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-base font-black text-center text-amber-600 dark:text-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  علت استفاده از اسنپ/تاکسی:
                </label>
                <select
                  value={expReason}
                  onChange={(e) => setExpReason(e.target.value as TransitExpense['reason'])}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="no_service">سرویس نیامد / لغو شد</option>
                  <option value="service_missed">جاماندن از سرویس</option>
                  <option value="overtime">اضافه‌کاری / خارج از ساعت سرویس</option>
                  <option value="emergency">مورد اضطراری / تعویض شیفت ناگهانی</option>
                  <option value="other">سایر دلایل</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    مبدا:
                  </label>
                  <input
                    type="text"
                    value={expOrigin}
                    onChange={(e) => setExpOrigin(e.target.value)}
                    placeholder="مثلاً: منزل"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    مقصد:
                  </label>
                  <input
                    type="text"
                    value={expDestination}
                    onChange={(e) => setExpDestination(e.target.value)}
                    placeholder="مثلاً: شرکت / بیمارستان"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  کد پیگیری یا شماره فاکتور اسنپ (اختیاری):
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={expReceipt}
                  onChange={(e) => setExpReceipt(e.target.value)}
                  placeholder="مثلاً: 9874523"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-left focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddExpenseOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black shadow-md hover:bg-amber-400 transition cursor-pointer"
                >
                  ثبت هزینه در تقویم
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
