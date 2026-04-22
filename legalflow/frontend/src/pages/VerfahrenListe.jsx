import { useState, useCallback, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Briefcase,
  AlertTriangle,
  Calendar,
  Calculator,
  Search,
  X,
  ChevronRight,
  Loader2,
  AlertCircle,
  ExternalLink,
  Plus,
} from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

import Badge from '../components/Badge';
import AnwaltAvatar from '../components/AnwaltAvatar';
import FristPill from '../components/FristPill';
import KPICard from '../components/KPICard';
import InstanzTimeline from '../components/InstanzTimeline';
import { useApi, apiGet, apiPost } from '../hooks/useApi';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function useFormatCurrency() {
  const { i18n } = useTranslation();
  const locale = i18n.language?.startsWith('en') ? 'en-GB' : 'de-DE';
  return (value) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(value || 0);
}

// ---------------------------------------------------------------------------
// Slide-in Detail Panel
// ---------------------------------------------------------------------------

function DetailPanel({ verfahren, onClose }) {
  const { t } = useTranslation();
  const formatCurrency = useFormatCurrency();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!verfahren) return;
    setLoading(true);
    apiGet(`/api/verfahren/${verfahren.id}`)
      .then(setDetail)
      .catch(() => setDetail(verfahren))
      .finally(() => setLoading(false));
  }, [verfahren]);

  const open = !!verfahren;
  const v = detail || verfahren;

  return (
    <>
      {/* Backdrop */}
      <div
        className={clsx(
          'fixed inset-0 bg-black/20 z-40 transition-opacity duration-300',
          open ? 'opacity-100' : 'opacity-0 pointer-events-none',
        )}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className={clsx(
          'fixed top-0 right-0 h-full w-[400px] max-w-full bg-white shadow-2xl z-50 flex flex-col transition-transform duration-300 ease-in-out',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        {v && (
          <>
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono font-bold text-sm text-gray-900 truncate">
                  {v.az_intern}
                </span>
                <Badge variant={v.status?.toLowerCase()} />
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                </div>
              ) : (
                <>
                  {/* Mandant & Gegner */}
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
                        {t('verfahren.table.mandant')}
                      </p>
                      <p className="text-sm font-medium text-gray-900">
                        {v.mandant_name || '---'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
                        {t('verfahren.table.gegner')}
                      </p>
                      <p className="text-sm font-medium text-gray-900">
                        {v.gegner_name || '---'}
                      </p>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
                        {t('verfahren.table.streitwert')}
                      </p>
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(v.streitwert)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
                        {t('verfahren.fields.forderungsart')}
                      </p>
                      <p className="text-sm text-gray-900">
                        {v.forderungsart || '---'}
                      </p>
                    </div>
                  </div>

                  {/* Anwalt */}
                  {v.anwalt_kuerzel && (
                    <div>
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
                        {t('verfahren.table.anwalt')}
                      </p>
                      <div className="flex items-center gap-2">
                        <AnwaltAvatar
                          kuerzel={v.anwalt_kuerzel}
                          name={v.anwalt_name}
                          farbe={v.anwalt_farbe}
                          size="md"
                        />
                        <span className="text-sm font-medium text-gray-900">
                          {v.anwalt_name}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Instanz Timeline */}
                  {v.instanzen && v.instanzen.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">
                        {t('verfahren.fields.instanzen')}
                      </p>
                      <InstanzTimeline instanzen={v.instanzen} />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-gray-200">
              <Link
                to={`/verfahren/${v.id}`}
                className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-[#185FA5] text-white text-sm font-medium rounded-lg hover:bg-[#14518d] transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                {t('verfahren.openDetails')}
              </Link>
            </div>
          </>
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// New Verfahren Modal
// ---------------------------------------------------------------------------

function NeuesVerfahrenModal({ open, onClose, onCreated, anwaelte }) {
  const { t } = useTranslation();
  const { data: mandanten } = useApi('/api/mandanten');
  const { data: gegnerList } = useApi('/api/gegner');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    az_intern: '',
    mandant_id: '',
    gegner_id: '',
    anwalt_id: '',
    streitwert: '',
    forderungsart: '',
    beschreibung: '',
    status: 'laufend',
    prioritaet: 'normal',
    ist_pkh: false,
  });

  const updateField = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const forderungsartOptions = ['Kaufpreisforderung', 'Schadensersatz', 'Mietforderung', 'Werkvertrag', 'Versicherungsleistung', 'Darlehen', 'Arbeitsrecht', 'Sonstige'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.az_intern.trim()) return setError(t('verfahren.fields.aktenzeichenRequired'));
    setSaving(true);
    setError(null);
    try {
      await apiPost('/api/verfahren', {
        ...form,
        mandant_id: form.mandant_id || null,
        gegner_id: form.gegner_id || null,
        anwalt_id: form.anwalt_id || null,
        streitwert: parseFloat(form.streitwert) || 0,
        ist_pkh: form.ist_pkh ? 1 : 0,
      });
      setForm({ az_intern: '', mandant_id: '', gegner_id: '', anwalt_id: '', streitwert: '', forderungsart: '', beschreibung: '', status: 'laufend', prioritaet: 'normal', ist_pkh: false });
      onCreated();
      onClose();
    } catch (err) {
      setError(err.message.includes('409') ? t('verfahren.fields.aktenzeichenExists') : t('common.saveError'));
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-50" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">{t('verfahren.createNew')}</h2>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">
                {error}
              </div>
            )}

            {/* Az. intern */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('verfahren.fields.aktenzeichen')} *</label>
              <input type="text" required value={form.az_intern} onChange={e => updateField('az_intern', e.target.value)}
                placeholder="2026-00123"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]" />
            </div>

            {/* Mandant + Gegner */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('verfahren.fields.mandant')}</label>
                <select value={form.mandant_id} onChange={e => updateField('mandant_id', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]">
                  <option value="">{t('common.selectOption')}</option>
                  {(mandanten || []).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('verfahren.fields.gegner')}</label>
                <select value={form.gegner_id} onChange={e => updateField('gegner_id', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]">
                  <option value="">{t('common.selectOption')}</option>
                  {(gegnerList || []).map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>
            </div>

            {/* Anwalt + Streitwert */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('verfahren.fields.anwalt')}</label>
                <select value={form.anwalt_id} onChange={e => updateField('anwalt_id', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]">
                  <option value="">{t('common.selectOption')}</option>
                  {(anwaelte || []).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('verfahren.fields.streitwert')}</label>
                <input type="number" step="0.01" min="0" value={form.streitwert} onChange={e => updateField('streitwert', e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]" />
              </div>
            </div>

            {/* Forderungsart */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('verfahren.fields.forderungsart')}</label>
              <select value={form.forderungsart} onChange={e => updateField('forderungsart', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]">
                <option value="">{t('common.selectOption')}</option>
                {forderungsartOptions.map(opt => (
                  <option key={opt} value={opt}>{t(`verfahren.forderungsarten.${opt}`)}</option>
                ))}
              </select>
            </div>

            {/* Status + Priorität */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('verfahren.fields.status')}</label>
                <select value={form.status} onChange={e => updateField('status', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]">
                  <option value="laufend">{t('status.laufend')}</option>
                  <option value="ruhend">{t('status.ruhend')}</option>
                  <option value="ausgesetzt">{t('status.ausgesetzt')}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('verfahren.fields.prioritaet')}</label>
                <select value={form.prioritaet} onChange={e => updateField('prioritaet', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]">
                  <option value="niedrig">{t('priority.niedrig')}</option>
                  <option value="normal">{t('priority.normal')}</option>
                  <option value="hoch">{t('priority.hoch')}</option>
                  <option value="kritisch">{t('priority.kritisch')}</option>
                </select>
              </div>
            </div>

            {/* Beschreibung */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">{t('verfahren.fields.beschreibung')}</label>
              <textarea rows={3} value={form.beschreibung} onChange={e => updateField('beschreibung', e.target.value)}
                placeholder={t('verfahren.fields.beschreibungPlaceholder')}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] resize-none" />
            </div>

            {/* PKH Toggle */}
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => updateField('ist_pkh', !form.ist_pkh)}
                className={clsx('relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                  form.ist_pkh ? 'bg-[#185FA5]' : 'bg-gray-300')}>
                <span className={clsx('inline-block h-4 w-4 rounded-full bg-white transition-transform',
                  form.ist_pkh ? 'translate-x-6' : 'translate-x-1')} />
              </button>
              <span className="text-sm text-gray-700">{t('verfahren.fields.pkh')}</span>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                {t('common.cancel')}
              </button>
              <button type="submit" disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-[#185FA5] rounded-lg hover:bg-[#14518d] disabled:opacity-50 flex items-center gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {t('verfahren.createNew')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function VerfahrenListe() {
  const { t } = useTranslation();
  const formatCurrency = useFormatCurrency();
  const [searchParams, setSearchParams] = useSearchParams();

  // Filter state derived from URL params
  const suche = searchParams.get('suche') || '';
  const statusFilter = searchParams.get('status') || '';
  const anwaltFilter = searchParams.get('anwalt_id') || '';

  // Slide-in panel
  const [selected, setSelected] = useState(null);

  // New Verfahren modal
  const [showNewModal, setShowNewModal] = useState(false);

  // Build API URL from filters
  const buildVerfahrenUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (suche) params.set('suche', suche);
    if (statusFilter) params.set('status', statusFilter);
    if (anwaltFilter) params.set('anwalt_id', anwaltFilter);
    const qs = params.toString();
    return `/api/verfahren${qs ? `?${qs}` : ''}`;
  }, [suche, statusFilter, anwaltFilter]);

  // Data fetching
  const {
    data: stats,
    loading: statsLoading,
  } = useApi('/api/verfahren/stats');

  const {
    data: verfahren,
    loading: verfahrenLoading,
    error: verfahrenError,
    refetch: refetchVerfahren,
  } = useApi(buildVerfahrenUrl());

  const { data: anwaelte } = useApi('/api/anwaelte');

  // Filter handlers
  const updateFilter = useCallback(
    (key, value) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
        return next;
      });
    },
    [setSearchParams],
  );

  // Local search state for debouncing
  const [searchInput, setSearchInput] = useState(suche);

  useEffect(() => {
    const timeout = setTimeout(() => {
      updateFilter('suche', searchInput);
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchInput, updateFilter]);

  // Sync search input when URL changes externally
  useEffect(() => {
    setSearchInput(suche);
  }, [suche]);

  const list = Array.isArray(verfahren) ? verfahren : [];

  return (
    <div className="space-y-6">
      {/* KPI Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label={t('verfahren.kpi.laufende')}
          value={statsLoading ? '...' : stats?.laufende_verfahren ?? 0}
          icon={Briefcase}
          color="#185FA5"
          lightColor="#E6F1FB"
        />
        <KPICard
          label={t('verfahren.kpi.kritischeFristen')}
          value={statsLoading ? '...' : stats?.kritische_fristen ?? 0}
          icon={AlertTriangle}
          color="#A32D2D"
          lightColor="#FCEBEB"
        />
        <KPICard
          label={t('verfahren.kpi.termineHeute')}
          value={statsLoading ? '...' : stats?.termine_heute ?? 0}
          icon={Calendar}
          color="#185FA5"
          lightColor="#E6F1FB"
        />
        <KPICard
          label={t('verfahren.kpi.gebuehrenvolumen')}
          value={statsLoading ? '...' : formatCurrency(stats?.gebuehrenvolumen)}
          icon={Calculator}
          color="#3B6D11"
          lightColor="#EAF3DE"
        />
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t('verfahren.searchPlaceholder')}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
            />
            {searchInput && (
              <button
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => updateFilter('status', e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors min-w-[140px]"
          >
            <option value="">{t('status.allStatus')}</option>
            <option value="laufend">{t('status.laufend')}</option>
            <option value="erledigt">{t('status.erledigt')}</option>
            <option value="ruhend">{t('status.ruhend')}</option>
            <option value="ausgesetzt">{t('status.ausgesetzt')}</option>
          </select>

          {/* Anwalt Filter */}
          <select
            value={anwaltFilter}
            onChange={(e) => updateFilter('anwalt_id', e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors min-w-[160px]"
          >
            <option value="">{t('verfahren.allAnwaelte')}</option>
            {(anwaelte || []).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          {/* New Verfahren Button */}
          <button
            onClick={() => setShowNewModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#185FA5] text-white text-sm font-medium rounded-lg hover:bg-[#14518d] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {t('verfahren.newVerfahren')}
          </button>
        </div>
      </div>

      {/* Case Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {verfahrenLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            <span className="ml-2 text-sm text-gray-500">
              {t('verfahren.loading')}
            </span>
          </div>
        ) : verfahrenError ? (
          <div className="flex items-center justify-center py-16 text-red-600">
            <AlertCircle className="w-5 h-5 mr-2" />
            <span className="text-sm">
              {t('common.loadError')}: {verfahrenError}
            </span>
            <button
              onClick={refetchVerfahren}
              className="ml-3 text-sm underline hover:no-underline"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Briefcase className="w-10 h-10 mb-2" />
            <p className="text-sm">{t('verfahren.emptyState')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('verfahren.table.az')}</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('verfahren.table.mandant')}</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('verfahren.table.gegner')}</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('verfahren.table.instanz')}</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('verfahren.table.gericht')}</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('verfahren.table.naechsteFrist')}</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('verfahren.table.streitwert')}</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('verfahren.table.anwalt')}</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('verfahren.table.status')}</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {list.map((v) => (
                  <tr
                    key={v.id}
                    onClick={() => setSelected(v)}
                    className="hover:bg-gray-50 cursor-pointer transition-colors group"
                  >
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold text-gray-900">
                        {v.az_intern}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{v.mandant_name}</td>
                    <td className="px-4 py-3 text-gray-700">{v.gegner_name}</td>
                    <td className="px-4 py-3">
                      {v.aktuelle_instanz_typ ? (
                        <Badge variant={v.aktuelle_instanz_typ} />
                      ) : (
                        <span className="text-gray-400">---</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {v.aktuelle_instanz_gericht || '---'}
                    </td>
                    <td className="px-4 py-3">
                      <FristPill
                        datum={v.naechste_frist_datum}
                        erledigt={v.naechste_frist_erledigt}
                      />
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900 whitespace-nowrap">
                      {formatCurrency(v.streitwert)}
                    </td>
                    <td className="px-4 py-3">
                      {v.anwalt_kuerzel ? (
                        <div className="flex items-center gap-2">
                          <AnwaltAvatar
                            kuerzel={v.anwalt_kuerzel}
                            name={v.anwalt_name}
                            farbe={v.anwalt_farbe}
                            size="sm"
                          />
                          <span className="text-gray-700 hidden lg:inline">
                            {v.anwalt_name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400">---</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={v.status?.toLowerCase()} />
                    </td>
                    <td className="px-4 py-3">
                      <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-gray-500 transition-colors" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DetailPanel verfahren={selected} onClose={() => setSelected(null)} />

      <NeuesVerfahrenModal
        open={showNewModal}
        onClose={() => setShowNewModal(false)}
        onCreated={() => { refetchVerfahren(); }}
        anwaelte={anwaelte || []}
      />
    </div>
  );
}
