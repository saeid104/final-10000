import React, { useState, useEffect } from 'react';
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
  Edit2,
  Star,
  Users,
  X,
} from 'lucide-react';
import { TransitServiceInfo, TransitExpense, DriverServiceItem } from '../types';
import { IranMobileInput } from './IranMobileInput';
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
  onUpdateExpense?: (expense: TransitExpense) => void;
  onDeleteExpense: (id: string) => void;
}

export const TransitTrackerTab: React.FC<TransitTrackerTabProps> = ({
  serviceInfo,
  expenses,
  onSaveServiceInfo,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}) => {
  const today = getTodayJalali();
  const [selectedYear, setSelectedYear] = useState<number>(today.year);
  const [selectedMonth, setSelectedMonth] = useState<number>(today.month);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState<boolean>(false);
  const [editingExpense, setEditingExpense] = useState<TransitExpense | null>(null);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);

  // Multiple Drivers Management State
  const initialDrivers: DriverServiceItem[] =
    serviceInfo?.driversList && serviceInfo.driversList.length > 0
      ? serviceInfo.driversList
      : serviceInfo?.driverName
      ? [
          {
            id: 'driver-default',
            driverName: serviceInfo.driverName,
            driverPhone: serviceInfo.driverPhone || '',
            routeTitle: 'سرویس اصلی روزکار',
            pickupStation: serviceInfo.pickupStation || '',
            pickupTime: serviceInfo.pickupTime || '06:00',
            returnStation: serviceInfo.returnStation || '',
            returnTime: serviceInfo.returnTime || '19:15',
            vehicleModel: serviceInfo.vehicleModel || 'مینی‌بوس',
            licensePlate: serviceInfo.licensePlate || '',
            isPrimary: true,
          },
        ]
      : [];

  const [drivers, setDrivers] = useState<DriverServiceItem[]>(initialDrivers);
  const [isDriverModalOpen, setIsDriverModalOpen] = useState<boolean>(false);
  const [editingDriver, setEditingDriver] = useState<DriverServiceItem | null>(null);

  // Sync drivers when serviceInfo changes externally (e.g. restore from backup or sample data)
  useEffect(() => {
    if (serviceInfo?.driversList && serviceInfo.driversList.length > 0) {
      setDrivers(serviceInfo.driversList);
    } else if (serviceInfo?.driverName) {
      setDrivers([
        {
          id: 'driver-default',
          driverName: serviceInfo.driverName,
          driverPhone: serviceInfo.driverPhone || '',
          routeTitle: 'سرویس اصلی',
          shiftTypeTag: 'all',
          pickupStation: serviceInfo.pickupStation || '',
          pickupTime: serviceInfo.pickupTime || '06:00',
          returnStation: serviceInfo.returnStation || '',
          returnTime: serviceInfo.returnTime || '19:15',
          vehicleModel: serviceInfo.vehicleModel || 'مینی‌بوس',
          licensePlate: serviceInfo.licensePlate || '',
          isPrimary: true,
        },
      ]);
    } else {
      setDrivers([]);
    }
  }, [serviceInfo]);

  // Driver Form states
  const [driverNameInput, setDriverNameInput] = useState<string>('');
  const [driverPhoneInput, setDriverPhoneInput] = useState<string>('');
  const [routeTitleInput, setRouteTitleInput] = useState<string>('');
  const [shiftTypeTagInput, setShiftTypeTagInput] = useState<DriverServiceItem['shiftTypeTag']>('all');
  const [pickupStationInput, setPickupStationInput] = useState<string>('');
  const [pickupTimeInput, setPickupTimeInput] = useState<string>('06:00');
  const [returnStationInput, setReturnStationInput] = useState<string>('');
  const [returnTimeInput, setReturnTimeInput] = useState<string>('19:15');
  const [vehicleModelInput, setVehicleModelInput] = useState<string>('');
  const [licensePlateInput, setLicensePlateInput] = useState<string>('');
  const [notesInput, setNotesInput] = useState<string>('');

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

  const handleOpenAddDriver = () => {
    setEditingDriver(null);
    setDriverNameInput('');
    setDriverPhoneInput('');
    setRouteTitleInput('');
    setShiftTypeTagInput('all');
    setPickupStationInput('');
    setPickupTimeInput('06:00');
    setReturnStationInput('');
    setReturnTimeInput('19:15');
    setVehicleModelInput('');
    setLicensePlateInput('');
    setNotesInput('');
    setIsDriverModalOpen(true);
  };

  const handleEditDriver = (driver: DriverServiceItem) => {
    setEditingDriver(driver);
    setDriverNameInput(driver.driverName);
    setDriverPhoneInput(driver.driverPhone);
    setRouteTitleInput(driver.routeTitle || '');
    setShiftTypeTagInput(driver.shiftTypeTag || 'all');
    setPickupStationInput(driver.pickupStation);
    setPickupTimeInput(driver.pickupTime);
    setReturnStationInput(driver.returnStation);
    setReturnTimeInput(driver.returnTime);
    setVehicleModelInput(driver.vehicleModel);
    setLicensePlateInput(driver.licensePlate);
    setNotesInput(driver.notes || '');
    setIsDriverModalOpen(true);
  };

  const handleSaveDriverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverNameInput.trim()) {
      alert('لطفاً نام راننده را وارد کنید.');
      return;
    }

    const newDriver: DriverServiceItem = {
      id: editingDriver?.id || `driver-${Date.now()}`,
      driverName: driverNameInput.trim(),
      driverPhone: driverPhoneInput.trim(),
      routeTitle: routeTitleInput.trim() || 'سرویس شرکت',
      shiftTypeTag: shiftTypeTagInput,
      pickupStation: pickupStationInput.trim(),
      pickupTime: pickupTimeInput,
      returnStation: returnStationInput.trim(),
      returnTime: returnTimeInput,
      vehicleModel: vehicleModelInput.trim() || 'خودرو سرویس',
      licensePlate: licensePlateInput.trim(),
      notes: notesInput.trim(),
      isPrimary: editingDriver ? editingDriver.isPrimary : drivers.length === 0,
    };

    let updatedDrivers: DriverServiceItem[];
    if (editingDriver) {
      updatedDrivers = drivers.map((d) => (d.id === editingDriver.id ? newDriver : d));
    } else {
      updatedDrivers = [...drivers, newDriver];
    }

    setDrivers(updatedDrivers);

    // Save to parent settings
    const primary = updatedDrivers.find((d) => d.isPrimary) || updatedDrivers[0] || newDriver;
    onSaveServiceInfo({
      driverName: primary.driverName,
      driverPhone: primary.driverPhone,
      pickupStation: primary.pickupStation,
      pickupTime: primary.pickupTime,
      returnStation: primary.returnStation,
      returnTime: primary.returnTime,
      vehicleModel: primary.vehicleModel,
      licensePlate: primary.licensePlate,
      notes: primary.notes,
      driversList: updatedDrivers,
    });

    setIsDriverModalOpen(false);
  };

  const handleDeleteDriver = (id: string) => {
    const updated = drivers.filter((d) => d.id !== id);
    setDrivers(updated);
    const primary = updated.find((d) => d.isPrimary) || updated[0];
    onSaveServiceInfo({
      driverName: primary?.driverName || '',
      driverPhone: primary?.driverPhone || '',
      pickupStation: primary?.pickupStation || '',
      pickupTime: primary?.pickupTime || '06:00',
      returnStation: primary?.returnStation || '',
      returnTime: primary?.returnTime || '19:15',
      vehicleModel: primary?.vehicleModel || '',
      licensePlate: primary?.licensePlate || '',
      notes: primary?.notes || '',
      driversList: updated,
    });
  };

  const handleSetPrimaryDriver = (id: string) => {
    const updated = drivers.map((d) => ({
      ...d,
      isPrimary: d.id === id,
    }));
    setDrivers(updated);
    const primary = updated.find((d) => d.id === id);
    if (primary) {
      onSaveServiceInfo({
        driverName: primary.driverName,
        driverPhone: primary.driverPhone,
        pickupStation: primary.pickupStation,
        pickupTime: primary.pickupTime,
        returnStation: primary.returnStation,
        returnTime: primary.returnTime,
        vehicleModel: primary.vehicleModel,
        licensePlate: primary.licensePlate,
        notes: primary.notes,
        driversList: updated,
      });
    }
  };

  // Expense Handlers
  const handleOpenAddExpense = () => {
    setEditingExpense(null);
    setExpYear(selectedYear);
    setExpMonth(selectedMonth);
    setExpDay(Math.min(today.day, getDaysInJalaliMonth(selectedYear, selectedMonth)));
    setExpAmount('');
    setExpType('snapp');
    setExpReason('no_service');
    setExpOrigin('منزل');
    setExpDestination('محل کار / شرکت');
    setExpNote('');
    setExpReceipt('');
    setIsAddExpenseOpen(true);
  };

  const handleEditExpense = (expense: TransitExpense) => {
    setEditingExpense(expense);
    setExpYear(expense.jalaliYear);
    setExpMonth(expense.jalaliMonth);
    setExpDay(expense.jalaliDay);
    setExpAmount(expense.amount.toString());
    setExpType(expense.serviceType);
    setExpReason(expense.reason);
    setExpOrigin(expense.origin);
    setExpDestination(expense.destination);
    setExpNote(expense.note || '');
    setExpReceipt(expense.receiptNumber || '');
    setIsAddExpenseOpen(true);
  };

  const handleSaveExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawEnglish = toEnglishDigits(expAmount);
    const cleanAmount = parseInt(rawEnglish.replace(/\D/g, ''), 10);
    if (!cleanAmount || cleanAmount <= 0) {
      alert('لطفاً مبلغ هزینه را به درستی وارد کنید.');
      return;
    }

    if (editingExpense) {
      const updatedExpense: TransitExpense = {
        ...editingExpense,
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
      };

      if (onUpdateExpense) {
        onUpdateExpense(updatedExpense);
      } else {
        onDeleteExpense(editingExpense.id);
        onAddExpense(updatedExpense);
      }
    } else {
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
    }

    setSelectedYear(expYear);
    setSelectedMonth(expMonth);
    setExpAmount('');
    setExpNote('');
    setExpReceipt('');
    setEditingExpense(null);
    setIsAddExpenseOpen(false);
  };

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
        (e) => {
          const typeLabel =
            e.serviceType === 'snapp'
              ? 'اسنپ'
              : e.serviceType === 'tapsi'
              ? 'تپسی'
              : e.serviceType === 'personal_car'
              ? 'خودروی شخصی/سوخت'
              : e.serviceType === 'agency'
              ? 'آژانس'
              : 'سایر';
          const reasonLabel =
            e.reason === 'no_service'
              ? 'عدم مراجعه سرویس'
              : e.reason === 'service_missed'
              ? 'جاماندن از سرویس'
              : e.reason === 'overtime'
              ? 'اضافه‌کاری خارج شیفت'
              : e.reason === 'emergency'
              ? 'فراخوان اضطراری'
              : 'سایر';
          return `• ${toPersianDigits(e.jalaliDay)} ${MONTH_NAMES_FA[selectedMonth - 1]}: ${toPersianDigits(
            e.amount.toLocaleString('fa-IR')
          )} تومان (${typeLabel}) - مسیر: ${e.origin} به ${e.destination} - علت: ${reasonLabel} ${
            e.receiptNumber ? `[کد فاکتور: ${e.receiptNumber}]` : ''
          } ${e.note ? `(${e.note})` : ''}`;
        }
      ),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  return (
    <div className="space-y-5 pb-20 animate-in fade-in duration-300 text-right">
      {/* Tab Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-md border border-blue-800/50">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 rounded-full text-sky-200 text-xs font-bold border border-blue-400/30">
              <Bus className="w-3.5 h-3.5 text-sky-300" />
              <span>مدیریت هوشمند سرویس و حمل و نقل</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black">
              ثبت چند راننده سرویس و مدیریت هزینه‌های ایاب و ذهاب
            </h2>
            <p className="text-xs text-blue-200/90 leading-relaxed max-w-xl">
              امکان تعریف چندین راننده سرویس (شیفت روز، شب، مسیرهای مختلف) و محاسبه خودکار جمع ماهیانه هزینه‌های تاکسی اینترنتی
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleOpenAddDriver}
              className="px-3.5 py-2.5 bg-blue-700 hover:bg-blue-600 text-white rounded-2xl text-xs font-bold shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>+ افزودن راننده سرویس</span>
            </button>

            <button
              onClick={handleOpenAddExpense}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-2xl text-xs font-black shadow-md transition flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>+ ثبت هزینه اسنپ/تپسی</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. Multi-Driver Service Cards Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-sky-400 flex items-center justify-center font-bold">
            <Bus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              لیست رانندگان و سرویس‌های ثبت‌شده ({toPersianDigits(drivers.length)} راننده)
            </h3>
            <p className="text-xs text-slate-400">
              مشخصات تماس سریع، مسیر و ساعت حرکت سرویس‌های مختلف
            </p>
          </div>
        </div>

        {/* Drivers Cards Grid */}
        {drivers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {drivers.map((drv) => (
              <div
                key={drv.id}
                className={`p-4 rounded-2xl border transition-all space-y-3 ${
                  drv.isPrimary
                    ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 ring-2 ring-blue-400/40'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-slate-900 dark:text-white">
                        {drv.driverName}
                      </h4>
                      {drv.isPrimary && (
                        <span className="text-[10px] font-bold px-2 py-0.2 bg-blue-900 text-white rounded-full">
                          سرویس پیش‌فرض
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-blue-700 dark:text-sky-300 font-bold block mt-0.5">
                      {drv.routeTitle || 'مسیر سرویس'} {drv.vehicleModel ? `• ${drv.vehicleModel}` : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                    {drv.driverPhone && (
                      <a
                        href={`tel:${drv.driverPhone}`}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 shrink-0"
                        title="تماس مستقیم با راننده سرویس"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>تماس سریع</span>
                      </a>
                    )}
                    <button
                      onClick={() => handleEditDriver(drv)}
                      className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
                      title="ویرایش مشخصات"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteDriver(drv.id)}
                      className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                      title="حذف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Stations and Time details */}
                <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-200 dark:border-slate-700/60">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-slate-400 block">ایستگاه و ساعت رفت:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block truncate">
                      {drv.pickupStation || 'ثبت نشده'}
                    </span>
                    <span className="text-[11px] font-mono text-blue-800 dark:text-sky-300 font-bold">
                      ساعت {toPersianDigits(drv.pickupTime)}
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[10px] text-slate-400 block">ایستگاه و ساعت برگشت:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block truncate">
                      {drv.returnStation || 'ثبت نشده'}
                    </span>
                    <span className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300 font-bold">
                      ساعت {toPersianDigits(drv.returnTime)}
                    </span>
                  </div>
                </div>

                {drv.licensePlate && (
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 bg-white/60 dark:bg-slate-900/60 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 inline-block">
                    پلاک خودرو: {drv.licensePlate}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/30 text-center space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              هنوز مشخصات راننده سرویسی ثبت نشده است.
            </p>
            <button
              onClick={handleOpenAddDriver}
              className="px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition"
            >
              + ثبت اولین راننده سرویس
            </button>
          </div>
        )}
      </div>

      {/* 2. Monthly Expenses Section */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Car className="w-4 h-4 text-amber-500" />
              <span>هزینه‌های ایاب و ذهاب، اسنپ و تپسی</span>
            </h3>
            <p className="text-xs text-slate-400">
              مدیریت فاکتورها، عدم حضور سرویس و اضافه‌کاری‌های ماه
            </p>
          </div>

          {/* Month Switcher Controls */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-2xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={handleNextMonth}
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition"
              title="ماه بعد"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-xs font-black text-slate-900 dark:text-white px-2">
              {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}
            </span>
            <button
              onClick={handlePrevMonth}
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition"
              title="ماه قبل"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Total Summary Banner */}
        <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-black/10 flex items-center justify-center font-black shrink-0">
              <CreditCard className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <span className="text-xs font-bold opacity-90 block">
                مجموع هزینه اسنپ/تپسی {MONTH_NAMES_FA[selectedMonth - 1]} {toPersianDigits(selectedYear)}:
              </span>
              <span className="text-lg sm:text-xl font-black font-mono">
                {toPersianDigits(totalMonthlyAmount.toLocaleString('fa-IR'))} تومان
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {monthlyExpenses.length > 0 && (
              <button
                onClick={copyMonthlyReportText}
                className="px-3 py-1.5 bg-slate-950 text-white rounded-xl text-xs font-bold shadow-xs hover:bg-slate-900 transition flex items-center gap-1.5 cursor-pointer"
              >
                {copySuccess ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copySuccess ? 'گزارش کپی شد' : 'کپی گزارش برای ارسال'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Expenses List */}
        {monthlyExpenses.length > 0 ? (
          <div className="space-y-2.5">
            {monthlyExpenses.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-slate-900 dark:text-white">
                      {toPersianDigits(item.jalaliDay)} {MONTH_NAMES_FA[item.jalaliMonth - 1]}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold text-[10px]">
                      {item.serviceType === 'snapp'
                        ? 'اسنپ'
                        : item.serviceType === 'tapsi'
                        ? 'تپسی'
                        : item.serviceType === 'personal_car'
                        ? 'خودروی شخصی'
                        : item.serviceType === 'agency'
                        ? 'آژانس'
                        : 'سایر'}
                    </span>
                    {item.receiptNumber && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px]">
                        کد فاکتور: {toPersianDigits(item.receiptNumber)}
                      </span>
                    )}
                    <span className="text-[11px] font-mono font-black text-slate-800 dark:text-slate-200">
                      {toPersianDigits(item.amount.toLocaleString('fa-IR'))} تومان
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    از {item.origin} به {item.destination} {item.note ? `• ${item.note}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleEditExpense(item)}
                    className="p-1.5 text-slate-400 hover:text-amber-600 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/30 transition cursor-pointer"
                    title="ویرایش هزینه"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDeleteExpense(item.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/30 text-center text-slate-400 text-xs">
            در این ماه هزینه‌ای برای ایاب و ذهاب ثبت نشده است.
          </div>
        )}
      </div>

      {/* Modal: Add/Edit Driver */}
      {isDriverModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-lg border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {editingDriver ? 'ویرایش اطلاعات راننده سرویس' : 'ثبت راننده سرویس جدید'}
              </h3>
              <button
                onClick={() => setIsDriverModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDriverSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    نام راننده: *
                  </label>
                  <input
                    type="text"
                    required
                    value={driverNameInput}
                    onChange={(e) => setDriverNameInput(e.target.value)}
                    placeholder="مثال: آقای اکبری"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                  />
                </div>

                <IranMobileInput
                  value={driverPhoneInput}
                  onChange={setDriverPhoneInput}
                  label="شماره موبایل راننده سرویس:"
                  placeholder="۰۹۱۲۳۴۵۶۷۸۹"
                />

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    عنوان مسیر / خط سرویس:
                  </label>
                  <input
                    type="text"
                    value={routeTitleInput}
                    onChange={(e) => setRouteTitleInput(e.target.value)}
                    placeholder="مثال: خط غرب تهران، آزادی به شرکت"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    اختصاص به شیفت کاری:
                  </label>
                  <select
                    value={shiftTypeTagInput}
                    onChange={(e) => setShiftTypeTagInput(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-xs"
                  >
                    <option value="all">عمومی / تمام شیفت‌ها</option>
                    <option value="morning">مخصوص شیفت روز / صبح</option>
                    <option value="evening">مخصوص شیفت عصر</option>
                    <option value="night">مخصوص شیفت شب</option>
                    <option value="holiday">سرویس جمعه‌ها و ایام تعطیل</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    مدل و نوع خودرو:
                  </label>
                  <input
                    type="text"
                    value={vehicleModelInput}
                    onChange={(e) => setVehicleModelInput(e.target.value)}
                    placeholder="مثال: مینی‌بوس هیوندای / ون"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ایستگاه سوار شدن (حرکت رفت به محل کار):
                  </label>
                  <input
                    type="text"
                    value={pickupStationInput}
                    onChange={(e) => setPickupStationInput(e.target.value)}
                    placeholder="فلکه صادقیه"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ساعت حرکت رفت (به محل کار):
                  </label>
                  <input
                    type="time"
                    value={pickupTimeInput}
                    onChange={(e) => setPickupTimeInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-center font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ایستگاه پیاده شدن (حرکت برگشت به منزل):
                  </label>
                  <input
                    type="text"
                    value={returnStationInput}
                    onChange={(e) => setReturnStationInput(e.target.value)}
                    placeholder="درب شرکت"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ساعت حرکت برگشت (به منزل):
                  </label>
                  <input
                    type="time"
                    value={returnTimeInput}
                    onChange={(e) => setReturnTimeInput(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-center font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  پلاک خودرو:
                </label>
                <input
                    type="text"
                    value={licensePlateInput}
                    onChange={(e) => setLicensePlateInput(e.target.value)}
                    placeholder="۱۲ الف ۳۴۵ ایران ۶۸"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-center"
                  />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsDriverModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl font-bold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl font-bold shadow-md"
                >
                  ذخیره مشخصات راننده
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add / Edit Expense */}
      {isAddExpenseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-md border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {editingExpense ? 'ویرایش هزینه ایاب و ذهاب' : 'ثبت هزینه جدید ایاب و ذهاب (اسنپ / تپسی)'}
              </h3>
              <button
                onClick={() => {
                  setIsAddExpenseOpen(false);
                  setEditingExpense(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExpenseSubmit} className="space-y-3 text-xs">
              {/* Date selection */}
              <div className="bg-slate-50 dark:bg-slate-800/70 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                <label className="block font-bold text-slate-700 dark:text-slate-300">
                  تاریخ ثبت سفر:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">روز</label>
                    <select
                      value={expDay}
                      onChange={(e) => setExpDay(Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-center cursor-pointer"
                    >
                      {Array.from(
                        { length: getDaysInJalaliMonth(expYear, expMonth) },
                        (_, i) => (
                          <option key={i + 1} value={i + 1}>
                            {toPersianDigits(i + 1)}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">ماه</label>
                    <select
                      value={expMonth}
                      onChange={(e) => {
                        const newM = Number(e.target.value);
                        setExpMonth(newM);
                        const maxD = getDaysInJalaliMonth(expYear, newM);
                        if (expDay > maxD) setExpDay(maxD);
                      }}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-center cursor-pointer text-xs"
                    >
                      {MONTH_NAMES_FA.map((mName, mIdx) => (
                        <option key={mIdx + 1} value={mIdx + 1}>
                          {mName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400 block mb-1">سال</label>
                    <select
                      value={expYear}
                      onChange={(e) => setExpYear(Number(e.target.value))}
                      className="w-full px-2 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-center cursor-pointer"
                    >
                      {[today.year - 1, today.year, today.year + 1].map((y) => (
                        <option key={y} value={y}>
                          {toPersianDigits(y)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">
                    مبلغ کرایه (تومان): *
                  </label>
                  {/* Quick Preset Buttons */}
                  <div className="flex items-center gap-1">
                    {[50000, 80000, 100000, 150000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setExpAmount(preset.toString())}
                        className="text-[10px] px-1.5 py-0.5 bg-slate-200 dark:bg-slate-700 hover:bg-amber-400 hover:text-slate-900 rounded font-mono transition cursor-pointer"
                      >
                        {toPersianDigits(preset / 1000)}ک
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  required
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="مثال: ۸۵۰۰۰"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-center font-black text-sm"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    نوع تاکسی / وسیله نقلیه:
                  </label>
                  <select
                    value={expType}
                    onChange={(e) => setExpType(e.target.value as any)}
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                  >
                    <option value="snapp">اسنپ (Snapp)</option>
                    <option value="tapsi">تپسی (Tapsi)</option>
                    <option value="agency">آژانس تلفنی</option>
                    <option value="personal_car">خودروی شخصی / سوخت و بنزین</option>
                    <option value="other">سایر / تاکسی دربست</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    دلیل استفاده:
                  </label>
                  <select
                    value={expReason}
                    onChange={(e) => setExpReason(e.target.value as any)}
                    className="w-full px-2.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold"
                  >
                    <option value="no_service">عدم مراجعه سرویس</option>
                    <option value="service_missed">جاماندن از سرویس</option>
                    <option value="overtime">اضافه‌کاری خارج شیفت</option>
                    <option value="emergency">فراخوان اضطراری</option>
                    <option value="other">سایر موارد</option>
                  </select>
                </div>
              </div>

              {/* Origin and Destination Fields */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    مبدأ حرکت:
                  </label>
                  <input
                    type="text"
                    value={expOrigin}
                    onChange={(e) => setExpOrigin(e.target.value)}
                    placeholder="مثال: منزل"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    مقصد حرکت:
                  </label>
                  <input
                    type="text"
                    value={expDestination}
                    onChange={(e) => setExpDestination(e.target.value)}
                    placeholder="مثال: شرکت / محل کار"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
              </div>

              {/* Tracking Receipt and Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    کد پیگیری سفر / شماره فاکتور:
                  </label>
                  <input
                    type="text"
                    value={expReceipt}
                    onChange={(e) => setExpReceipt(e.target.value)}
                    placeholder="مثال: SN-123456 یا رسید سوخت"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono text-center"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    توضیحات و علت (جهت کارگزینی):
                  </label>
                  <input
                    type="text"
                    value={expNote}
                    onChange={(e) => setExpNote(e.target.value)}
                    placeholder="مثال: شیفت فوق‌العاده شبانه"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddExpenseOpen(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl font-bold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl font-black shadow-md"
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
