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
} from 'lucide-react';
import clsx from 'clsx';

import Badge from '../components/Badge';
import AnwaltAvatar from '../components/AnwaltAvatar';
import FristPill from '../components/FristPill';
import KPICard from '../components/KPICard';
import InstanzTimeline from '../components/InstanzTimeline';
import { useApi, apiGet } from '../hooks/useApi';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatCurrency(value) {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
  }).format(value || 0);
}

// ---------------------------------------------------------------------------
// Slide-in Detail Panel
// ---------------------------------------------------------------------------

function DetailPanel({ verfahren, onClose }) {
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
                <Badge variant={v.status?.toLowerCase()}>{v.status}</Badge>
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
                        Mandant
                      </p>
                      <p className="text-sm font-medium text-gray-900">
                        {v.mandant_name || '---'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
                        Gegner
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
                        Streitwert
                      </p>
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(v.streitwert)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
                        Forderungsart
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
                        Anwalt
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
                        Instanzen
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
                Details oeffnen
              </Link>
            </div>
          </>
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function VerfahrenListe() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Filter state derived from URL params
  const suche = searchParams.get('suche') || '';
  const statusFilter = searchParams.get('status') || '';
  const anwaltFilter = searchParams.get('anwalt_id') || '';

  // Slide-in panel
  const [selected, setSelected] = useState(null);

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
      {/* ----------------------------------------------------------------- */}
      {/* KPI Bar                                                           */}
      {/* ----------------------------------------------------------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Laufende Verfahren"
          value={statsLoading ? '...' : stats?.laufende_verfahren ?? 0}
          icon={Briefcase}
          color="#185FA5"
          lightColor="#E6F1FB"
        />
        <KPICard
          label="Kritische Fristen"
          value={statsLoading ? '...' : stats?.kritische_fristen ?? 0}
          icon={AlertTriangle}
          color="#A32D2D"
          lightColor="#FCEBEB"
        />
        <KPICard
          label="Termine heute"
          value={statsLoading ? '...' : stats?.termine_heute ?? 0}
          icon={Calendar}
          color="#185FA5"
          lightColor="#E6F1FB"
        />
        <KPICard
          label="Gebuehrenvolumen"
          value={
            statsLoading
              ? '...'
              : formatCurrency(stats?.gebuehrenvolumen)
          }
          icon={Calculator}
          color="#3B6D11"
          lightColor="#EAF3DE"
        />
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* Search & Filter Bar                                               */}
      {/* ----------------------------------------------------------------- */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Az., Mandant oder Gegner suchen..."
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
            <option value="">Alle Status</option>
            <option value="laufend">Laufend</option>
            <option value="erledigt">Erledigt</option>
            <option value="ruhend">Ruhend</option>
            <option value="ausgesetzt">Ausgesetzt</option>
          </select>

          {/* Anwalt Filter */}
          <select
            value={anwaltFilter}
            onChange={(e) => updateFilter('anwalt_id', e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors min-w-[160px]"
          >
            <option value="">Alle Anwaelte</option>
            {(anwaelte || []).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* Case Table                                                        */}
      {/* ----------------------------------------------------------------- */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {verfahrenLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            <span className="ml-2 text-sm text-gray-500">
              Verfahren werden geladen...
            </span>
          </div>
        ) : verfahrenError ? (
          <div className="flex items-center justify-center py-16 text-red-600">
            <AlertCircle className="w-5 h-5 mr-2" />
            <span className="text-sm">
              Fehler beim Laden: {verfahrenError}
            </span>
            <button
              onClick={refetchVerfahren}
              className="ml-3 text-sm underline hover:no-underline"
            >
              Erneut versuchen
            </button>
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Briefcase className="w-10 h-10 mb-2" />
            <p className="text-sm">Keine Verfahren gefunden</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Az.
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Mandant
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Gegner
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Instanz
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Gericht
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Naechste Frist
                  </th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Streitwert
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Anwalt
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Status
                  </th>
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
                    <td className="px-4 py-3 text-gray-700">
                      {v.mandant_name}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {v.gegner_name}
                    </td>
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
                      <Badge variant={v.status?.toLowerCase()}>
                        {v.status}
                      </Badge>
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

      {/* ----------------------------------------------------------------- */}
      {/* Slide-in Detail Panel                                             */}
      {/* ----------------------------------------------------------------- */}
      <DetailPanel
        verfahren={selected}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
