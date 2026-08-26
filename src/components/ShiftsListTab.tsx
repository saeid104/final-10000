import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  ArrowUpDown,
  Sun,
  Sunset,
  Moon,
  Sliders,
  FilterX,
  FileQuestion,
} from 'lucide-react';
import { Shift, ShiftType, ShiftStatus } from '../types';
import { toPersianDigits } from '../utils/jalali';
import { ShiftCard } from './ShiftCard';

interface ShiftsListTabProps {
  shifts: Shift[];
  onAddNew: () => void;
  onEdit: (shift: Shift) => void;
  onDelete: (id: string) => void;
}

export const ShiftsListTab: React.FC<ShiftsListTabProps> = ({
  shifts,
  onAddNew,
  onEdit,
  onDelete,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<ShiftType | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<ShiftStatus | 'all'>('all');
  const [sortAscending, setSortAscending] = useState(true);

  // Filter and Sort Logic
  const filteredShifts = useMemo(() => {
    return shifts
      .filter((s) => {
        const query = searchQuery.trim().toLowerCase();
        const matchesQuery =
          !query ||
          s.title.toLowerCase().includes(query) ||
          s.workplace.toLowerCase().includes(query) ||
          s.notes.toLowerCase().includes(query) ||
          s.jalaliYear.toString().includes(query) ||
          s.jalaliMonth.toString().includes(query) ||
          s.jalaliDay.toString().includes(query);

        const matchesType = selectedType === 'all' || s.type === selectedType;
        const matchesStatus =
          selectedStatus === 'all' || s.status === selectedStatus;

        return matchesQuery && matchesType && matchesStatus;
      })
      .sort((a, b) => {
        const d1 = new Date(a.date).getTime();
        const d2 = new Date(b.date).getTime();
        if (d1 !== d2) {
          return sortAscending ? d1 - d2 : d2 - d1;
        }
        return sortAscending
          ? a.startTime.localeCompare(b.startTime)
          : b.startTime.localeCompare(a.startTime);
      });
  }, [shifts, searchQuery, selectedType, selectedStatus, sortAscending]);

  const typeButtons: { type: ShiftType | 'all'; label: string; icon?: React.ReactNode }[] = [
    { type: 'all', label: 'همه' },
    { type: 'morning', label: 'صبح', icon: <Sun className="w-3 h-3 text-amber-500" /> },
    { type: 'evening', label: 'عصر', icon: <Sunset className="w-3 h-3 text-orange-500" /> },
    { type: 'night', label: 'شب', icon: <Moon className="w-3 h-3 text-indigo-500" /> },
    { type: 'custom', label: 'سفارشی', icon: <Sliders className="w-3 h-3 text-teal-500" /> },
  ];

  const statusButtons: { status: ShiftStatus | 'all'; label: string }[] = [
    { status: 'all', label: 'همه وضعیت‌ها' },
    { status: 'planned', label: 'برنامه‌ریزی‌شده' },
    { status: 'completed', label: 'انجام‌شده' },
    { status: 'cancelled', label: 'لغوشده' },
  ];

  return (
    <div className="space-y-4 pb-20">
      {/* Header and Controls */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            فهرست شیفت‌ها
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            مدیریت، جستجو و ویرایش تمام شیفت‌های ثبت‌شده
          </p>
        </div>

        <button
          onClick={onAddNew}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>شیفت جدید</span>
        </button>
      </div>

      {/* Search and Filters Box */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-sm space-y-3">
        {/* Search Input */}
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو بر اساس عنوان، محل کار، یادداشت..."
            className="w-full pl-3 pr-9 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute left-3 top-2.5 text-xs text-slate-400 hover:text-slate-600"
            >
              پاک کردن
            </button>
          )}
        </div>

        {/* Type Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-[11px] text-slate-400 shrink-0 ml-1">نوع شیفت:</span>
          {typeButtons.map((item) => (
            <button
              key={item.type}
              onClick={() => setSelectedType(item.type)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-all shrink-0 ${
                selectedType === item.type
                  ? 'bg-blue-900 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Status Filter Chips and Sort Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            <span className="text-[11px] text-slate-400 shrink-0 ml-1">وضعیت:</span>
            {statusButtons.map((item) => (
              <button
                key={item.status}
                onClick={() => setSelectedStatus(item.status)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all shrink-0 ${
                  selectedStatus === item.status
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setSortAscending(!sortAscending)}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg text-[11px] font-medium text-slate-700 dark:text-slate-300 transition-colors"
          >
            <ArrowUpDown className="w-3 h-3 text-slate-500" />
            <span>{sortAscending ? 'قدیمی به جدید' : 'جدید به قدیمی'}</span>
          </button>
        </div>
      </div>

      {/* Result stats */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>تعداد موارد یافت‌شده: {toPersianDigits(filteredShifts.length)} شیفت</span>
        {(searchQuery || selectedType !== 'all' || selectedStatus !== 'all') && (
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedType('all');
              setSelectedStatus('all');
            }}
            className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:underline font-semibold"
          >
            <FilterX className="w-3 h-3" />
            <span>حذف همه فیلترها</span>
          </button>
        )}
      </div>

      {/* Shifts List / Empty State */}
      {filteredShifts.length > 0 ? (
        <div className="space-y-3">
          {filteredShifts.map((shift) => (
            <ShiftCard
              key={shift.id}
              shift={shift}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
            <FileQuestion className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">
            هیچ شیفتی یافت نشد
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mb-5">
            با معیارهای جستجوی فعلی نتیجه‌ای پیدا نشد. می‌توانید فیلترها را تغییر داده یا شیفت جدیدی اضافه نمایید.
          </p>
          <button
            onClick={onAddNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-900 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن شیفت کاری</span>
          </button>
        </div>
      )}
    </div>
  );
};
