import { useState, useEffect, useCallback } from 'react';
import {
  Calculator,
  Plus,
  FileText,
  Download,
  Loader2,
  AlertCircle,
  ChevronRight,
  Scale,
  Info,
} from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

import Badge from '../components/Badge';
import { useApi, apiGet, apiPost } from '../hooks/useApi';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function useFormatCurrency() {
  const { i18n } = useTranslation();
  const locale = i18n.language?.startsWith('en') ? 'en-GB' : 'de-DE';
  return (value) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(value || 0);
}

const INSTANZ_KEYS = {
  vorgerichtlich: 'instanz.vorgerichtlich',
  mahnverfahren: 'instanz.mahnverfahren',
  instanz1: 'instanz.instanz1',
  instanz2: 'instanz.instanz2',
  revision: 'instanz.revision',
  nzb: 'instanz.nzb',
  beschwerde: 'instanz.beschwerde',
  zvollstreckung: 'instanz.zvollstreckung',
  insolvenz: 'instanz.insolvenz',
};

const COMMON_VV_POSITIONS = [
  { vv: '3100', bezeichnung: 'Verfahrensgebuehr', satz: 1.3 },
  { vv: '3104', bezeichnung: 'Terminsgebuehr', satz: 1.2 },
  { vv: '1000', bezeichnung: 'Einigungsgebuehr (aussergerichtlich)', satz: 1.5 },
  { vv: '1003', bezeichnung: 'Einigungsgebuehr (gerichtlich)', satz: 1.0 },
  { vv: '3200', bezeichnung: 'Verfahrensgebuehr (Berufung)', satz: 1.6 },
  { vv: '3202', bezeichnung: 'Terminsgebuehr (Berufung)', satz: 1.2 },
  { vv: '2300', bezeichnung: 'Geschaeftsgebuehr', satz: 1.3 },
  { vv: '7002', bezeichnung: 'Pauschale Auslagen', satz: null },
  { vv: '7008', bezeichnung: 'Umsatzsteuer 19%', satz: null },
];

// ---------------------------------------------------------------------------
// Case Selector
// ---------------------------------------------------------------------------

function CaseSelector({ selectedId, onSelect }) {
  const { t } = useTranslation();
  const { data: verfahren, loading } = useApi('/api/verfahren');
  const list = Array.isArray(verfahren) ? verfahren : [];

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
        {t('rvg.selectCase')}
      </label>
      <select
        value={selectedId || ''}
        onChange={(e) => onSelect(e.target.value ? Number(e.target.value) : null)}
        className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
        disabled={loading}
      >
        <option value="">
          {loading ? t('common.loading') : t('verfahren.select')}
        </option>
        {list.map((v) => (
          <option key={v.id} value={v.id}>
            {v.az_intern} - {v.mandant_name} ./. {v.gegner_name}
          </option>
        ))}
      </select>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Case Info Bar
// ---------------------------------------------------------------------------

function CaseInfoBar({ verfahren }) {
  const { t } = useTranslation();
  const formatCurrency = useFormatCurrency();
  if (!verfahren) return null;
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-6">
      <div>
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{t('rvg.details.azIntern')}</p>
        <p className="text-sm font-mono font-bold text-gray-900">{verfahren.az_intern}</p>
      </div>
      <div>
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{t('rvg.details.mandant')}</p>
        <p className="text-sm font-medium text-gray-900">{verfahren.mandant_name || '---'}</p>
      </div>
      <div>
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{t('rvg.details.gegner')}</p>
        <p className="text-sm font-medium text-gray-900">{verfahren.gegner_name || '---'}</p>
      </div>
      <div>
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wide">{t('rvg.details.streitwert')}</p>
        <p className="text-sm font-semibold text-gray-900">{formatCurrency(verfahren.streitwert)}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Instanz Sidebar
// ---------------------------------------------------------------------------

function InstanzSidebar({ verfahrenId, selectedInstanzId, onSelect }) {
  const { t } = useTranslation();
  const formatCurrency = useFormatCurrency();
  const { data: instanzen, loading } = useApi(
    verfahrenId ? `/api/instanzen/${verfahrenId}` : null,
  );
  const list = Array.isArray(instanzen) ? instanzen : [];

  return (
    <div className="w-[200px] flex-shrink-0 space-y-2">
      <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide px-1">
        {t('instanz.label')}
      </h3>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
        </div>
      ) : list.length === 0 ? (
        <p className="text-xs text-gray-400 px-1">{t('instanz.keineInstanzen')}</p>
      ) : (
        list.map((inst) => (
          <button
            key={inst.id}
            onClick={() => onSelect(inst.id)}
            className={clsx(
              'w-full text-left px-3 py-2.5 rounded-lg border text-sm transition-colors',
              selectedInstanzId === inst.id
                ? 'bg-[#E6F1FB] border-[#185FA5]/30 text-[#185FA5]'
                : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50',
            )}
          >
            <p className="font-medium text-xs">
              {INSTANZ_KEYS[inst.typ] ? t(INSTANZ_KEYS[inst.typ]) : inst.typ}
            </p>
            {inst.gesamtbetrag != null && (
              <p className="text-xs mt-0.5 opacity-75">
                {formatCurrency(inst.gesamtbetrag)}
              </p>
            )}
          </button>
        ))
      )}

      <button className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-gray-300 text-xs text-gray-500 hover:border-[#185FA5] hover:text-[#185FA5] transition-colors mt-3">
        <Plus className="w-3.5 h-3.5" />
        {t('rvg.createCalc')}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Positionen Tab
// ---------------------------------------------------------------------------

function PositionenTab({ verfahrenId, caseStreitwert, onRefresh }) {
  const { t } = useTranslation();
  const formatCurrency = useFormatCurrency();
  const { data: positionen, loading, refetch } = useApi(
    verfahrenId ? `/api/rvg/positionen/${verfahrenId}` : null,
  );
  const list = Array.isArray(positionen) ? positionen : [];

  const [form, setForm] = useState({
    vv_nr: '',
    bezeichnung: '',
    streitwert: caseStreitwert || 0,
    satz: 1.3,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setForm((prev) => ({ ...prev, streitwert: caseStreitwert || 0 }));
  }, [caseStreitwert]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.vv_nr || !form.bezeichnung) return;
    setSubmitting(true);
    try {
      await apiPost('/api/rvg/positionen', {
        verfahren_id: verfahrenId,
        vv_nr: form.vv_nr,
        bezeichnung: form.bezeichnung,
        streitwert: Number(form.streitwert),
        satz: Number(form.satz),
      });
      setForm({ vv_nr: '', bezeichnung: '', streitwert: caseStreitwert || 0, satz: 1.3 });
      refetch();
      if (onRefresh) onRefresh();
    } catch {
      // error silently handled
    } finally {
      setSubmitting(false);
    }
  };

  // Sums
  const gebuehren = list
    .filter((p) => !p.ist_auslage)
    .reduce((sum, p) => sum + (p.netto || 0), 0);
  const auslagen = list
    .filter((p) => p.ist_auslage)
    .reduce((sum, p) => sum + (p.netto || 0), 0);
  const netto = gebuehren + auslagen;
  const ust = netto * 0.19;
  const brutto = netto + ust;

  return (
    <div className="space-y-4">
      {/* Table */}
      <div className="overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('rvg.table.vvNr')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('rvg.table.bezeichnung')}</th>
                <th className="text-right px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('rvg.table.satz')}</th>
                <th className="text-right px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('rvg.table.gebuehrenwert')}</th>
                <th className="text-right px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('rvg.table.anrechnung')}</th>
                <th className="text-right px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('rvg.table.netto')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {list.map((pos) => (
                <tr
                  key={pos.id}
                  className={clsx(
                    'hover:bg-gray-50 transition-colors',
                    pos.ist_anrechnung && 'text-red-600',
                  )}
                >
                  <td className="px-4 py-2.5 font-mono text-xs">{pos.vv_nr}</td>
                  <td className="px-4 py-2.5">{pos.bezeichnung}</td>
                  <td className="px-4 py-2.5 text-right">{pos.satz != null ? pos.satz.toFixed(1) : '---'}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(pos.gebuehrenwert)}</td>
                  <td className={clsx('px-4 py-2.5 text-right', pos.anrechnung && 'text-red-600 font-medium')}>
                    {pos.anrechnung ? `-${formatCurrency(pos.anrechnung)}` : '---'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium">{formatCurrency(pos.netto)}</td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-400 text-sm">
                    {t('rvg.emptyPositionen')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Add position form */}
      <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg border border-gray-200 p-4">
        <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">
          {t('rvg.positionenAdd')}
        </h4>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('rvg.table.vvNr')}</label>
            <input
              type="text"
              value={form.vv_nr}
              onChange={(e) => setForm({ ...form, vv_nr: e.target.value })}
              placeholder="3100"
              className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('rvg.table.bezeichnung')}</label>
            <input
              type="text"
              value={form.bezeichnung}
              onChange={(e) => setForm({ ...form, bezeichnung: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
              required
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('rvg.streitwert')}</label>
            <input
              type="number"
              value={form.streitwert}
              onChange={(e) => setForm({ ...form, streitwert: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
              min="0"
              step="0.01"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">{t('rvg.table.satz')}</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={form.satz}
                onChange={(e) => setForm({ ...form, satz: e.target.value })}
                className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
                min="0"
                step="0.1"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-1.5 bg-[#185FA5] text-white text-sm font-medium rounded-lg hover:bg-[#14518d] transition-colors disabled:opacity-50 flex items-center gap-1.5"
              >
                {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                {t('common.add')}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Summenblock */}
      <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
        <div className="max-w-xs ml-auto space-y-1 font-mono text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">{t('rvg.sums.gebuehren')}</span>
            <span className="text-gray-900 font-medium">{formatCurrency(gebuehren)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">{t('rvg.sums.auslagen')}</span>
            <span className="text-gray-900 font-medium">{formatCurrency(auslagen)}</span>
          </div>
          <div className="border-t border-gray-300 my-2" />
          <div className="flex justify-between">
            <span className="text-gray-600">{t('rvg.sums.netto')}</span>
            <span className="text-gray-900 font-semibold">{formatCurrency(netto)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">{t('rvg.sums.ust19')}</span>
            <span className="text-gray-900 font-medium">{formatCurrency(ust)}</span>
          </div>
          <div className="border-t border-gray-300 my-2" />
          <div className="flex justify-between text-base">
            <span className="text-gray-900 font-bold">{t('rvg.sums.brutto')}</span>
            <span className="text-gray-900 font-bold">{formatCurrency(brutto)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Rechnung Tab
// ---------------------------------------------------------------------------

function RechnungTab({ verfahrenId }) {
  const { t, i18n } = useTranslation();
  const formatCurrency = useFormatCurrency();
  const dateLocale = i18n.language?.startsWith('en') ? 'en-GB' : 'de-DE';
  const { data: rechnungen, loading, refetch } = useApi(
    verfahrenId ? `/api/rvg/rechnungen/${verfahrenId}` : null,
  );
  const list = Array.isArray(rechnungen) ? rechnungen : [];
  const [generating, setGenerating] = useState(false);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await apiPost(`/api/rvg/rechnung/${verfahrenId}`, {});
      refetch();
    } catch {
      // error silently handled
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-900">{t('rvg.rechnungen')}</h3>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="flex items-center gap-1.5 px-4 py-2 bg-[#185FA5] text-white text-sm font-medium rounded-lg hover:bg-[#14518d] transition-colors disabled:opacity-50"
        >
          {generating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <FileText className="w-4 h-4" />
          )}
          {t('rvg.generateRechnung')}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
        </div>
      ) : list.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-gray-400">
          <FileText className="w-10 h-10 mb-2" />
          <p className="text-sm">{t('rvg.noRechnungen')}</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {list.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between py-3 px-1"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {r.rechnungsnummer || `${t('rvg.invoiceNr')} #${r.id}`}
                  </p>
                  <p className="text-xs text-gray-500">
                    {r.erstellt_am
                      ? new Date(r.erstellt_am).toLocaleDateString(dateLocale)
                      : '---'}
                    {r.betrag != null && ` - ${formatCurrency(r.betrag)}`}
                  </p>
                </div>
              </div>
              <a
                href={`/api/rvg/rechnungen/${r.id}/download`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-[#185FA5] hover:bg-[#E6F1FB] rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
                {t('common.download')}
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right Sidebar
// ---------------------------------------------------------------------------

function RightSidebar({ caseStreitwert }) {
  const { t } = useTranslation();
  const formatCurrency = useFormatCurrency();
  const [streitwert, setStreitwert] = useState(caseStreitwert || 0);
  const [pkh, setPkh] = useState(false);

  useEffect(() => {
    setStreitwert(caseStreitwert || 0);
  }, [caseStreitwert]);

  const { data: gebuehrenwert } = useApi(
    streitwert > 0 ? `/api/rvg/gebuehrenwert/${streitwert}` : null,
    [streitwert],
  );

  return (
    <div className="w-[250px] flex-shrink-0 space-y-4">
      {/* Streitwert */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
          {t('rvg.streitwert')}
        </label>
        <div className="relative">
          <input
            type="number"
            value={streitwert}
            onChange={(e) => setStreitwert(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            min="0"
            step="0.01"
          />
        </div>
        <p className="text-xs text-gray-400 mt-1">
          {formatCurrency(streitwert)}
        </p>
      </div>

      {/* PKH Toggle */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">PKH</span>
          <button
            onClick={() => setPkh(!pkh)}
            className={clsx(
              'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
              pkh ? 'bg-[#185FA5]' : 'bg-gray-300',
            )}
          >
            <span
              className={clsx(
                'inline-block h-4 w-4 rounded-full bg-white transition-transform',
                pkh ? 'translate-x-6' : 'translate-x-1',
              )}
            />
          </button>
        </div>
        {pkh && (
          <p className="text-xs text-[#185FA5] mt-2">
            {t('rvg.pkhActive')}
          </p>
        )}
      </div>

      {/* Gebuehrenwert */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
          {t('rvg.gebuehrenwertLabel')}
        </h4>
        <p className="text-xl font-bold text-gray-900">
          {gebuehrenwert?.wert != null
            ? formatCurrency(gebuehrenwert.wert)
            : streitwert > 0
              ? '...'
              : '---'}
        </p>
        <p className="text-xs text-gray-400 mt-1">
          {t('rvg.gebuehrenwertHint')}
        </p>
      </div>

      {/* Quick Reference */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h4 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5" />
          {t('rvg.commonVV')}
        </h4>
        <div className="space-y-2">
          {COMMON_VV_POSITIONS.map((pos) => (
            <div key={pos.vv} className="flex items-start gap-2 text-xs">
              <span className="font-mono text-[#185FA5] font-medium w-10 flex-shrink-0">
                {pos.vv}
              </span>
              <span className="text-gray-600 flex-1">{pos.bezeichnung}</span>
              {pos.satz != null && (
                <span className="text-gray-400 flex-shrink-0">{pos.satz.toFixed(1)}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function RVGAbrechnung() {
  const { t } = useTranslation();
  const [selectedVerfahrenId, setSelectedVerfahrenId] = useState(null);
  const [selectedInstanzId, setSelectedInstanzId] = useState(null);
  const [activeTab, setActiveTab] = useState('positionen');

  // Fetch selected case details
  const { data: verfahren } = useApi(
    selectedVerfahrenId ? `/api/verfahren/${selectedVerfahrenId}` : null,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#E6F1FB] flex items-center justify-center">
          <Calculator className="w-5 h-5 text-[#185FA5]" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">{t('rvg.title')}</h1>
          <p className="text-sm text-gray-500">{t('rvg.subtitle')}</p>
        </div>
      </div>

      {/* Case Selector */}
      <CaseSelector
        selectedId={selectedVerfahrenId}
        onSelect={(id) => {
          setSelectedVerfahrenId(id);
          setSelectedInstanzId(null);
          setActiveTab('positionen');
        }}
      />

      {/* Case Info */}
      {verfahren && <CaseInfoBar verfahren={verfahren} />}

      {/* Three-column Layout */}
      {selectedVerfahrenId && (
        <div className="flex gap-4">
          {/* Left Sidebar - Instanzen */}
          <InstanzSidebar
            verfahrenId={selectedVerfahrenId}
            selectedInstanzId={selectedInstanzId}
            onSelect={setSelectedInstanzId}
          />

          {/* Main Area */}
          <div className="flex-1 bg-white rounded-xl border border-gray-200 overflow-hidden">
            {/* Tabs */}
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setActiveTab('positionen')}
                className={clsx(
                  'px-5 py-3 text-sm font-medium transition-colors relative',
                  activeTab === 'positionen'
                    ? 'text-[#185FA5]'
                    : 'text-gray-500 hover:text-gray-700',
                )}
              >
                {t('rvg.tabs.positionen')}
                {activeTab === 'positionen' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#185FA5]" />
                )}
              </button>
              <button
                onClick={() => setActiveTab('rechnung')}
                className={clsx(
                  'px-5 py-3 text-sm font-medium transition-colors relative',
                  activeTab === 'rechnung'
                    ? 'text-[#185FA5]'
                    : 'text-gray-500 hover:text-gray-700',
                )}
              >
                {t('rvg.tabs.rechnung')}
                {activeTab === 'rechnung' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#185FA5]" />
                )}
              </button>
            </div>

            {/* Tab Content */}
            <div className="p-5">
              {activeTab === 'positionen' ? (
                <PositionenTab
                  verfahrenId={selectedVerfahrenId}
                  caseStreitwert={verfahren?.streitwert}
                />
              ) : (
                <RechnungTab verfahrenId={selectedVerfahrenId} />
              )}
            </div>
          </div>

          {/* Right Sidebar */}
          <RightSidebar caseStreitwert={verfahren?.streitwert} />
        </div>
      )}

      {/* Empty State */}
      {!selectedVerfahrenId && (
        <div className="bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center py-20 text-gray-400">
          <Scale className="w-12 h-12 mb-3" />
          <p className="text-sm font-medium">{t('rvg.selectCase')}</p>
          <p className="text-xs mt-1">{t('rvg.selectCaseHint')}</p>
        </div>
      )}
    </div>
  );
}
