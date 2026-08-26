import React, { useState } from 'react';
import {
  Sun,
  Sunset,
  Moon,
  Sliders,
  Clock,
  Calendar as CalendarIcon,
  MapPin,
  Edit2,
  Trash2,
  CheckCircle2,
  Clock3,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { Shift, ShiftType, ShiftStatus } from '../types';
import { toPersianDigits, formatJalali } from '../utils/jalali';

interface ShiftCardProps {
  shift: Shift;
  onEdit: (shift: Shift) => void;
  onDelete: (id: string) => void;
}

export const ShiftCard: React.FC<ShiftCardProps> = ({ shift, onEdit, onDelete }) => {
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const getTypeBadge = (type: ShiftType) => {
    switch (type) {
      case 'morning':
        return {
          label: 'صبح',
          color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800',
          icon: <Sun className="w-3.5 h-3.5 ml-1 text-amber-500" />,
        };
      case 'evening':
        return {
          label: 'عصر',
          color: 'bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300 border-orange-200 dark:border-orange-800',
          icon: <Sunset className="w-3.5 h-3.5 ml-1 text-orange-500" />,
        };
      case 'night':
        return {
          label: 'شب',
          color: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
          icon: <Moon className="w-3.5 h-3.5 ml-1 text-indigo-500" />,
        };
      case '24h':
        return {
          label: '۲۴ ساعته',
          color: 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border-purple-200 dark:border-purple-800',
          icon: <Clock className="w-3.5 h-3.5 ml-1 text-purple-500" />,
        };
      case 'off':
        return {
          label: 'استراحت',
          color: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800',
          icon: <Sliders className="w-3.5 h-3.5 ml-1 text-cyan-500" />,
        };
      case 'custom':
      default:
        return {
          label: 'سفارشی',
          color: 'bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300 border-teal-200 dark:border-teal-800',
          icon: <Sliders className="w-3.5 h-3.5 ml-1 text-teal-500" />,
        };
    }
  };

  const getStatusBadge = (status: ShiftStatus) => {
    switch (status) {
      case 'planned':
        return {
          label: 'برنامه‌ریزی‌شده',
          color: 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200 dark:border-sky-800',
          icon: <Clock3 className="w-3.5 h-3.5 ml-1 text-sky-500" />,
        };
      case 'completed':
        return {
          label: 'انجام‌شده',
          color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
          icon: <CheckCircle2 className="w-3.5 h-3.5 ml-1 text-emerald-500" />,
        };
      case 'cancelled':
        return {
          label: 'لغوشده',
          color: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800',
          icon: <XCircle className="w-3.5 h-3.5 ml-1 text-rose-500" />,
        };
    }
  };

  const typeInfo = getTypeBadge(shift.type);
  const statusInfo = getStatusBadge(shift.status);

  // Duration calculation
  const getDurationHours = () => {
    try {
      const [sh, sm] = shift.startTime.split(':').map(Number);
      const [eh, em] = shift.endTime.split(':').map(Number);
      let startM = sh * 60 + sm;
      let endM = eh * 60 + em;
      if (endM <= startM) endM += 24 * 60;
      const diff = (endM - startM) / 60;
      return diff.toFixed(1).replace('.0', '');
    } catch {
      return '8';
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all">
      {/* Top row: Badges and Action buttons */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${typeInfo.color}`}
          >
            {typeInfo.icon}
            {typeInfo.label}
          </span>
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium border ${statusInfo.color}`}
          >
            {statusInfo.icon}
            {statusInfo.label}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            id={`edit-shift-${shift.id}`}
            onClick={() => onEdit(shift)}
            className="p-1.5 text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="ویرایش شیفت"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            id={`delete-shift-${shift.id}`}
            onClick={() => setShowConfirmDelete(true)}
            className="p-1.5 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            title="حذف شیفت"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Shift Title */}
      <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
        {shift.title}
      </h3>

      {/* Workplace */}
      {shift.workplace && (
        <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 mb-3">
          <MapPin className="w-3.5 h-3.5 ml-1 text-slate-400 shrink-0" />
          <span className="truncate">{shift.workplace}</span>
        </div>
      )}

      {/* Divider */}
      <hr className="border-slate-100 dark:border-slate-800 my-2.5" />

      {/* Date and Time Row */}
      <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-medium">
        <div className="flex items-center gap-1.5">
          <CalendarIcon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <span>
            {formatJalali({
              year: shift.jalaliYear,
              month: shift.jalaliMonth,
              day: shift.jalaliDay,
            })}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <span>
            {toPersianDigits(shift.startTime)} تا {toPersianDigits(shift.endTime)}
          </span>
          <span className="text-slate-400 text-[11px]">
            ({toPersianDigits(getDurationHours())} ساعت)
          </span>
        </div>
      </div>

      {/* Notes */}
      {shift.notes && (
        <div className="mt-3 p-2.5 bg-slate-50 dark:bg-slate-950/50 rounded-xl text-xs text-slate-600 dark:text-slate-400 leading-relaxed border border-slate-100 dark:border-slate-800/80">
          {shift.notes}
        </div>
      )}

      {/* Delete Confirmation Popup */}
      {showConfirmDelete && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 max-w-sm w-full shadow-2xl text-right animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">
              حذف شیفت کاری
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
              آیا از حذف شیفت «{shift.title}» اطمینان دارید؟ این عملیات قابل بازگشت نیست.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowConfirmDelete(false)}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete(shift.id);
                  setShowConfirmDelete(false);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors"
              >
                بله، حذف شود
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
