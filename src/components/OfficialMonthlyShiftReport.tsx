import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Printer,
  Download,
  Copy,
  RotateCcw,
  Sparkles,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Trash2,
  Check,
  X,
  FileSpreadsheet,
  Building2,
  Users,
  Phone,
  HelpCircle,
  RefreshCw,
  FileDown,
  Loader2,
} from 'lucide-react';
import {
  StationPersonnelGroup,
  DriverContactItem,
  OfficialMonthlyReportData,
  GroupRosterConfig,
} from '../types';
import {
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
  toPersianDigits,
  getTodayJalali,
} from '../utils/jalali';
import { getGroupShiftForDate, DEFAULT_ROSTER_CONFIG } from '../utils/rosterCalculator';
import { pushBackHandler } from '../utils/backButtonManager';
import { exportElementToPdf } from '../utils/pdfGenerator';

// Default station personnel taken exactly from the company's uploaded document (سشرکت.png)
export const DEFAULT_STATIONS_DATA: StationPersonnelGroup[] = [
  {
    stationName: 'اصفهان ۱',
    shiftA: ['بهرامی', 'سیامک'],
    shiftB: ['چوپانی', 'دوستی'],
    shiftC: ['ابراهیمی', 'شادمان'],
    shiftD: ['فروزمند', 'جهانبانی'],
  },
  {
    stationName: 'اصفهان ۲',
    shiftA: ['فاضل', 'اسکندری'],
    shiftB: ['شهسواری', 'دیلمی نژاد'],
    shiftC: ['حاجیان', 'تقوی'],
    shiftD: ['موسوی', 'صفاری'],
  },
  {
    stationName: 'اصفهان ۱۰',
    shiftA: ['امیرکاوه', 'حاج صادقی'],
    shiftB: ['باقری', 'کاوه'],
    shiftC: ['صفری', 'پورشفیعی'],
    shiftD: ['کمالی', 'اقتصادی'],
  },
  {
    stationName: 'اصفهان ۳',
    shiftA: ['کبیری‌زاده', 'عطایی', 'هوایی'],
    shiftB: ['امینی', 'همتیان', 'مازیار'],
    shiftC: ['ابراهیم زاده', 'رجائی', 'رحیمی'],
    shiftD: ['ترابی', 'خوش نیت', 'ترکی'],
  },
];

// Default drivers and contact numbers taken exactly from the document
export const DEFAULT_DRIVERS = ['براتی', 'صادقی', 'عرب', 'سواری', 'عالی پور'];

export const DEFAULT_DRIVER_CONTACTS: DriverContactItem[] = [
  { id: 'dc-1', name: 'براتی', role: 'راننده ون', phone: '09100939599' },
  { id: 'dc-2', name: 'عالی‌پور', role: 'راننده ون', phone: '09140236737' },
  { id: 'dc-3', name: 'سجاد براتی', role: 'راننده سرویس', phone: '09136716729' },
  { id: 'dc-4', name: 'بشیر صادقی', role: 'راننده سرویس', phone: '09131372582' },
  { id: 'dc-5', name: 'مجید عرب', role: 'راننده سواری', phone: '09138689519' },
  { id: 'dc-6', name: 'اکبر سواری', role: 'راننده سواری', phone: '09138144012' },
];

interface OfficialMonthlyShiftReportProps {
  rosterConfig?: GroupRosterConfig;
  onClose?: () => void;
  initialYear?: number;
  initialMonth?: number;
}

export const OfficialMonthlyShiftReport: React.FC<OfficialMonthlyShiftReportProps> = ({
  rosterConfig = DEFAULT_ROSTER_CONFIG,
  onClose,
  initialYear,
  initialMonth,
}) => {
  const today = getTodayJalali();

  // Selected Year & Month (Defaults to initial props, or 1405 Mordad from the user's uploaded paper, or current year)
  const [selectedYear, setSelectedYear] = useState<number>(() => {
    if (initialYear) return initialYear;
    const saved = localStorage.getItem('shiftyar_official_report_year');
    return saved ? parseInt(saved, 10) : 1405; // 1405 from the photo!
  });

  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
    if (initialMonth) return initialMonth;
    const saved = localStorage.getItem('shiftyar_official_report_month');
    return saved ? parseInt(saved, 10) : 5; // Mordad from the photo!
  });

  // Sync with initialYear/Month when parent changes
  useEffect(() => {
    if (initialYear && initialYear !== selectedYear) {
      setSelectedYear(initialYear);
    }
  }, [initialYear]);

  useEffect(() => {
    if (initialMonth && initialMonth !== selectedMonth) {
      setSelectedMonth(initialMonth);
    }
  }, [initialMonth]);

  const [reportTitle, setReportTitle] = useState<string>(() => {
    const saved = localStorage.getItem('shiftyar_official_report_title');
    return saved || 'برنامه شیفت مجتمع اصفهان';
  });

  // Stations & Personnel data
  const [stations, setStations] = useState<StationPersonnelGroup[]>(() => {
    try {
      const saved = localStorage.getItem('shiftyar_official_report_stations');
      return saved ? JSON.parse(saved) : DEFAULT_STATIONS_DATA;
    } catch {
      return DEFAULT_STATIONS_DATA;
    }
  });

  // Drivers and contacts
  const [drivers, setDrivers] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('shiftyar_official_report_drivers');
      return saved ? JSON.parse(saved) : DEFAULT_DRIVERS;
    } catch {
      return DEFAULT_DRIVERS;
    }
  });

  const [driverContacts, setDriverContacts] = useState<DriverContactItem[]>(() => {
    try {
      const saved = localStorage.getItem('shiftyar_official_report_contacts');
      return saved ? JSON.parse(saved) : DEFAULT_DRIVER_CONTACTS;
    } catch {
      return DEFAULT_DRIVER_CONTACTS;
    }
  });

  // Manual shift overrides per date key: `${year}-${month}-${day}` -> { A, B, C, D }
  // Enables the supervisor to manually edit ("خودشم بتونه دستی") any cell!
  const [manualCellShifts, setManualCellShifts] = useState<Record<string, { A: string; B: string; C: string; D: string }>>(() => {
    try {
      const saved = localStorage.getItem('shiftyar_official_report_manual_shifts');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Station Filter: 'all' or specific station name
  const [selectedStationFilter, setSelectedStationFilter] = useState<string>('all');

  const displayedStations = useMemo(() => {
    if (selectedStationFilter === 'all') return stations;
    return stations.filter((st) => st.stationName === selectedStationFilter);
  }, [stations, selectedStationFilter]);

  // Modal / Inline Editing States
  const [editingCell, setEditingCell] = useState<{ day: number; shiftKey: 'A' | 'B' | 'C' | 'D' } | null>(null);
  const [isEditingStationsOpen, setIsEditingStationsOpen] = useState(false);
  const [isEditingDriversOpen, setIsEditingDriversOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const printableSheetRef = useRef<HTMLDivElement>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleExportPDF = async () => {
    if (!printableSheetRef.current) return;
    setIsExportingPdf(true);
    showToast('در حال آماده‌سازی و دانلود فایل PDF گزارش (لندسکیپ)...');
    try {
      const filename = `گزارش_رسمی_نوبت‌کاری_${MONTH_NAMES_FA[selectedMonth - 1]}_${selectedYear}.pdf`;
      const res = await exportElementToPdf(printableSheetRef.current, {
        filename,
        orientation: 'landscape',
        format: 'a4',
        scale: 2,
      });
      if (res.success) {
        showToast('فایل PDF با موفقیت دانلود شد.');
      } else {
        window.print();
      }
    } catch (e) {
      console.error('PDF generation error:', e);
      window.print();
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('shiftyar_official_report_year', selectedYear.toString());
    localStorage.setItem('shiftyar_official_report_month', selectedMonth.toString());
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    localStorage.setItem('shiftyar_official_report_title', reportTitle);
  }, [reportTitle]);

  useEffect(() => {
    localStorage.setItem('shiftyar_official_report_stations', JSON.stringify(stations));
  }, [stations]);

  useEffect(() => {
    localStorage.setItem('shiftyar_official_report_drivers', JSON.stringify(drivers));
  }, [drivers]);

  useEffect(() => {
    localStorage.setItem('shiftyar_official_report_contacts', JSON.stringify(driverContacts));
  }, [driverContacts]);

  useEffect(() => {
    localStorage.setItem('shiftyar_official_report_manual_shifts', JSON.stringify(manualCellShifts));
  }, [manualCellShifts]);

  // Android Back button handler for open modals in official report
  useEffect(() => {
    if (isEditingStationsOpen) {
      return pushBackHandler(() => {
        setIsEditingStationsOpen(false);
        return true;
      });
    }
    if (isEditingDriversOpen) {
      return pushBackHandler(() => {
        setIsEditingDriversOpen(false);
        return true;
      });
    }
    if (editingCell !== null) {
      return pushBackHandler(() => {
        setEditingCell(null);
        return true;
      });
    }
  }, [isEditingStationsOpen, isEditingDriversOpen, editingCell]);

  // Sync listener from other tabs / backup restore
  useEffect(() => {
    const handleSync = () => {
      try {
        const savedStations = localStorage.getItem('shiftyar_official_report_stations');
        if (savedStations) setStations(JSON.parse(savedStations));
        const savedDrivers = localStorage.getItem('shiftyar_official_report_drivers');
        if (savedDrivers) setDrivers(JSON.parse(savedDrivers));
        const savedContacts = localStorage.getItem('shiftyar_official_report_contacts');
        if (savedContacts) setDriverContacts(JSON.parse(savedContacts));
        const savedManual = localStorage.getItem('shiftyar_official_report_manual_shifts');
        if (savedManual) setManualCellShifts(JSON.parse(savedManual));
      } catch {}
    };
    window.addEventListener('shiftyar_data_sync', handleSync);
    return () => window.removeEventListener('shiftyar_data_sync', handleSync);
  }, []);

  const daysInMonth = getDaysInJalaliMonth(selectedYear, selectedMonth);

  // Month navigation
  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  // Auto-calculated shift symbol for a group on a date
  // Translates: DAY_12H -> 'ر', NIGHT_12H -> 'ش', OFF -> '۱' or '۲'
  const getAutoShiftSymbol = (groupIndex: number, day: number): string => {
    const targetDate = { year: selectedYear, month: selectedMonth, day };
    const group = rosterConfig.groups[groupIndex] || rosterConfig.groups[0];
    const kind = getGroupShiftForDate(rosterConfig, group, targetDate);

    if (kind === 'DAY_12H') return 'ر';
    if (kind === 'NIGHT_12H') return 'ش';

    // For off days: compute cycle position to show '۱' or '۲'
    const dayMod = (day + groupIndex * 2) % 4;
    return dayMod === 0 ? '۲' : '۱';
  };

  // Get cell shift value for a day (Manual edit takes precedence, fallback to auto)
  const getShiftValue = (day: number, shiftKey: 'A' | 'B' | 'C' | 'D'): string => {
    const key = `${selectedYear}-${selectedMonth}-${day}`;
    if (manualCellShifts[key] && manualCellShifts[key][shiftKey] !== undefined) {
      return manualCellShifts[key][shiftKey];
    }

    const groupIndex = shiftKey === 'A' ? 0 : shiftKey === 'B' ? 1 : shiftKey === 'C' ? 2 : 3;
    return getAutoShiftSymbol(groupIndex, day);
  };

  // Handler to manually update a shift cell
  const handleUpdateShiftCell = (day: number, shiftKey: 'A' | 'B' | 'C' | 'D', newValue: string) => {
    const key = `${selectedYear}-${selectedMonth}-${day}`;
    const currentDayRecord = manualCellShifts[key] || {
      A: getShiftValue(day, 'A'),
      B: getShiftValue(day, 'B'),
      C: getShiftValue(day, 'C'),
      D: getShiftValue(day, 'D'),
    };

    setManualCellShifts((prev) => ({
      ...prev,
      [key]: {
        ...currentDayRecord,
        [shiftKey]: newValue,
      },
    }));
    setEditingCell(null);
    showToast(`شیفت ${shiftKey} در روز ${toPersianDigits(day)} به «${newValue}» تغییر یافت.`);
  };

  // Reset month's manual edits and recalculate automatically
  const handleResetCurrentMonthManualShifts = () => {
    if (confirm(`آیا از بازنشانی تغییرات دستی ماه ${MONTH_NAMES_FA[selectedMonth - 1]} به شیفت‌های خودکار الگو اطمینان دارید؟`)) {
      setManualCellShifts((prev) => {
        const next = { ...prev };
        for (let d = 1; d <= 31; d++) {
          delete next[`${selectedYear}-${selectedMonth}-${d}`];
        }
        return next;
      });
      showToast('شیفت‌های این ماه بر اساس الگوی هوشمند بازنشانی شدند.');
    }
  };

  // Load default photo template
  const handleLoadPhotoTemplate = () => {
    if (confirm('آیا مایلید تمام مشخصات، ایستگاه‌ها، پرسنل و رانندگان مطابق برگه اسکن شده شرکت بارگذاری شود؟')) {
      setSelectedYear(1405);
      setSelectedMonth(5);
      setReportTitle('برنامه شیفت مجتمع اصفهان');
      setStations(DEFAULT_STATIONS_DATA);
      setDrivers(DEFAULT_DRIVERS);
      setDriverContacts(DEFAULT_DRIVER_CONTACTS);
      showToast('الگوی رسمی مجتمع اصفهان با موفقیت بارگذاری شد.');
    }
  };

  // Sync stations and staff from registered workshops
  const handleSyncFromWorkshopsAndStaff = () => {
    try {
      const savedWs = localStorage.getItem('shiftyar_workshops');
      const savedStaff = localStorage.getItem('shiftyar_workshop_staff');
      if (!savedWs || !savedStaff) {
        showToast('هنوز کارگاه یا پرسنلی در تب کارگاه‌ها تعریف نشده است.');
        return;
      }
      const parsedWs: any[] = JSON.parse(savedWs);
      const parsedStaff: any[] = JSON.parse(savedStaff);

      if (parsedWs.length === 0) {
        showToast('لیست کارگاه‌ها خالی است.');
        return;
      }

      const newStations: StationPersonnelGroup[] = parsedWs.map((ws) => {
        const wsStaff = parsedStaff.filter((s) => s.workshopId === ws.id);
        const shiftA = wsStaff.filter((s) => s.groupId === 'group-a' || s.groupId.includes('a')).map((s) => s.name);
        const shiftB = wsStaff.filter((s) => s.groupId === 'group-b' || s.groupId.includes('b')).map((s) => s.name);
        const shiftC = wsStaff.filter((s) => s.groupId === 'group-c' || s.groupId.includes('c')).map((s) => s.name);
        const shiftD = wsStaff.filter((s) => s.groupId === 'group-d' || s.groupId.includes('d')).map((s) => s.name);

        return {
          stationName: ws.name,
          shiftA: shiftA.length > 0 ? shiftA : ['-'],
          shiftB: shiftB.length > 0 ? shiftB : ['-'],
          shiftC: shiftC.length > 0 ? shiftC : ['-'],
          shiftD: shiftD.length > 0 ? shiftD : ['-'],
        };
      });

      setStations(newStations);
      showToast(`${toPersianDigits(newStations.length)} کارگاه و پرسنل با موفقیت به جدول گزارش همگام شدند.`);
    } catch (e) {
      showToast('خطا در همگام‌سازی اطلاعات.');
    }
  };

  // Print function
  const handlePrint = () => {
    window.print();
  };

  // Export to CSV
  const handleExportCSV = () => {
    let csv = `\uFEFF${reportTitle}\n`;
    csv += `شروع از تاریخ: ${selectedYear}/${String(selectedMonth).padStart(2, '0')}/01\n\n`;

    // Stations
    csv += 'ایستگاه,شیفت A,شیفت B,شیفت C,شیفت D\n';
    stations.forEach((st) => {
      csv += `"${st.stationName}","${st.shiftA.join(' - ')}","${st.shiftB.join(' - ')}","${st.shiftC.join(' - ')}","${st.shiftD.join(' - ')}"\n`;
    });

    csv += '\nجدول روزانه نوبت‌کاری\n';
    csv += 'تاریخ,روز هفته,شیفت A,شیفت B,شیفت C,شیفت D\n';
    for (let day = 1; day <= daysInMonth; day++) {
      const weekday = WEEKDAY_NAMES_FA[getWeekdayIndex({ year: selectedYear, month: selectedMonth, day })];
      const valA = getShiftValue(day, 'A');
      const valB = getShiftValue(day, 'B');
      const valC = getShiftValue(day, 'C');
      const valD = getShiftValue(day, 'D');
      csv += `${selectedYear}/${String(selectedMonth).padStart(2, '0')}/${String(day).padStart(2, '0')},${weekday},${valA},${valB},${valC},${valD}\n`;
    }

    csv += '\nلیست رانندگان و سرویس\n';
    driverContacts.forEach((dc) => {
      csv += `"${dc.name}","${dc.role}","${dc.phone}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `برنامه_شیفت_${reportTitle.replace(/\s+/g, '_')}_${selectedYear}_${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('فایل اکسل (CSV) با موفقیت دانلود شد.');
  };

  // Helper for cell badge styling matching photo
  const getBadgeStyle = (val: string) => {
    switch (val) {
      case 'ر':
        // Day shift: Bright yellow highlight from photo
        return 'bg-amber-300 dark:bg-amber-400 text-slate-950 font-black border border-amber-500 shadow-xs';
      case 'ش':
        // Night shift: Sky/cyan or slate soft
        return 'bg-sky-200 dark:bg-sky-300 text-sky-950 font-black border border-sky-400 shadow-xs';
      case 'م':
        // Leave
        return 'bg-pink-300 text-pink-950 font-black border border-pink-500';
      case 'ج':
        // Swap
        return 'bg-orange-300 text-orange-950 font-black border border-orange-500';
      case 'اض':
        // Overtime
        return 'bg-purple-300 text-purple-950 font-black border border-purple-500';
      case '۱':
      case '۲':
      default:
        // Off day
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-300 dark:border-slate-700';
    }
  };

  return (
    <div className="space-y-4 text-right">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-2xl border border-slate-700 text-xs font-bold animate-in fade-in print:hidden">
          {toastMessage}
        </div>
      )}

      {/* Top Toolbar (Hidden when printing!) */}
      <div className="print:hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
                <FileSpreadsheet className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  فرم رسمی گزارش نوبت‌کاری مجتمع (طرح چاپی استاندارد شرکت)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  گزارش ماهیانه تفکیکی ایستگاه‌ها، شیفت‌های A, B, C, D، رانندگان و شماره تماس با امکان ویرایش دستی و چاپ A4
                </p>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleLoadPhotoTemplate}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 hover:bg-amber-100 rounded-xl text-xs font-bold border border-amber-300 dark:border-amber-700 transition cursor-pointer"
              title="بارگذاری اسامی و شماره‌های سند مجتمع اصفهان"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>بارگذاری الگوی عکس (مرداد ۱۴۰۵)</span>
            </button>

            <button
              onClick={handleExportPDF}
              disabled={isExportingPdf}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-black shadow-md transition cursor-pointer disabled:opacity-50"
              title="دانلود فایل PDF گزارش رسمی با ابعاد استاندارد A4 لندسکیپ"
            >
              {isExportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              <span>دانلود PDF (A4)</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 transition cursor-pointer"
              title="چاپ مستقیم با پرینتر مرورگر"
            >
              <Printer className="w-4 h-4" />
              <span>چاپ پرینتر</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>اکسل (CSV)</span>
            </button>

            <button
              onClick={handleResetCurrentMonthManualShifts}
              className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
              title="بازنشانی تغییرات دستی این ماه به حالت خودکار"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {onClose && (
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Month Selector & Controls */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-500">انتخاب ماه و سال گزارش:</span>
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
              <button
                onClick={handleNextMonth}
                className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
                title="ماه بعد"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Month Dropdown */}
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
                className="bg-transparent text-xs font-black text-slate-900 dark:text-white px-2 py-1 cursor-pointer focus:outline-none"
              >
                {MONTH_NAMES_FA.map((m, idx) => (
                  <option key={idx} value={idx + 1} className="dark:bg-slate-900">
                    {m}
                  </option>
                ))}
              </select>

              {/* Year Dropdown */}
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                className="bg-transparent text-xs font-black text-slate-900 dark:text-white px-2 py-1 cursor-pointer focus:outline-none font-mono"
              >
                {[1403, 1404, 1405, 1406, 1407, 1408].map((y) => (
                  <option key={y} value={y} className="dark:bg-slate-900">
                    {toPersianDigits(y)}
                  </option>
                ))}
              </select>

              <button
                onClick={handlePrevMonth}
                className="p-1.5 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
                title="ماه قبل"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => {
                setSelectedYear(today.year);
                setSelectedMonth(today.month);
              }}
              className="px-2.5 py-1 text-xs font-bold text-blue-600 hover:underline cursor-pointer"
            >
              ماه جاری ({MONTH_NAMES_FA[today.month - 1]} {toPersianDigits(today.year)})
            </button>

            {/* Single Workshop vs All Workshops Selector */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-bold text-slate-500 px-1.5">نحوه گزارش:</span>
              <select
                value={selectedStationFilter}
                onChange={(e) => setSelectedStationFilter(e.target.value)}
                className="bg-white dark:bg-slate-900 text-xs font-black text-slate-900 dark:text-white px-2 py-1 rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer"
              >
                <option value="all">🏢 تمام کارگاه‌ها / ایستگاه‌ها (جامع مجتمع)</option>
                {stations.map((st, sIdx) => (
                  <option key={sIdx} value={st.stationName}>
                    📌 تک کارگاهی: {st.stationName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Editing Toggles */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleSyncFromWorkshopsAndStaff}
              className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-700 dark:text-sky-300 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-bold transition cursor-pointer"
              title="بارگذاری اسامی و ساختار کارگاه‌ها از بخش مدیریت کارگاه‌ها"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>همگام‌سازی از کارگاه‌ها</span>
            </button>

            <button
              onClick={() => setIsEditingStationsOpen(true)}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-blue-500" />
              <span>ویرایش ایستگاه‌ها و پرسنل ({toPersianDigits(stations.length)})</span>
            </button>

            <button
              onClick={() => setIsEditingDriversOpen(true)}
              className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-500" />
              <span>ویرایش رانندگان و شماره‌ها ({toPersianDigits(driverContacts.length)})</span>
            </button>
          </div>
        </div>

        {/* Tip for manual edit */}
        <div className="bg-amber-50/70 dark:bg-amber-950/30 p-2.5 rounded-2xl border border-amber-200 dark:border-amber-800/50 flex items-center justify-between text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              💡 <strong>ویرایش دستی:</strong> برای تغییر دستی هر شیفت در روز دلخواه، کافیست روی نماد آن روز در جدول کلیک کنید و بین «ر» روزکار، «ش» شب‌کار، «۱»، «۲»، «م» مرخصی، یا «اض» انتخاب نمایید.
            </span>
          </div>
          <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400">
            شروع دوره: {selectedYear}/{String(selectedMonth).padStart(2, '0')}/01
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* PRINTABLE OFFICIAL REPORT CANVAS (Landscape Styled) */}
      {/* ========================================================= */}
      <div ref={printableSheetRef} className="bg-white text-black p-4 sm:p-6 rounded-3xl border border-slate-300 shadow-sm print:p-0 print:border-none print:shadow-none print:rounded-none">
        {/* Document Header (Identical to scan header) */}
        <div className="border-2 border-black p-3 bg-amber-50/40 print:bg-transparent rounded-2xl mb-3">
          <div className="flex items-center justify-between">
            {/* Start Date */}
            <div className="text-right">
              <span className="text-sm font-black block">
                شروع از تاریخ: {toPersianDigits(selectedYear)}/{toPersianDigits(String(selectedMonth).padStart(2, '0'))}/۰۱
              </span>
              <span className="text-[10px] text-slate-600 block mt-0.5">
                ماه {MONTH_NAMES_FA[selectedMonth - 1]} سال {toPersianDigits(selectedYear)} (دوره ماهیانه {toPersianDigits(daysInMonth)} روز)
              </span>
            </div>

            {/* Center / Right Title */}
            <div className="text-center flex-1">
              <h1 className="text-base sm:text-xl font-black tracking-tight text-slate-950">
                {reportTitle}
              </h1>
              <span className="text-[11px] font-bold text-slate-700">
                جدول زمان‌بندی عملیات و نوبت‌کاری پیوسته مجتمع
              </span>
            </div>

            {/* Shift legend stamp */}
            <div className="text-left font-mono text-xs font-bold border border-black/30 p-1.5 rounded-lg bg-white">
              <div className="text-[10px]">راهنما: <strong className="bg-amber-300 px-1 rounded">ر</strong>=روزکار | <strong className="bg-sky-200 px-1 rounded">ش</strong>=شب‌کار | <strong>۱, ۲</strong>=استراحت</div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* TOP SECTION: Stations & Personnel Table (Right) + Day Matrix (Center) */}
        {/* ========================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* 1. Stations and Shift Personnel (5 Columns in Grid) */}
          <div className="lg:col-span-5 space-y-2">
            <div className="border border-black rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 border-b border-black text-center font-black text-[11px]">
                    <th className="p-1.5 border-l border-black w-20">ایستگاه</th>
                    <th className="p-1.5 border-l border-black bg-blue-50">شیفت A</th>
                    <th className="p-1.5 border-l border-black bg-teal-50">شیفت B</th>
                    <th className="p-1.5 border-l border-black bg-amber-50">شیفت C</th>
                    <th className="p-1.5 bg-purple-50">شیفت D</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/40 text-[11px]">
                  {displayedStations.map((st, sIdx) => (
                    <tr key={sIdx} className="hover:bg-slate-50">
                      <td className="p-2 font-black bg-slate-50 border-l border-black text-center align-middle">
                        {st.stationName}
                      </td>
                      <td className="p-1.5 border-l border-black align-top">
                        <div className="space-y-0.5">
                          {st.shiftA.map((name, i) => (
                            <div key={i} className="font-bold text-slate-900">
                              {name}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="p-1.5 border-l border-black align-top">
                        <div className="space-y-0.5">
                          {st.shiftB.map((name, i) => (
                            <div key={i} className="font-bold text-slate-900">
                              {name}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="p-1.5 border-l border-black align-top">
                        <div className="space-y-0.5">
                          {st.shiftC.map((name, i) => (
                            <div key={i} className="font-bold text-slate-900">
                              {name}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="p-1.5 align-top">
                        <div className="space-y-0.5">
                          {st.shiftD.map((name, i) => (
                            <div key={i} className="font-bold text-slate-900">
                              {name}
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Drivers Summary Box on the left side */}
            <div className="border border-black rounded-xl p-2.5 bg-slate-50 text-xs space-y-1.5">
              <div className="flex items-center justify-between border-b border-black/20 pb-1 font-black">
                <span>ناوگان سرویس و رانندگان مجتمع:</span>
                <span className="text-[10px] text-slate-600">پوشش ایاب و ذهاب ۲۴س</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {drivers.map((drv, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 bg-white border border-slate-300 rounded-lg font-black text-[11px]"
                  >
                    {drv}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Monthly Shift Schedule Table (7 Columns in Grid) */}
          <div className="lg:col-span-7">
            <div className="border border-black rounded-xl overflow-x-auto shadow-xs">
              <table className="w-full text-center text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-200 border-b border-black font-black text-[11px]">
                    <th className="p-1.5 border-l border-black w-24">تاریخ</th>
                    <th className="p-1.5 border-l border-black w-20">روز</th>
                    <th className="p-1.5 border-l border-black bg-blue-100 text-blue-950 font-black">
                      شیفت A
                    </th>
                    <th className="p-1.5 border-l border-black bg-teal-100 text-teal-950 font-black">
                      شیفت B
                    </th>
                    <th className="p-1.5 border-l border-black bg-amber-100 text-amber-950 font-black">
                      شیفت C
                    </th>
                    <th className="p-1.5 bg-purple-100 text-purple-950 font-black">
                      شیفت D
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/30 text-xs">
                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const day = idx + 1;
                    const weekday =
                      WEEKDAY_NAMES_FA[
                        getWeekdayIndex({
                          year: selectedYear,
                          month: selectedMonth,
                          day,
                        })
                      ];
                    const isFriday = weekday === 'جمعه';

                    const valA = getShiftValue(day, 'A');
                    const valB = getShiftValue(day, 'B');
                    const valC = getShiftValue(day, 'C');
                    const valD = getShiftValue(day, 'D');

                    return (
                      <tr
                        key={day}
                        className={`hover:bg-amber-50/50 transition-colors ${
                          isFriday ? 'bg-rose-50/60 font-black' : ''
                        }`}
                      >
                        {/* Date column (e.g. 1405/05/01) */}
                        <td className="p-1 border-l border-black font-mono text-[11px] font-bold text-slate-800">
                          {toPersianDigits(selectedYear)}/{toPersianDigits(String(selectedMonth).padStart(2, '0'))}/{toPersianDigits(String(day).padStart(2, '0'))}
                        </td>

                        {/* Weekday name */}
                        <td
                          className={`p-1 border-l border-black text-[11px] font-bold ${
                            isFriday ? 'text-rose-600' : 'text-slate-700'
                          }`}
                        >
                          {weekday}
                        </td>

                        {/* Shift A */}
                        <td className="p-1 border-l border-black">
                          <button
                            type="button"
                            onClick={() => setEditingCell({ day, shiftKey: 'A' })}
                            className={`w-7 h-7 mx-auto rounded flex items-center justify-center cursor-pointer transition active:scale-95 ${getBadgeStyle(
                              valA
                            )}`}
                            title="کلیک جهت ویرایش دستی شیفت A"
                          >
                            {valA}
                          </button>
                        </td>

                        {/* Shift B */}
                        <td className="p-1 border-l border-black">
                          <button
                            type="button"
                            onClick={() => setEditingCell({ day, shiftKey: 'B' })}
                            className={`w-7 h-7 mx-auto rounded flex items-center justify-center cursor-pointer transition active:scale-95 ${getBadgeStyle(
                              valB
                            )}`}
                            title="کلیک جهت ویرایش دستی شیفت B"
                          >
                            {valB}
                          </button>
                        </td>

                        {/* Shift C */}
                        <td className="p-1 border-l border-black">
                          <button
                            type="button"
                            onClick={() => setEditingCell({ day, shiftKey: 'C' })}
                            className={`w-7 h-7 mx-auto rounded flex items-center justify-center cursor-pointer transition active:scale-95 ${getBadgeStyle(
                              valC
                            )}`}
                            title="کلیک جهت ویرایش دستی شیفت C"
                          >
                            {valC}
                          </button>
                        </td>

                        {/* Shift D */}
                        <td className="p-1">
                          <button
                            type="button"
                            onClick={() => setEditingCell({ day, shiftKey: 'D' })}
                            className={`w-7 h-7 mx-auto rounded flex items-center justify-center cursor-pointer transition active:scale-95 ${getBadgeStyle(
                              valD
                            )}`}
                            title="کلیک جهت ویرایش دستی شیفت D"
                          >
                            {valD}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* BOTTOM SECTION: Phone Contacts Table & Signatures */}
        {/* ========================================================= */}
        <div className="mt-4 pt-3 border-t-2 border-black grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          {/* Driver contact table */}
          <div className="md:col-span-8">
            <div className="border border-black rounded-xl overflow-hidden text-xs">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-200 border-b border-black text-[11px] font-black">
                    <th className="p-1.5 border-l border-black">ردیف</th>
                    <th className="p-1.5 border-l border-black">نام و نام خانوادگی</th>
                    <th className="p-1.5 border-l border-black">سمت / مسئولیت</th>
                    <th className="p-1.5 text-center">شماره همراه تماس اضطراری</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/30 text-[11px]">
                  {driverContacts.map((c, i) => (
                    <tr key={c.id || i} className="hover:bg-slate-50">
                      <td className="p-1.5 border-l border-black text-center font-mono font-bold text-slate-500">
                        {toPersianDigits(i + 1)}
                      </td>
                      <td className="p-1.5 border-l border-black font-black text-slate-900">{c.name}</td>
                      <td className="p-1.5 border-l border-black font-bold text-slate-700">{c.role}</td>
                      <td className="p-1.5 text-center font-mono font-black text-slate-900 dir-ltr">
                        {c.phone}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Official Signature Box */}
          <div className="md:col-span-4 border border-black rounded-xl p-3 bg-slate-50 text-xs space-y-4">
            <div className="text-center font-black border-b border-black/20 pb-1">
              تاییدیه و دستور سرپرست شیفت مجتمع
            </div>
            <div className="flex justify-between text-[11px] text-slate-700 pt-4">
              <div>
                <span>نام سرپرست شیفت:</span>
                <strong className="block text-slate-950 font-black mt-1">مهندس ناظر</strong>
              </div>
              <div className="text-left">
                <span>امضاء و تاریخ:</span>
                <div className="h-8 border-b border-dashed border-black/40 mt-1 w-24"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* POPUP: MANUAL CELL EDIT MODAL ("خودشم بتونه دستی") */}
      {/* ========================================================= */}
      {editingCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 w-full max-w-sm border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                تغییر دستی شیفت {editingCell.shiftKey} (روز {toPersianDigits(editingCell.day)}{' '}
                {MONTH_NAMES_FA[selectedMonth - 1]})
              </h4>
              <button
                onClick={() => setEditingCell(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              کد شیفت مورد نظر را برای این روز انتخاب کنید یا نماد دلخواه بنویسید:
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleUpdateShiftCell(editingCell.day, editingCell.shiftKey, 'ر')}
                className="p-2.5 rounded-xl bg-amber-300 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <span>ر (روزکار)</span>
              </button>

              <button
                type="button"
                onClick={() => handleUpdateShiftCell(editingCell.day, editingCell.shiftKey, 'ش')}
                className="p-2.5 rounded-xl bg-sky-200 hover:bg-sky-300 text-sky-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <span>ش (شب‌کار)</span>
              </button>

              <button
                type="button"
                onClick={() => handleUpdateShiftCell(editingCell.day, editingCell.shiftKey, '۱')}
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>۱ (استراحت اول)</span>
              </button>

              <button
                type="button"
                onClick={() => handleUpdateShiftCell(editingCell.day, editingCell.shiftKey, '۲')}
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>۲ (استراحت دوم / آف)</span>
              </button>

              <button
                type="button"
                onClick={() => handleUpdateShiftCell(editingCell.day, editingCell.shiftKey, 'م')}
                className="p-2.5 rounded-xl bg-pink-100 dark:bg-pink-950 text-pink-700 dark:text-pink-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>م (مرخصی)</span>
              </button>

              <button
                type="button"
                onClick={() => handleUpdateShiftCell(editingCell.day, editingCell.shiftKey, 'اض')}
                className="p-2.5 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>اض (اضافه‌کاری)</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setEditingCell(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* POPUP: EDIT STATIONS & PERSONNEL MODAL */}
      {/* ========================================================= */}
      {isEditingStationsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-2xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-500" />
                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                  ویرایش ایستگاه‌ها و اسامی پرسنل شیفت‌های A, B, C, D
                </h4>
              </div>
              <button
                onClick={() => setIsEditingStationsOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {stations.map((st, sIdx) => (
                <div
                  key={sIdx}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-500">ایستگاه #{toPersianDigits(sIdx + 1)}:</span>
                      <input
                        type="text"
                        value={st.stationName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setStations((prev) =>
                            prev.map((item, idx) => (idx === sIdx ? { ...item, stationName: val } : item))
                          );
                        }}
                        className="px-2.5 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs font-black text-slate-900 dark:text-white"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (stations.length <= 1) {
                          alert('حداقل یک ایستگاه باید ثبت باشد.');
                          return;
                        }
                        setStations((prev) => prev.filter((_, idx) => idx !== sIdx));
                      }}
                      className="text-rose-500 hover:text-rose-700 p-1 text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <label className="text-[11px] font-bold text-blue-600 dark:text-blue-400 block mb-1">
                        شیفت A (با کاما جدا کنید):
                      </label>
                      <input
                        type="text"
                        value={st.shiftA.join(', ')}
                        onChange={(e) => {
                          const arr = e.target.value.split(/[,،]/).map((s) => s.trim()).filter(Boolean);
                          setStations((prev) =>
                            prev.map((item, idx) => (idx === sIdx ? { ...item, shiftA: arr } : item))
                          );
                        }}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-teal-600 dark:text-teal-400 block mb-1">
                        شیفت B:
                      </label>
                      <input
                        type="text"
                        value={st.shiftB.join(', ')}
                        onChange={(e) => {
                          const arr = e.target.value.split(/[,،]/).map((s) => s.trim()).filter(Boolean);
                          setStations((prev) =>
                            prev.map((item, idx) => (idx === sIdx ? { ...item, shiftB: arr } : item))
                          );
                        }}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-amber-600 dark:text-amber-400 block mb-1">
                        شیفت C:
                      </label>
                      <input
                        type="text"
                        value={st.shiftC.join(', ')}
                        onChange={(e) => {
                          const arr = e.target.value.split(/[,،]/).map((s) => s.trim()).filter(Boolean);
                          setStations((prev) =>
                            prev.map((item, idx) => (idx === sIdx ? { ...item, shiftC: arr } : item))
                          );
                        }}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-purple-600 dark:text-purple-400 block mb-1">
                        شیفت D:
                      </label>
                      <input
                        type="text"
                        value={st.shiftD.join(', ')}
                        onChange={(e) => {
                          const arr = e.target.value.split(/[,،]/).map((s) => s.trim()).filter(Boolean);
                          setStations((prev) =>
                            prev.map((item, idx) => (idx === sIdx ? { ...item, shiftD: arr } : item))
                          );
                        }}
                        className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  const newSt: StationPersonnelGroup = {
                    stationName: `ایستگاه ${stations.length + 1}`,
                    shiftA: ['پرسنل جدید'],
                    shiftB: ['پرسنل جدید'],
                    shiftC: ['پرسنل جدید'],
                    shiftD: ['پرسنل جدید'],
                  };
                  setStations((prev) => [...prev, newSt]);
                }}
                className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-sky-300 rounded-xl text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ افزودن ایستگاه جدید</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsEditingStationsOpen(false);
                  showToast('تغییرات ایستگاه‌ها و پرسنل ذخیره شد.');
                }}
                className="px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-black shadow cursor-pointer"
              >
                تایید و اعمال
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* POPUP: EDIT DRIVERS & CONTACTS MODAL */}
      {/* ========================================================= */}
      {isEditingDriversOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 w-full max-w-xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 text-right max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Phone className="w-5 h-5 text-emerald-500" />
                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                  ویرایش لیست رانندگان و شماره‌های تماس سرویس
                </h4>
              </div>
              <button
                onClick={() => setIsEditingDriversOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black text-slate-700 dark:text-slate-300 block">
                اسامی رانندگان سرویس (با کاما جدا کنید):
              </label>
              <input
                type="text"
                value={drivers.join(', ')}
                onChange={(e) => {
                  const arr = e.target.value.split(/[,،]/).map((s) => s.trim()).filter(Boolean);
                  setDrivers(arr);
                }}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-2 pt-2">
              <label className="text-xs font-black text-slate-700 dark:text-slate-300 block">
                جدول شماره‌های همراه آقایان و رانندگان:
              </label>
              {driverContacts.map((item, idx) => (
                <div key={item.id || idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="نام"
                    value={item.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDriverContacts((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, name: val } : c))
                      );
                    }}
                    className="flex-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-black"
                  />
                  <input
                    type="text"
                    placeholder="سمت (راننده ون / سرویس)"
                    value={item.role}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDriverContacts((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, role: val } : c))
                      );
                    }}
                    className="flex-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold"
                  />
                  <input
                    type="text"
                    placeholder="شماره تماس"
                    value={item.phone}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDriverContacts((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, phone: val } : c))
                      );
                    }}
                    className="flex-1 px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-center"
                  />
                  <button
                    type="button"
                    onClick={() => setDriverContacts((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => {
                  const newContact: DriverContactItem = {
                    id: `dc-${Date.now()}`,
                    name: 'شخص جدید',
                    role: 'راننده سرویس',
                    phone: '09130000000',
                  };
                  setDriverContacts((prev) => [...prev, newContact]);
                }}
                className="flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-sky-400 hover:underline pt-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ افزودن شماره تماس جدید</span>
              </button>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsEditingDriversOpen(false);
                  showToast('لیست رانندگان و شماره‌های تماس ذخیره شد.');
                }}
                className="px-5 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-black shadow cursor-pointer"
              >
                تایید و اعمال
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
