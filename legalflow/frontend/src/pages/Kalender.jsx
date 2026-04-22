import { useState, useEffect, useMemo } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addMonths,
  subMonths,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  parseISO,
} from 'date-fns';
import { de, enGB } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  MapPin,
  Plus,
  X,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import clsx from 'clsx';

import Badge from '../components/Badge';
import FristPill from '../components/FristPill';
import { useApi } from '../hooks/useApi';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getDaysUntil(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
}

function fristPillColor(dateStr) {
  const days = getDaysUntil(dateStr);
  if (days < 7) return 'bg-red-100 text-red-700 border-red-200';
  if (days < 14) return 'bg-amber-100 text-amber-700 border-amber-200';
  return 'bg-gray-100 text-gray-600 border-gray-200';
}

// ---------------------------------------------------------------------------
// Day Detail Panel (right side)
// ---------------------------------------------------------------------------

function DayDetailPanel({ day, termine, fristen, onClose }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith('en') ? enGB : de;
  if (!day) return null;

  const dayTermine = termine.filter((t) =>
    isSameDay(parseISO(t.datum), day),
  );
  const dayFristen = fristen.filter((f) =>
    isSameDay(parseISO(f.faellig_am), day),
  );

  return (
    <div className="w-[300px] flex-shrink-0 border-l border-gray-200 bg-white overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <h3 className="font-semibold text-sm text-gray-900">
          {format(day, 'EEEE, d. MMMM yyyy', { locale })}
        </h3>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {dayTermine.length === 0 && dayFristen.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-8">
            {t('kalender.noEntries')}
          </p>
        )}

        {/* Termine */}
        {dayTermine.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
              {t('kalender.termine')}
            </h4>
            <div className="space-y-2">
              {dayTermine.map((t) => (
                <div
                  key={`termin-${t.id}`}
                  className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-1.5"
                >
                  <p className="text-sm font-medium text-gray-900">
                    {t.titel}
                  </p>
                  {t.typ && (
                    <Badge variant={t.typ}>{t.typ}</Badge>
                  )}
                  {t.uhrzeit && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <Clock className="w-3 h-3" />
                      <span>{t.uhrzeit}</span>
                    </div>
                  )}
                  {t.ort && (
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <MapPin className="w-3 h-3" />
                      <span>{t.ort}</span>
                    </div>
                  )}
                  {t.verfahren_az_intern && (
                    <p className="text-xs text-gray-500 font-mono">
                      Az. {t.verfahren_az_intern}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fristen */}
        {dayFristen.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
              {t('kalender.fristen')}
            </h4>
            <div className="space-y-2">
              {dayFristen.map((f) => (
                <div
                  key={`frist-${f.id}`}
                  className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-1.5"
                >
                  <p className="text-sm font-medium text-gray-900">
                    {f.titel}
                  </p>
                  {f.typ && (
                    <Badge variant={f.typ}>{f.typ}</Badge>
                  )}
                  <FristPill datum={f.faellig_am} erledigt={f.erledigt} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* New Termin button */}
        <button className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-[#185FA5] text-white text-sm font-medium rounded-lg hover:bg-[#14518d] transition-colors">
          <Plus className="w-4 h-4" />
          {t('kalender.newTermin')}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function Kalender() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language?.startsWith('en') ? enGB : de;
  const WEEKDAYS = t('kalender.weekdays', { returnObjects: true }) || ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);

  // Build dates for the calendar grid
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  // Format params for API calls
  const monatParam = format(currentMonth, 'yyyy-MM');
  const faelligBisParam = format(monthEnd, 'yyyy-MM-dd');

  // Fetch termine and fristen
  const {
    data: termineRaw,
    loading: termineLoading,
  } = useApi(`/api/termine?monat=${monatParam}`, [monatParam]);

  const {
    data: fristenRaw,
    loading: fristenLoading,
  } = useApi(`/api/fristen?faellig_bis=${faelligBisParam}`, [faelligBisParam]);

  const termine = Array.isArray(termineRaw) ? termineRaw : [];
  const fristen = Array.isArray(fristenRaw)
    ? fristenRaw.filter((f) => !f.erledigt)
    : [];

  // Build a lookup map: dateKey -> { termine: [], fristen: [] }
  const eventsByDay = useMemo(() => {
    const map = {};

    termine.forEach((t) => {
      if (!t.datum) return;
      const key = t.datum.slice(0, 10);
      if (!map[key]) map[key] = { termine: [], fristen: [] };
      map[key].termine.push(t);
    });

    fristen.forEach((f) => {
      if (!f.faellig_am) return;
      const key = f.faellig_am.slice(0, 10);
      if (!map[key]) map[key] = { termine: [], fristen: [] };
      map[key].fristen.push(f);
    });

    return map;
  }, [termine, fristen]);

  const loading = termineLoading || fristenLoading;

  return (
    <div className="flex flex-col h-full">
      {/* ----------------------------------------------------------------- */}
      {/* Header: Month Navigation                                         */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
        <button
          onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          {t('kalender.previous')}
        </button>

        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#185FA5]" />
          <h1 className="text-lg font-bold text-gray-900">
            {format(currentMonth, 'MMMM yyyy', { locale })}
          </h1>
        </div>

        <button
          onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
        >
          {t('kalender.next')}
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* Body: Calendar Grid + Detail Panel                               */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex flex-1 overflow-hidden">
        {/* Calendar Grid */}
        <div className="flex-1 overflow-y-auto bg-white">
          {loading && (
            <div className="flex items-center justify-center py-4 text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
              <span className="text-sm">{t('kalender.loading')}</span>
            </div>
          )}

          {/* Weekday Header Row */}
          <div className="grid grid-cols-7 border-b border-gray-200">
            {WEEKDAYS.map((wd, i) => (
              <div
                key={wd}
                className={clsx(
                  'px-2 py-2 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide',
                  (i === 5 || i === 6) && 'bg-gray-50',
                )}
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7">
            {days.map((day, idx) => {
              const dateKey = format(day, 'yyyy-MM-dd');
              const events = eventsByDay[dateKey] || { termine: [], fristen: [] };
              const totalEvents = events.termine.length + events.fristen.length;
              const dayOfWeek = day.getDay();
              const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
              const inCurrentMonth = isSameMonth(day, monthStart);
              const todayHighlight = isToday(day);
              const isSelected = selectedDay && isSameDay(day, selectedDay);

              // Show max 3 event pills
              const maxVisible = 3;
              const visibleTermine = events.termine.slice(0, maxVisible);
              let remaining = maxVisible - visibleTermine.length;
              const visibleFristen = events.fristen.slice(0, Math.max(0, remaining));
              const hiddenCount =
                totalEvents - visibleTermine.length - visibleFristen.length;

              return (
                <div
                  key={dateKey}
                  onClick={() => setSelectedDay(day)}
                  className={clsx(
                    'min-h-[100px] border-b border-r border-gray-100 p-1.5 cursor-pointer transition-colors',
                    isWeekend && 'bg-gray-50/70',
                    !inCurrentMonth && 'bg-gray-50/40',
                    isSelected && 'ring-2 ring-inset ring-[#185FA5]/40',
                    'hover:bg-blue-50/30',
                  )}
                >
                  {/* Date Number */}
                  <div className="flex justify-end mb-1">
                    <span
                      className={clsx(
                        'inline-flex items-center justify-center w-7 h-7 text-sm font-medium rounded-full',
                        !inCurrentMonth && 'text-gray-300',
                        inCurrentMonth && !todayHighlight && 'text-gray-700',
                        todayHighlight &&
                          'bg-[#185FA5] text-white font-bold',
                      )}
                    >
                      {format(day, 'd')}
                    </span>
                  </div>

                  {/* Event Pills */}
                  <div className="space-y-0.5">
                    {visibleTermine.map((t) => (
                      <div
                        key={`t-${t.id}`}
                        className="text-[11px] leading-tight px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 border border-blue-200 truncate"
                        title={t.titel}
                      >
                        {t.titel}
                      </div>
                    ))}
                    {visibleFristen.map((f) => (
                      <div
                        key={`f-${f.id}`}
                        className={clsx(
                          'text-[11px] leading-tight px-1.5 py-0.5 rounded border truncate',
                          fristPillColor(f.faellig_am),
                        )}
                        title={f.titel}
                      >
                        {f.titel}
                      </div>
                    ))}
                    {hiddenCount > 0 && (
                      <div className="text-[10px] text-gray-400 px-1.5 font-medium">
                        +{hiddenCount} {t('common.weitere')}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Day Detail Panel */}
        {selectedDay && (
          <DayDetailPanel
            day={selectedDay}
            termine={termine}
            fristen={fristen}
            onClose={() => setSelectedDay(null)}
          />
        )}
      </div>
    </div>
  );
}
