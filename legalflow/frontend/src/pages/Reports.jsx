import { useState } from 'react';
import {
  Briefcase,
  Scale,
  AlertTriangle,
  CheckSquare,
  Calculator,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

import KPICard from '../components/KPICard';
import AnwaltAvatar from '../components/AnwaltAvatar';
import FristPill from '../components/FristPill';
import { useApi } from '../hooks/useApi';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function useFormatCurrency() {
  const { i18n } = useTranslation();
  const locale = i18n.language?.startsWith('en') ? 'en-GB' : 'de-DE';
  return (value) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(value || 0);
}

const STATUS_COLORS = {
  laufend: '#185FA5',
  erledigt: '#3B6D11',
  ruhend: '#5F5E5A',
  ausgesetzt: '#854F0B',
};

const STATUS_KEYS = {
  laufend: 'status.laufend',
  erledigt: 'status.erledigt',
  ruhend: 'status.ruhend',
  ausgesetzt: 'status.ausgesetzt',
};

const ERGEBNIS_COLORS = {
  gewonnen: '#3B6D11',
  verloren: '#A32D2D',
  vergleich: '#854F0B',
  ruecknahme: '#5F5E5A',
};

const ERGEBNIS_KEYS = {
  gewonnen: 'ergebnis.gewonnen',
  verloren: 'ergebnis.verloren',
  vergleich: 'ergebnis.vergleich',
  ruecknahme: 'ergebnis.ruecknahme',
};

const TIME_FILTERS = [
  { key: '7d', labelKey: 'reports.timeFilter.7d' },
  { key: 'monat', labelKey: 'reports.timeFilter.monat' },
  { key: 'quartal', labelKey: 'reports.timeFilter.quartal' },
  { key: 'jahr', labelKey: 'reports.timeFilter.jahr' },
  { key: 'gesamt', labelKey: 'reports.timeFilter.gesamt' },
];

// ---------------------------------------------------------------------------
// Section Card Wrapper
// ---------------------------------------------------------------------------

function SectionCard({ title, children, className }) {
  return (
    <div className={clsx('bg-white rounded-xl border border-gray-200 p-5', className)}>
      {title && (
        <h3 className="text-sm font-semibold text-gray-900 mb-4">{title}</h3>
      )}
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Custom Tooltip for Recharts
// ---------------------------------------------------------------------------

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 px-3 py-2 text-xs">
      {label && <p className="font-medium text-gray-900 mb-1">{label}</p>}
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color || entry.fill }}>
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function Reports() {
  const { t } = useTranslation();
  const formatCurrency = useFormatCurrency();
  const [timeFilter, setTimeFilter] = useState('gesamt');

  // Data fetching
  const { data: dashboard, loading: dashLoading } = useApi('/api/reports/dashboard');
  const { data: auslastung, loading: auslLoading } = useApi('/api/reports/auslastung');
  const { data: fristen, loading: fristenLoading } = useApi('/api/reports/fristen');

  // Parse dashboard data
  const verfahrenNachStatus = Array.isArray(dashboard?.verfahren_nach_status)
    ? dashboard.verfahren_nach_status
    : [];
  const verfahrenNachAnwalt = Array.isArray(dashboard?.verfahren_nach_anwalt)
    ? dashboard.verfahren_nach_anwalt
    : [];
  const ergebnisVerteilung = Array.isArray(dashboard?.ergebnis_verteilung)
    ? dashboard.ergebnis_verteilung.filter((e) => e.count > 0)
    : [];

  const auslastungList = Array.isArray(auslastung) ? auslastung : [];
  const fristenList = Array.isArray(fristen) ? fristen : [];

  // Max values for progress bars
  const maxVerfahren = Math.max(
    1,
    ...auslastungList.map((a) => a.laufende_verfahren || 0),
  );

  return (
    <div className="space-y-6">
      {/* Header & Time Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-gray-900">{t('reports.title')}</h1>

        <div className="flex bg-gray-100 rounded-lg p-0.5">
          {TIME_FILTERS.map((tf) => (
            <button
              key={tf.key}
              onClick={() => setTimeFilter(tf.key)}
              className={clsx(
                'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                timeFilter === tf.key
                  ? 'bg-white shadow-sm text-[#185FA5]'
                  : 'text-gray-500 hover:text-gray-700',
              )}
            >
              {t(tf.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KPICard
          label={t('reports.kpi.gesamtverfahren')}
          value={dashLoading ? '...' : dashboard?.gesamtverfahren ?? 0}
          icon={Briefcase}
          color="#185FA5"
          lightColor="#E6F1FB"
        />
        <KPICard
          label={t('reports.kpi.laufende')}
          value={dashLoading ? '...' : dashboard?.laufende_verfahren ?? 0}
          icon={Scale}
          color="#185FA5"
          lightColor="#E6F1FB"
        />
        <KPICard
          label={t('reports.kpi.kritischeFristen')}
          value={dashLoading ? '...' : dashboard?.kritische_fristen ?? 0}
          icon={AlertTriangle}
          color="#A32D2D"
          lightColor="#FCEBEB"
        />
        <KPICard
          label={t('reports.kpi.offeneAufgaben')}
          value={dashLoading ? '...' : dashboard?.offene_aufgaben ?? 0}
          icon={CheckSquare}
          color="#854F0B"
          lightColor="#FAEEDA"
        />
        <KPICard
          label={t('reports.kpi.gebuehrenvolumen')}
          value={
            dashLoading
              ? '...'
              : formatCurrency(dashboard?.gebuehrenvolumen)
          }
          icon={Calculator}
          color="#3B6D11"
          lightColor="#EAF3DE"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Verfahren nach Status (Donut) */}
        <SectionCard title={t('reports.sections.verfahrenStatus')}>
          {dashLoading ? (
            <div className="flex items-center justify-center h-[300px]">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : verfahrenNachStatus.length === 0 ? (
            <div className="flex items-center justify-center h-[300px] text-gray-400 text-sm">
              {t('common.noData')}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={verfahrenNachStatus}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                >
                  {verfahrenNachStatus.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_COLORS[entry.status] || '#9CA3AF'}
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  formatter={(value) => (
                    <span className="text-xs text-gray-600">
                      {STATUS_KEYS[value] ? t(STATUS_KEYS[value]) : value}
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </SectionCard>

        {/* Verfahren nach Anwalt (Bar) */}
        <SectionCard title={t('reports.sections.verfahrenAnwalt')}>
          {dashLoading ? (
            <div className="flex items-center justify-center h-[300px]">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : verfahrenNachAnwalt.length === 0 ? (
            <div className="flex items-center justify-center h-[300px] text-gray-400 text-sm">
              {t('common.noData')}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={verfahrenNachAnwalt}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {verfahrenNachAnwalt.map((entry) => (
                    <Cell
                      key={entry.id || entry.name}
                      fill={entry.farbe || '#185FA5'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </SectionCard>
      </div>

      {/* Ergebnis-Verteilung (Donut) - only show if data exists */}
      {ergebnisVerteilung.length > 0 && (
        <SectionCard title={t('reports.sections.ergebnisVerteilung')}>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={ergebnisVerteilung}
                dataKey="count"
                nameKey="ergebnis"
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
              >
                {ergebnisVerteilung.map((entry) => (
                  <Cell
                    key={entry.ergebnis}
                    fill={ERGEBNIS_COLORS[entry.ergebnis] || '#9CA3AF'}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend
                formatter={(value) => (
                  <span className="text-xs text-gray-600">
                    {ERGEBNIS_KEYS[value] ? t(ERGEBNIS_KEYS[value]) : value}
                  </span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </SectionCard>
      )}

      {/* Anwaltsauslastung Table */}
      <SectionCard title={t('reports.sections.anwaltsauslastung')}>
        {auslLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          </div>
        ) : auslastungList.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">
            {t('common.noData')}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('reports.table.anwalt')}</th>
                  <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide min-w-[200px]">{t('reports.table.laufendeVerfahren')}</th>
                  <th className="text-center px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('reports.table.offeneAufgaben')}</th>
                  <th className="text-center px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('reports.table.offeneFristen')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {auslastungList.map((a) => {
                  const progressWidth =
                    maxVerfahren > 0
                      ? ((a.laufende_verfahren || 0) / maxVerfahren) * 100
                      : 0;
                  return (
                    <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <AnwaltAvatar
                            kuerzel={a.kuerzel}
                            name={a.name}
                            farbe={a.farbe}
                            size="sm"
                          />
                          <span className="text-gray-900 font-medium">
                            {a.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${progressWidth}%`,
                                backgroundColor: a.farbe || '#185FA5',
                              }}
                            />
                          </div>
                          <span className="text-xs text-gray-600 font-medium w-6 text-right">
                            {a.laufende_verfahren || 0}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={clsx(
                            'text-sm font-medium',
                            (a.offene_aufgaben || 0) > 0
                              ? 'text-gray-900'
                              : 'text-gray-400',
                          )}
                        >
                          {a.offene_aufgaben || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={clsx(
                            'text-sm font-medium',
                            (a.offene_fristen || 0) > 0
                              ? 'text-gray-900'
                              : 'text-gray-400',
                          )}
                        >
                          {a.offene_fristen || 0}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Anstehende Fristen Table */}
      <SectionCard title={t('reports.sections.anstehendeFristen')}>
        {fristenLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          </div>
        ) : fristenList.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">
            {t('fristen.keineAnstehend')}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('reports.table.frist')}</th>
                  <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('reports.table.verfahren')}</th>
                  <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('reports.table.anwalt')}</th>
                  <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('reports.table.titel')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {fristenList.map((f) => (
                  <tr key={f.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <FristPill datum={f.datum} erledigt={f.erledigt} />
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-gray-700">
                        {f.az_intern || '---'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {f.anwalt_kuerzel ? (
                        <div className="flex items-center gap-2">
                          <AnwaltAvatar
                            kuerzel={f.anwalt_kuerzel}
                            name={f.anwalt_name}
                            farbe={f.anwalt_farbe}
                            size="sm"
                          />
                          <span className="text-gray-700 text-sm">
                            {f.anwalt_name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400">---</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{f.titel || '---'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
