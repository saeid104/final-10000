import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Printer,
  Download,
  Copy,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  FileSpreadsheet,
  Building2,
  Users,
  FileDown,
  Loader2,
  RotateCcw,
  Edit2,
  CheckCircle2,
  Factory,
  Wrench,
  Sun,
  Moon,
  Sunset,
  Coffee,
  Clock,
  ArrowRightLeft,
  Briefcase,
  Zap,
  Share2,
} from 'lucide-react';
import {
  GroupRosterConfig,
  GroupShiftKind,
  ShiftGroup,
  Workshop,
  WorkshopStaffMember,
  WorkshopDayOverride,
} from '../types';
import {
  MONTH_NAMES_FA,
  WEEKDAY_NAMES_FA,
  getDaysInJalaliMonth,
  getWeekdayIndex,
  toPersianDigits,
  getTodayJalali,
  formatJalaliReadable,
  SUPPORTED_JALALI_YEARS,
} from '../utils/jalali';
import {
  getGroupShiftForDate,
  getShiftKindMeta,
  DEFAULT_ROSTER_CONFIG,
} from '../utils/rosterCalculator';
import { pushBackHandler } from '../utils/backButtonManager';
import { exportElementToPdf } from '../utils/pdfGenerator';
import { cleanAndReconcileWorkshopOverrides } from '../utils/overrideIntegrity';
import { getLicenseInfo, LicenseInfo } from '../utils/licenseManager';
import { downloadBlobFile, shareOrDownloadFile } from '../utils/fileDownloader';
import { VipUpgradeModal } from './VipUpgradeModal';

const STORAGE_WORKSHOPS_KEY = 'shiftyar_workshops_list';
const STORAGE_STAFF_KEY = 'shiftyar_workshop_staff_list';
const STORAGE_WORKSHOP_OVERRIDES_KEY = 'shiftyar_workshop_overrides_list';

const DEFAULT_WORKSHOPS: Workshop[] = [];

const DEFAULT_STAFF: WorkshopStaffMember[] = [];

export interface OfficialMonthlyShiftReportProps {
  rosterConfig?: GroupRosterConfig;
  onClose?: () => void;
  initialYear?: number;
  initialMonth?: number;
  workshopId?: string;
  workshops?: Workshop[];
  staffList?: WorkshopStaffMember[];
  workshopOverrides?: WorkshopDayOverride[];
}

export const OfficialMonthlyShiftReport: React.FC<OfficialMonthlyShiftReportProps> = ({
  rosterConfig = DEFAULT_ROSTER_CONFIG,
  onClose,
  initialYear,
  initialMonth,
  workshopId,
  workshops: propWorkshops,
  staffList: propStaffList,
  workshopOverrides: propWorkshopOverrides,
}) => {
  const today = getTodayJalali();
  const printAreaRef = useRef<HTMLDivElement>(null);

  // Jalali Year & Month
  const [selectedYear, setSelectedYear] = useState<number>(() => {
    if (initialYear) return initialYear;
    const saved = localStorage.getItem('shiftyar_official_report_year');
    return saved ? parseInt(saved, 10) : today.year;
  });

  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
    if (initialMonth) return initialMonth;
    const saved = localStorage.getItem('shiftyar_official_report_month');
    return saved ? parseInt(saved, 10) : today.month;
  });

  // Load workshops from props or localStorage
  const workshops = useMemo<Workshop[]>(() => {
    if (propWorkshops && propWorkshops.length > 0) return propWorkshops;
    try {
      const saved = localStorage.getItem(STORAGE_WORKSHOPS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const mockIds = new Set(['ws-1', 'ws-2', 'ws-3', 'ws-10', 'ws-production', 'ws-maintenance', 'ws-warehouse']);
        return Array.isArray(parsed)
          ? parsed.filter((w: any) => !mockIds.has(w.id) && !w.name?.includes('اصفهان') && !w.name?.includes('ایستگاه ۱'))
          : [];
      }
      return DEFAULT_WORKSHOPS;
    } catch {
      return DEFAULT_WORKSHOPS;
    }
  }, [propWorkshops]);

  // Load staff from props or localStorage
  const staffList = useMemo<WorkshopStaffMember[]>(() => {
    if (propStaffList && propStaffList.length > 0) return propStaffList;
    try {
      const saved = localStorage.getItem(STORAGE_STAFF_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const mockStaffIds = new Set([
          'st-1', 'st-2', 'st-3', 'st-4', 'st-5', 'st-6', 'st-7', 'st-8',
          'st-9', 'st-10', 'st-11', 'st-12', 'st-13', 'st-14', 'st-15', 'st-16',
          'st-101', 'st-102', 'st-103', 'st-104', 'st-105', 'st-106', 'st-107', 'st-108',
          'st-201', 'st-202', 'st-203', 'st-204', 'st-301', 'st-302', 'st-303', 'st-304'
        ]);
        const mockWorkshopIds = new Set(['ws-1', 'ws-2', 'ws-3', 'ws-10', 'ws-production', 'ws-maintenance', 'ws-warehouse']);
        return Array.isArray(parsed)
          ? parsed.filter(
              (s: any) =>
                !mockStaffIds.has(s.id) &&
                !mockWorkshopIds.has(s.workshopId) &&
                !s.name?.includes('وحید') &&
                !s.name?.includes('انارکاوه') &&
                !s.name?.includes('انرکاوه') &&
                !s.name?.includes('اسکندری') &&
                !s.name?.includes('اسکتدری')
            )
          : [];
      }
      return DEFAULT_STAFF;
    } catch {
      return DEFAULT_STAFF;
    }
  }, [propStaffList]);

  // Load overrides from props or localStorage
  const workshopOverrides = useMemo<WorkshopDayOverride[]>(() => {
    if (propWorkshopOverrides && Array.isArray(propWorkshopOverrides)) {
      return cleanAndReconcileWorkshopOverrides(propWorkshopOverrides);
    }
    try {
      const saved =
        localStorage.getItem('shiftyar_workshop_overrides_v2') ||
        localStorage.getItem(STORAGE_WORKSHOP_OVERRIDES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const mockStaffIds = new Set([
            'st-1', 'st-2', 'st-3', 'st-4', 'st-5', 'st-6', 'st-7', 'st-8',
            'st-9', 'st-10', 'st-11', 'st-12', 'st-13', 'st-14', 'st-15', 'st-16',
            'st-101', 'st-102', 'st-103', 'st-104', 'st-105', 'st-106', 'st-107', 'st-108',
            'st-201', 'st-202', 'st-203', 'st-204', 'st-301', 'st-302', 'st-303', 'st-304'
          ]);
          const mockWorkshopIds = new Set(['ws-1', 'ws-2', 'ws-3', 'ws-10', 'ws-production', 'ws-maintenance', 'ws-warehouse']);
          const cleaned = parsed.filter((o: any) => !mockStaffIds.has(o.staffId) && !mockWorkshopIds.has(o.workshopId));
          return cleanAndReconcileWorkshopOverrides(cleaned);
        }
      }
      return [];
    } catch {
      return [];
    }
  }, [propWorkshopOverrides]);

  // Selected Workshop filter: 'all' or specific workshop id
  const [selectedWorkshopId, setSelectedWorkshopId] = useState<string>(() => {
    return workshopId || 'all';
  });

  useEffect(() => {
    if (workshopId) {
      setSelectedWorkshopId(workshopId);
    }
  }, [workshopId]);

  // Report Header Metadata
  const [companyName, setCompanyName] = useState<string>(() => {
    return localStorage.getItem('shiftyar_report_company_name') || 'مجتمع صنعتی و تولیدی';
  });

  const [documentNumber, setDocumentNumber] = useState<string>(() => {
    return (
      localStorage.getItem('shiftyar_report_doc_number') ||
      `SF-${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`
    );
  });

  const [isEditingHeader, setIsEditingHeader] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);

  // VIP License
  const [licenseInfo, setLicenseInfo] = useState<LicenseInfo>(getLicenseInfo());
  const [isVipModalOpen, setIsVipModalOpen] = useState(false);
  const [vipReason, setVipReason] = useState('');

  // PDF Generated Success Dialog
  const [pdfSuccessDialog, setPdfSuccessDialog] = useState<{
    filename: string;
    blob: Blob;
    url: string;
  } | null>(null);

  useEffect(() => {
    const onLicenseUpdate = () => {
      setLicenseInfo(getLicenseInfo());
    };
    window.addEventListener('shiftyar_license_changed', onLicenseUpdate);
    return () => window.removeEventListener('shiftyar_license_changed', onLicenseUpdate);
  }, []);

  // Sync year/month with initial props
  useEffect(() => {
    if (initialYear && initialYear !== selectedYear) setSelectedYear(initialYear);
  }, [initialYear]);

  useEffect(() => {
    if (initialMonth && initialMonth !== selectedMonth) setSelectedMonth(initialMonth);
  }, [initialMonth]);

  // Handle modal back button if onClose is provided
  useEffect(() => {
    if (!onClose) return;
    const removeHandler = pushBackHandler(onClose);
    return removeHandler;
  }, [onClose]);

  const daysInMonth = getDaysInJalaliMonth(selectedYear, selectedMonth);

  // Active workshop object
  const activeWorkshop = useMemo(() => {
    if (selectedWorkshopId === 'all') return null;
    return workshops.find((w) => w.id === selectedWorkshopId) || null;
  }, [workshops, selectedWorkshopId]);

  // Overrides for this month across target workshops
  const monthOverrides = useMemo(() => {
    const targetWorkshops = activeWorkshop ? [activeWorkshop] : workshops;
    const targetWsIds = new Set(targetWorkshops.map((w) => w.id));

    return workshopOverrides
      .filter((ov) => {
        const matchWs = targetWsIds.has(ov.workshopId);
        const matchY = Number(ov.jalaliYear) === Number(selectedYear);
        const matchM = Number(ov.jalaliMonth) === Number(selectedMonth);
        return matchWs && matchY && matchM;
      })
      .sort((a, b) => Number(a.jalaliDay) - Number(b.jalaliDay));
  }, [workshopOverrides, activeWorkshop, workshops, selectedYear, selectedMonth]);

  // Month navigation
  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedYear((y) => y - 1);
      setSelectedMonth(12);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedYear((y) => y + 1);
      setSelectedMonth(1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  // Compute shift for a specific workshop, group and day
  const getCellShift = (ws: Workshop, group: ShiftGroup, day: number) => {
    const targetDate = { year: selectedYear, month: selectedMonth, day };

    let effectiveGroup: ShiftGroup = { ...group };
    if (ws.defaultPatternId && !group.patternId) {
      effectiveGroup.patternId = ws.defaultPatternId;
    }

    const shiftKind = getGroupShiftForDate(rosterConfig, effectiveGroup, targetDate);
    const members = staffList.filter((s) => s.workshopId === ws.id && s.groupId === group.id);

    return {
      shiftKind,
      members,
    };
  };

  // Calculate monthly statistics for groups of the active workshop or all workshops
  const monthlyStats = useMemo(() => {
    const targetWorkshops = activeWorkshop ? [activeWorkshop] : workshops;
    const groupStats: Record<string, { day: number; night: number; off: number; hours: number; staffCount: number }> = {};

    rosterConfig.groups.forEach((grp) => {
      let dayCount = 0;
      let nightCount = 0;
      let offCount = 0;
      let totalHours = 0;
      let staffTotal = 0;

      targetWorkshops.forEach((ws) => {
        staffTotal += staffList.filter((s) => s.workshopId === ws.id && s.groupId === grp.id).length;

        for (let d = 1; d <= daysInMonth; d++) {
          const { shiftKind } = getCellShift(ws, grp, d);
          if (shiftKind === 'DAY_12H') {
            dayCount++;
            totalHours += 12;
          } else if (shiftKind === 'NIGHT_12H') {
            nightCount++;
            totalHours += 12;
          } else if (shiftKind === 'SHIFT_24H') {
            dayCount++;
            totalHours += 24;
          } else if (shiftKind === 'EVENING_8H') {
            dayCount++;
            totalHours += 8;
          } else {
            offCount++;
          }
        }
      });

      // Average days across workshops if multiple workshops
      const wsCount = Math.max(1, targetWorkshops.length);
      groupStats[grp.id] = {
        day: Math.round(dayCount / wsCount),
        night: Math.round(nightCount / wsCount),
        off: Math.round(offCount / wsCount),
        hours: Math.round(totalHours / wsCount),
        staffCount: staffTotal,
      };
    });

    return groupStats;
  }, [activeWorkshop, workshops, rosterConfig, selectedYear, selectedMonth, daysInMonth, staffList]);

  // Export to standard Excel (CSV with UTF-8 BOM)
  const handleExportCsv = () => {
    let csv = '\uFEFF'; // UTF-8 BOM
    csv += `"${companyName}"\n`;
    csv += `"گزارش رسمی نوبت‌کاری - ${MONTH_NAMES_FA[selectedMonth - 1]} ${toPersianDigits(selectedYear)}"\n`;
    csv += `"واحد/کارگاه: ${activeWorkshop ? activeWorkshop.name : 'تمام کارگاه‌های مجتمع'}"\n\n`;

    // Headers
    const headers = ['ردیف', 'تاریخ شمسی', 'روز هفته'];
    rosterConfig.groups.forEach((g) => {
      headers.push(`شیفت ${g.name}`);
    });
    csv += headers.map((h) => `"${h}"`).join(',') + '\n';

    // Rows
    for (let d = 1; d <= daysInMonth; d++) {
      const wIdx = getWeekdayIndex({ year: selectedYear, month: selectedMonth, day: d });
      const row = [
        d,
        `${selectedYear}/${String(selectedMonth).padStart(2, '0')}/${String(d).padStart(2, '0')}`,
        WEEKDAY_NAMES_FA[wIdx],
      ];

      rosterConfig.groups.forEach((grp) => {
        const ws = activeWorkshop || workshops[0];
        const { shiftKind } = getCellShift(ws, grp, d);
        let text = 'استراحت';
        if (shiftKind === 'DAY_12H') text = 'روزکار (۱۲س)';
        else if (shiftKind === 'NIGHT_12H') text = 'شب‌کار (۱۲س)';
        else if (shiftKind === 'SHIFT_24H') text = '۲۴ ساعته';
        else if (shiftKind === 'EVENING_8H') text = 'عصرکار';
        row.push(`"${text}"`);
      });

      csv += row.join(',') + '\n';
    }

    // Overrides section in CSV
    if (monthOverrides.length > 0) {
      csv += `\n"پیوست مجوزهای تغییر شیفت، اورهال و مرخصی‌ها"\n`;
      csv += `"روز","نام پرسنل","کارگاه","نوع تغییر","شرح و جزئیات"\n`;
      monthOverrides.forEach((ov) => {
        const ws = workshops.find((w) => w.id === ov.workshopId);
        const st = staffList.find((s) => s.id === ov.staffId);
        const staffName = ov.staffName || st?.name || '';
        const wsName = ws?.name || '';
        let typeName = ov.type;
        if (ov.type === 'repair') typeName = `تعمیرات (${ov.repairType || 'PM'})`;
        else if (ov.type === 'leave') typeName = `مرخصی (${ov.leaveType || 'annual'})`;
        else if (ov.type === 'swap') typeName = 'جابجایی نوبت';
        else if (ov.type === 'overtime') typeName = `اضافه‌کار (${ov.overtimeHours || 0}س)`;

        csv += `"${ov.jalaliDay}","${staffName}","${wsName}","${typeName}","${(ov.notes || '').replace(/"/g, '""')}"\n`;
      });
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `گزارش_رسمی_شیفت_${selectedYear}_${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Export PDF
  const handleExportPdf = async () => {
    if (licenseInfo.tier !== 'pro') {
      setVipReason('خروجی رسمی با کیفیت بالای PDF در ابعاد استاندارد A4 ویژه کاربران نسخه طلایی است. برای فعال‌سازی دائمی یا دوره‌ای از طریق کافه‌بازار اقدام فرمایید.');
      setIsVipModalOpen(true);
      return;
    }
    if (!printAreaRef.current) return;
    setIsExportingPdf(true);
    try {
      const res = await exportElementToPdf(printAreaRef.current, {
        filename: `گزارش_شیفت_${selectedYear}_${selectedMonth}.pdf`,
        orientation: 'landscape',
        format: 'a4',
        scale: 2,
        openInNewTab: false,
      });

      if (res.success && res.blob && res.url && res.filename) {
        setPdfSuccessDialog({
          filename: res.filename,
          blob: res.blob,
          url: res.url,
        });
      }
    } catch (e) {
      console.error('PDF export failed:', e);
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Print direct
  const handlePrint = () => {
    if (licenseInfo.tier !== 'pro') {
      setVipReason('چاپ مستقیم و دریافت خروجی استاندارد A4 لندسکیپ ویژه مشترکین نسخه طلایی است. جهت استفاده نامحدود، حساب خود را از طریق کافه‌بازار شارژ نمایید.');
      setIsVipModalOpen(true);
      return;
    }

    try {
      // In sandbox iframes, window.print() can fail silently.
      const isFramed = window.self !== window.top;
      if (isFramed && printAreaRef.current) {
        // Open a clean standalone printable popup window
        const printWin = window.open('', '_blank');
        if (printWin) {
          printWin.document.write(`
            <!DOCTYPE html>
            <html dir="rtl" lang="fa">
            <head>
              <meta charset="utf-8">
              <title>چاپ گزارش رسمی شیفت - ${MONTH_NAMES_FA[selectedMonth - 1]} ${toPersianDigits(selectedYear)}</title>
              <style>
                body { font-family: system-ui, Tahoma, sans-serif; margin: 15px; direction: rtl; background: #fff; color: #000; }
                table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10px; }
                th, td { border: 1px solid #1e293b; padding: 4px 6px; text-align: center; }
                th { background-color: #f1f5f9; font-weight: bold; }
                @media print {
                  @page { size: A4 landscape; margin: 8mm; }
                  body { margin: 0; }
                }
              </style>
            </head>
            <body>
              ${printAreaRef.current.innerHTML}
              <script>
                window.onload = function() {
                  window.focus();
                  window.print();
                };
              </script>
            </body>
            </html>
          `);
          printWin.document.close();
          return;
        }
      }
      window.print();
    } catch (printErr) {
      console.warn('Direct print blocked or failed, falling back to PDF generation:', printErr);
      handleExportPdf();
    }
  };

  // Copy text summary
  const handleCopyReport = () => {
    let text = `📄 ${companyName}\n`;
    text += `📋 گزارش رسمی نوبت‌کاری - ${MONTH_NAMES_FA[selectedMonth - 1]} ${toPersianDigits(selectedYear)}\n`;
    text += `🏢 واحد: ${activeWorkshop ? activeWorkshop.name : 'تمام کارگاه‌ها'}\n`;
    text += `------------------------------------\n`;
    rosterConfig.groups.forEach((grp) => {
      const stat = monthlyStats[grp.id] || { day: 0, night: 0, off: 0, hours: 0 };
      text += `• ${grp.name}: ${toPersianDigits(stat.day)} روزکار | ${toPersianDigits(stat.night)} شب‌کار | ${toPersianDigits(stat.off)} استراحت | مجموع: ${toPersianDigits(stat.hours)} ساعت\n`;
    });

    navigator.clipboard.writeText(text);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2500);
  };

  return (
    <div className="space-y-4 text-right">
      {/* Top Action Toolbar (Hidden during browser print) */}
      <div className="print:hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-900 dark:text-sky-400">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                گزارش رسمی نوبت‌کاری و کارکرد ماهانه (طرح استاندارد A4)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                تراز دقیق شیفت‌ها، ساعات موظف، اسامی پرسنل هر گروه و بخش امضاهای اداری
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto justify-end">
          {/* Workshop Selector */}
          <select
            value={selectedWorkshopId}
            onChange={(e) => setSelectedWorkshopId(e.target.value)}
            className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <option value="all">🏢 تمام کارگاه‌های مجتمع</option>
            {workshops.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name}
              </option>
            ))}
          </select>

          {/* Month & Year Selectors */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-700 flex-wrap">
            <button
              onClick={handleNextMonth}
              className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
              title="ماه بعد"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Month Dropdown */}
            <select
              value={selectedMonth}
              onChange={(e) => {
                const m = Number(e.target.value);
                setSelectedMonth(m);
                localStorage.setItem('shiftyar_official_report_month', String(m));
              }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              {MONTH_NAMES_FA.map((name, i) => (
                <option key={i + 1} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>

            {/* Year Dropdown */}
            <select
              value={selectedYear}
              onChange={(e) => {
                const y = Number(e.target.value);
                setSelectedYear(y);
                localStorage.setItem('shiftyar_official_report_year', String(y));
              }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1 text-xs font-bold font-mono text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              {SUPPORTED_JALALI_YEARS.map((y) => (
                <option key={y} value={y}>
                  سال {toPersianDigits(y)}
                </option>
              ))}
            </select>

            <button
              onClick={handlePrevMonth}
              className="p-1 hover:bg-white dark:hover:bg-slate-700 rounded-xl transition cursor-pointer"
              title="ماه قبل"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Print A4 */}
          <button
            onClick={handlePrint}
            className="px-3 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-black shadow-md transition flex items-center gap-1.5 cursor-pointer"
            title="چاپ مستقیم با پرینتر (اندازه استاندارد A4 لندسکیپ)"
          >
            <Printer className="w-4 h-4" />
            <span>چاپ A4</span>
          </button>

          {/* Download PDF */}
          <button
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow-md transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="دانلود فایل PDF گزارش"
          >
            {isExportingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
            <span>PDF</span>
          </button>

          {/* Download CSV */}
          <button
            onClick={handleExportCsv}
            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md transition flex items-center gap-1.5 cursor-pointer"
            title="دانلود فایل اکسل (CSV)"
          >
            <Download className="w-4 h-4" />
            <span>اکسل</span>
          </button>

          {/* Copy Report */}
          <button
            onClick={handleCopyReport}
            className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition cursor-pointer"
            title="کپی خلاصه گزارش"
          >
            {copiedToast ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          </button>

          {/* Close modal if applicable */}
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer"
              title="بستن پنجره گزارش"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* THE OFFICIAL PRINTABLE REPORT SHEET (A4 Landscape Form)                   */}
      {/* ========================================================================= */}
      <div
        ref={printAreaRef}
        className="bg-white text-slate-900 border border-slate-300 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 print:border-none print:shadow-none print:p-0 print:m-0 print:rounded-none"
        style={{ direction: 'rtl' }}
      >
        {/* REPORT HEADER */}
        <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-black text-xl shadow-xs print:bg-black">
              <Factory className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-950 tracking-tight">
                {companyName}
              </h1>
              <h2 className="text-sm font-bold text-slate-700 mt-0.5">
                گزارش رسمی برنامه نوبت‌کاری و کارکرد شیفت ({MONTH_NAMES_FA[selectedMonth - 1]} ماه {toPersianDigits(selectedYear)})
              </h2>
            </div>
          </div>

          <div className="text-xs space-y-1 text-slate-600 bg-slate-50 border border-slate-200 rounded-2xl p-3 print:bg-transparent print:border-slate-900">
            <div>
              <span className="font-bold text-slate-900">واحد / کارگاه: </span>
              <span className="font-black text-blue-900">
                {activeWorkshop ? activeWorkshop.name : 'کلیه ایستگاه‌ها و کارگاه‌های مجتمع'}
              </span>
            </div>
            {activeWorkshop?.managerName && (
              <div>
                <span className="font-bold text-slate-900">سرپرست واحد: </span>
                <span>{activeWorkshop.managerName}</span>
              </div>
            )}
            <div className="flex items-center gap-4 pt-0.5">
              <span>
                <strong className="text-slate-900">شماره سند: </strong>
                <span className="font-mono">{documentNumber}</span>
              </span>
              <span>
                <strong className="text-slate-900">تاریخ صدور: </strong>
                <span>{formatJalaliReadable(today)}</span>
              </span>
            </div>
          </div>
        </div>

        {/* SECTION 1: SHIFT DEPLOYMENT & PERSONNEL (Real Workshop Staff, No Drivers!) */}
        <div className="border border-slate-300 rounded-2xl p-4 bg-slate-50/70 print:bg-transparent space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-900" />
              <span>ترکیب و پرسنل تخصیص‌یافته به گروه‌های نوبت‌کاری</span>
            </h3>
            <span className="text-[11px] text-slate-500 font-bold">
              نظام نوبت‌کاری استاندارد ۴ گروهی
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 pt-1">
            {rosterConfig.groups.map((grp) => {
              const targetWorkshops = activeWorkshop ? [activeWorkshop] : workshops;
              const groupStaff = staffList.filter(
                (s) => targetWorkshops.some((w) => w.id === s.workshopId) && s.groupId === grp.id
              );

              return (
                <div
                  key={grp.id}
                  className="bg-white border border-slate-300 rounded-xl p-2.5 text-xs space-y-1.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                    <span className="font-black text-slate-900 flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: grp.color || '#2563eb' }}
                      />
                      <span>{grp.name}</span>
                    </span>
                    <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-bold">
                      {toPersianDigits(groupStaff.length)} نفر
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px] text-slate-700 min-h-[36px]">
                    {groupStaff.length > 0 ? (
                      groupStaff.map((st) => (
                        <div key={st.id} className="flex items-center justify-between truncate">
                          <span className="font-bold">{st.name}</span>
                          <span className="text-[10px] text-slate-500">{st.role}</span>
                        </div>
                      ))
                    ) : (
                      <span className="text-[10px] text-slate-400 italic">بدون پرسنل ثبت‌شده</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 2: 31-DAY SHIFT MATRIX */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-900" />
              <span>جدول تقویم و شیفت‌های نوبت‌کاری در طول ماه</span>
            </h3>
            <div className="flex items-center gap-3 text-[11px] font-bold text-slate-600 flex-wrap">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-200 border border-amber-500 inline-block" />
                <Sun className="w-3 h-3 text-amber-600" />
                <span>روزکار (۱۲س)</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-sky-200 border border-sky-500 inline-block" />
                <Moon className="w-3 h-3 text-sky-600" />
                <span>شب‌کار (۱۲س)</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-orange-200 border border-orange-500 inline-block" />
                <Sunset className="w-3 h-3 text-orange-600" />
                <span>عصرکار (۸س)</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-100 border border-slate-400 inline-block" />
                <Coffee className="w-3 h-3 text-slate-500" />
                <span>استراحت (آف)</span>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-300 rounded-2xl">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300 font-black text-slate-800 text-[11px]">
                  <th className="p-2 text-center w-12 border-l border-slate-300">روز</th>
                  <th className="p-2 text-center w-24 border-l border-slate-300">روز هفته</th>
                  {rosterConfig.groups.map((grp) => (
                    <th key={grp.id} className="p-2 text-center border-l border-slate-300 last:border-l-0">
                      <div className="flex items-center justify-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: grp.color || '#2563eb' }}
                        />
                        <span>{grp.name}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-[11px]">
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

                  return (
                    <tr
                      key={day}
                      className={isFriday ? 'bg-rose-50/60 print:bg-slate-100/60' : 'hover:bg-slate-50'}
                    >
                      <td className="p-1.5 text-center font-mono font-bold border-l border-slate-300">
                        {toPersianDigits(day)}
                      </td>
                      <td
                        className={`p-1.5 text-center font-bold border-l border-slate-300 ${
                          isFriday ? 'text-rose-700 font-black' : 'text-slate-600'
                        }`}
                      >
                        {weekday}
                      </td>

                      {rosterConfig.groups.map((grp) => {
                        const targetWs = activeWorkshop || workshops[0];
                        const { shiftKind } = getCellShift(targetWs, grp, day);

                        let badgeBg = 'bg-slate-100 text-slate-700 border-slate-300';
                        let label: React.ReactNode = (
                          <span className="inline-flex items-center gap-1">
                            <Coffee className="w-2.5 h-2.5 text-slate-500" />
                            <span>استراحت</span>
                          </span>
                        );
                        if (shiftKind === 'DAY_12H') {
                          badgeBg = 'bg-amber-100 text-amber-950 border-amber-400 font-black';
                          label = (
                            <span className="inline-flex items-center gap-1">
                              <Sun className="w-2.5 h-2.5 text-amber-600" />
                              <span>روزکار (۱۲س)</span>
                            </span>
                          );
                        } else if (shiftKind === 'NIGHT_12H') {
                          badgeBg = 'bg-sky-100 text-sky-950 border-sky-400 font-black';
                          label = (
                            <span className="inline-flex items-center gap-1">
                              <Moon className="w-2.5 h-2.5 text-sky-600" />
                              <span>شب‌کار (۱۲س)</span>
                            </span>
                          );
                        } else if (shiftKind === 'SHIFT_24H') {
                          badgeBg = 'bg-blue-100 text-blue-950 border-blue-400 font-black';
                          label = (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-2.5 h-2.5 text-blue-700" />
                              <span>۲۴ ساعته</span>
                            </span>
                          );
                        } else if (shiftKind === 'EVENING_8H') {
                          badgeBg = 'bg-orange-100 text-orange-950 border-orange-400 font-black';
                          label = (
                            <span className="inline-flex items-center gap-1">
                              <Sunset className="w-2.5 h-2.5 text-orange-600" />
                              <span>عصرکار (۸س)</span>
                            </span>
                          );
                        }

                        return (
                          <td
                            key={grp.id}
                            className="p-1.5 text-center border-l border-slate-300 last:border-l-0"
                          >
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] border ${badgeBg}`}
                            >
                              {label}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 3: MONTHLY STATISTICAL BALANCE */}
        <div className="border border-slate-300 rounded-2xl p-4 bg-slate-50/70 print:bg-transparent space-y-2.5">
          <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>تراز آماری کارکرد و ساعات موظف ماهانه گروه‌ها</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="bg-white border-b border-slate-300 font-bold text-slate-700 text-[11px]">
                  <th className="p-2 border-l border-slate-300">گروه نوبت‌کاری</th>
                  <th className="p-2 text-center border-l border-slate-300">تعداد نوبت روزکار ☀️</th>
                  <th className="p-2 text-center border-l border-slate-300">تعداد نوبت شب‌کار 🌙</th>
                  <th className="p-2 text-center border-l border-slate-300">ایام استراحت 🌴</th>
                  <th className="p-2 text-center border-l border-slate-300">جمع ساعات موظف ⏱️</th>
                  <th className="p-2 text-center">تعداد پرسنل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-[11px]">
                {rosterConfig.groups.map((grp) => {
                  const stat = monthlyStats[grp.id] || { day: 0, night: 0, off: 0, hours: 0, staffCount: 0 };
                  return (
                    <tr key={grp.id} className="bg-white">
                      <td className="p-2 font-black text-slate-900 border-l border-slate-300 flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: grp.color || '#2563eb' }}
                        />
                        <span>{grp.name}</span>
                      </td>
                      <td className="p-2 text-center font-bold text-amber-800 border-l border-slate-300 font-mono">
                        {toPersianDigits(stat.day)} نوبت
                      </td>
                      <td className="p-2 text-center font-bold text-sky-800 border-l border-slate-300 font-mono">
                        {toPersianDigits(stat.night)} نوبت
                      </td>
                      <td className="p-2 text-center font-bold text-slate-600 border-l border-slate-300 font-mono">
                        {toPersianDigits(stat.off)} روز
                      </td>
                      <td className="p-2 text-center font-black text-slate-950 border-l border-slate-300 font-mono">
                        {toPersianDigits(stat.hours)} ساعت
                      </td>
                      <td className="p-2 text-center font-bold text-slate-600 font-mono">
                        {toPersianDigits(stat.staffCount)} نفر
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 4: MONTHLY OVERRIDES & SPECIAL WORK ORDERS (Overhauls, Leaves, Swaps) */}
        {monthOverrides.length > 0 && (
          <div className="border border-slate-300 rounded-2xl p-4 bg-slate-50/70 print:bg-transparent space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-teal-700" />
                <span>پیوست مجوزهای تغییر شیفت، اورهال، تعمیرات و مرخصی‌ها</span>
              </h3>
              <span className="text-[11px] text-slate-500 font-bold">
                {toPersianDigits(monthOverrides.length)} مورد ثبت‌شده در ماه
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="bg-white border-b border-slate-300 font-bold text-slate-700 text-[11px]">
                    <th className="p-2 border-l border-slate-300">روز ماه</th>
                    <th className="p-2 border-l border-slate-300">نام پرسنل</th>
                    <th className="p-2 border-l border-slate-300">کارگاه / واحد</th>
                    <th className="p-2 text-center border-l border-slate-300">نوع تغییر</th>
                    <th className="p-2">شرح، جانشین و جزئیات دستور کار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-[11px]">
                  {monthOverrides.map((ov) => {
                    const ws = workshops.find((w) => w.id === ov.workshopId);
                    const st = staffList.find((s) => s.id === ov.staffId);
                    const staffName = ov.staffName || st?.name || 'پرسنل';
                    const wsName = ws?.name || 'کارگاه';

                    let typeBadge: React.ReactNode = null;
                    let typeColor = '';
                    let details = ov.notes || '-';

                    if (ov.type === 'repair') {
                      const repLabel =
                        ov.repairType === 'overhaul'
                          ? 'اورهال و شات‌دان اساسی'
                          : ov.repairType === 'emergency'
                          ? 'تعمیرات اضطراری'
                          : ov.repairType === 'on_call'
                          ? 'کشیک تعمیرات'
                          : 'سرویس پیشگیرانه PM';
                      typeBadge = (
                        <span className="inline-flex items-center gap-1">
                          <Wrench className="w-3 h-3 text-teal-700" />
                          <span>{repLabel}</span>
                        </span>
                      );
                      typeColor = 'bg-teal-50 text-teal-900 border-teal-300';
                      details = `مدت: ${toPersianDigits(ov.repairHours || 8)} ساعت${ov.notes ? ` - ${ov.notes}` : ''}`;
                    } else if (ov.type === 'leave') {
                      const lLabel =
                        ov.leaveType === 'sick'
                          ? 'استعلاجی'
                          : ov.leaveType === 'hourly'
                          ? `مرخصی ساعتی (${toPersianDigits(ov.hourlyLeaveHours || 0)}س)`
                          : 'مرخصی استحقاقی';
                      typeBadge = (
                        <span className="inline-flex items-center gap-1">
                          <Coffee className="w-3 h-3 text-pink-700" />
                          <span>{lLabel}</span>
                        </span>
                      );
                      typeColor = 'bg-pink-50 text-pink-900 border-pink-300';
                      if (ov.substituteStaffName) {
                        details = `جانشین: ${ov.substituteStaffName}${ov.notes ? ` - ${ov.notes}` : ''}`;
                      }
                    } else if (ov.type === 'swap') {
                      typeBadge = (
                        <span className="inline-flex items-center gap-1">
                          <ArrowRightLeft className="w-3 h-3 text-purple-700" />
                          <span>جابه‌جایی نوبت</span>
                        </span>
                      );
                      typeColor = 'bg-purple-50 text-purple-900 border-purple-300';
                      if (ov.swapWithStaffName) {
                        details = `همکار: ${ov.swapWithStaffName}${ov.notes ? ` - ${ov.notes}` : ''}`;
                      }
                    } else if (ov.type === 'overtime') {
                      typeBadge = (
                        <span className="inline-flex items-center gap-1">
                          <Zap className="w-3 h-3 text-amber-600" />
                          <span>اضافه‌کاری ({toPersianDigits(ov.overtimeHours || 0)}س)</span>
                        </span>
                      );
                      typeColor = 'bg-amber-50 text-amber-900 border-amber-300';
                      details = `میزان: ${toPersianDigits(ov.overtimeHours || 0)} ساعت${ov.notes ? ` - ${ov.notes}` : ''}`;
                    } else if ((ov as any).type === 'mission') {
                      typeBadge = (
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="w-3 h-3 text-rose-700" />
                          <span>مأموریت اداری</span>
                        </span>
                      );
                      typeColor = 'bg-rose-50 text-rose-900 border-rose-300';
                    }

                    return (
                      <tr key={ov.id} className="bg-white">
                        <td className="p-2 font-black text-slate-900 border-l border-slate-300">
                          {toPersianDigits(ov.jalaliDay)} {MONTH_NAMES_FA[selectedMonth - 1]}
                        </td>
                        <td className="p-2 font-bold text-slate-900 border-l border-slate-300">
                          {staffName}
                        </td>
                        <td className="p-2 text-slate-600 border-l border-slate-300">
                          {wsName}
                        </td>
                        <td className="p-2 text-center border-l border-slate-300">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${typeColor}`}>
                            {typeBadge}
                          </span>
                        </td>
                        <td className="p-2 text-slate-700">
                          {details}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SECTION 5: OFFICIAL SIGN-OFF & APPROVAL BLOCKS */}
        <div className="border-t-2 border-slate-900 pt-4 grid grid-cols-3 gap-4 text-xs">
          <div className="border border-slate-300 rounded-xl p-3 bg-white space-y-3">
            <div className="font-black text-slate-900 border-b border-slate-200 pb-1 text-center">
              تنظیم‌کننده / سرپرست شیفت
            </div>
            <div className="text-[11px] text-slate-600 space-y-1">
              <div>نام و نام خانوادگی: ..............</div>
              <div>تاریخ: ..............................</div>
              <div className="h-10 border-b border-dashed border-slate-300 mt-2">امضاء:</div>
            </div>
          </div>

          <div className="border border-slate-300 rounded-xl p-3 bg-white space-y-3">
            <div className="font-black text-slate-900 border-b border-slate-200 pb-1 text-center">
              تأیید سرپرست کارگاه / واحد
            </div>
            <div className="text-[11px] text-slate-600 space-y-1">
              <div>نام و نام خانوادگی: {activeWorkshop?.managerName || '..............'}</div>
              <div>تاریخ: ..............................</div>
              <div className="h-10 border-b border-dashed border-slate-300 mt-2">امضاء:</div>
            </div>
          </div>

          <div className="border border-slate-300 rounded-xl p-3 bg-white space-y-3">
            <div className="font-black text-slate-900 border-b border-slate-200 pb-1 text-center">
              تصویب مدیر امور اداری و منابع انسانی
            </div>
            <div className="text-[11px] text-slate-600 space-y-1">
              <div>نام و نام خانوادگی: ..............</div>
              <div>تاریخ: ..............................</div>
              <div className="h-10 border-b border-dashed border-slate-300 mt-2">امضاء و مهر:</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bazaar VIP Upgrade Modal */}
      <VipUpgradeModal
        isOpen={isVipModalOpen}
        onClose={() => setIsVipModalOpen(false)}
        reasonMessage={vipReason}
        onLicenseChanged={() => setLicenseInfo(getLicenseInfo())}
      />

      {/* PDF Success Action Sheet / Dialog */}
      {pdfSuccessDialog && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 animate-in fade-in zoom-in-95 text-right" style={{ direction: 'rtl' }}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Check className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h3 className="font-black text-slate-900 dark:text-white text-base">
                  فایل PDF رسمی آماده شد!
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  فایل با فرمت استاندارد A4 افقی تولید و ارسال گردید.
                </p>
              </div>
            </div>

            {/* Path and File details */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span className="font-bold">نام فایل:</span>
                <span className="font-mono text-[11px] text-blue-600 dark:text-sky-400 select-all" dir="ltr">
                  {pdfSuccessDialog.filename}
                </span>
              </div>
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2 text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                <span className="font-black text-slate-800 dark:text-slate-200 block mb-1">
                  📂 مسیر ذخیره‌سازی در گوشی و کامپیوتر:
                </span>
                <span>
                  مدیریت فایل (File Manager) ⟵ حافظه داخلی (Internal Storage) ⟵ پوشه دانلودها (Download)
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    shareOrDownloadFile({
                      title: 'گزارش رسمی نوبت‌کاری شیفت‌یار',
                      text: `فایل گزارش رسمی شیفت (${MONTH_NAMES_FA[selectedMonth - 1]} ${toPersianDigits(selectedYear)})`,
                      filename: pdfSuccessDialog.filename,
                      imageBlob: pdfSuccessDialog.blob,
                    });
                  }}
                  className="px-3 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs"
                >
                  <Share2 className="w-4 h-4" />
                  <span>ارسال به ایتا / بله</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    downloadBlobFile(pdfSuccessDialog.blob, pdfSuccessDialog.filename, 'application/pdf');
                  }}
                  className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>دانلود مجدد</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  window.open(pdfSuccessDialog.url, '_blank');
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs"
              >
                <Printer className="w-4 h-4" />
                <span>مشاهده فایل و چاپ مستقیم در مرورگر</span>
              </button>

              <button
                type="button"
                onClick={() => setPdfSuccessDialog(null)}
                className="w-full py-2 text-center text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold cursor-pointer"
              >
                بستن پنجره
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
