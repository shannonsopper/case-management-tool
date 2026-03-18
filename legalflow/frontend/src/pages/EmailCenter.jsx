import { useState, useCallback } from 'react';
import {
  Mail,
  Bell,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle,
  Filter,
} from 'lucide-react';
import clsx from 'clsx';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

import Badge from '../components/Badge';
import { useApi, apiPost, apiPut } from '../hooks/useApi';

// ---------------------------------------------------------------------------
// Tab Configuration
// ---------------------------------------------------------------------------

const TABS = [
  { key: 'verlauf', label: 'E-Mail Verlauf', icon: Mail },
  { key: 'regeln', label: 'Benachrichtigungsregeln', icon: Bell },
  { key: 'senden', label: 'E-Mail senden', icon: Send },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDatum(dateStr) {
  if (!dateStr) return '---';
  try {
    return format(new Date(dateStr), 'dd.MM.yyyy HH:mm', { locale: de });
  } catch {
    return dateStr;
  }
}

// ---------------------------------------------------------------------------
// Tab 1: E-Mail Verlauf
// ---------------------------------------------------------------------------

function EmailVerlauf() {
  const [verfahrenFilter, setVerfahrenFilter] = useState('');

  const buildUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (verfahrenFilter) params.set('verfahren_id', verfahrenFilter);
    const qs = params.toString();
    return `/api/email/log${qs ? `?${qs}` : ''}`;
  }, [verfahrenFilter]);

  const { data: logs, loading, error, refetch } = useApi(buildUrl());
  const { data: verfahren } = useApi('/api/verfahren');

  const list = Array.isArray(logs) ? logs : [];
  const verfahrenList = Array.isArray(verfahren) ? verfahren : [];

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Filter Bar */}
      <div className="px-5 py-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-gray-400" />
          <select
            value={verfahrenFilter}
            onChange={(e) => setVerfahrenFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors min-w-[220px]"
          >
            <option value="">Alle Verfahren</option>
            {verfahrenList.map((v) => (
              <option key={v.id} value={v.id}>
                {v.az_intern} - {v.mandant_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          <span className="ml-2 text-sm text-gray-500">
            E-Mails werden geladen...
          </span>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center py-16 text-red-600">
          <AlertCircle className="w-5 h-5 mr-2" />
          <span className="text-sm">Fehler beim Laden: {error}</span>
          <button
            onClick={refetch}
            className="ml-3 text-sm underline hover:no-underline"
          >
            Erneut versuchen
          </button>
        </div>
      ) : list.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <Mail className="w-10 h-10 mb-2" />
          <p className="text-sm">Keine E-Mails gefunden</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                  Datum
                </th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                  Empfaenger
                </th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                  Betreff
                </th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                  Typ
                </th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {list.map((log) => (
                <tr
                  key={log.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                    {formatDatum(log.datum || log.created_at)}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {log.empfaenger || '---'}
                  </td>
                  <td className="px-4 py-3 text-gray-900 font-medium">
                    {log.betreff || '---'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={log.typ?.toLowerCase() || 'default'}>
                      {log.typ || 'Standard'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={log.status === 'gesendet' ? 'gewonnen' : 'kritisch'}
                      className={
                        log.status === 'gesendet'
                          ? 'bg-[#EAF3DE] text-[#3B6D11] border-[#3B6D11]/20'
                          : 'bg-[#FCEBEB] text-[#A32D2D] border-[#A32D2D]/20'
                      }
                    >
                      {log.status || '---'}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 2: Benachrichtigungsregeln
// ---------------------------------------------------------------------------

function Benachrichtigungsregeln() {
  const { data: regeln, loading, error, refetch } = useApi('/api/email/regeln');
  const [toggling, setToggling] = useState(null);

  const list = Array.isArray(regeln) ? regeln : [];

  async function toggleRegel(id, aktiv) {
    setToggling(id);
    try {
      await apiPut(`/api/email/regeln/${id}`, { aktiv });
      refetch();
    } catch (err) {
      console.error('Fehler beim Aktualisieren der Regel:', err);
    } finally {
      setToggling(null);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        <span className="ml-2 text-sm text-gray-500">
          Regeln werden geladen...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 flex items-center justify-center py-16 text-red-600">
        <AlertCircle className="w-5 h-5 mr-2" />
        <span className="text-sm">Fehler beim Laden: {error}</span>
        <button
          onClick={refetch}
          className="ml-3 text-sm underline hover:no-underline"
        >
          Erneut versuchen
        </button>
      </div>
    );
  }

  if (list.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center py-16 text-gray-400">
        <Bell className="w-10 h-10 mb-2" />
        <p className="text-sm">Keine Benachrichtigungsregeln vorhanden</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {list.map((regel) => (
        <div
          key={regel.id}
          className="bg-white rounded-xl border border-gray-200 px-5 py-4 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="text-sm font-semibold text-gray-900 truncate">
                  {regel.name}
                </h4>
                <Badge variant={regel.typ?.toLowerCase() || 'default'}>
                  {regel.typ || 'Standard'}
                </Badge>
              </div>
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span>Empfaenger: {regel.empfaenger || '---'}</span>
                {regel.uhrzeit && <span>Uhrzeit: {regel.uhrzeit}</span>}
              </div>
            </div>
          </div>

          <button
            onClick={() => toggleRegel(regel.id, !regel.aktiv)}
            disabled={toggling === regel.id}
            className={clsx(
              'relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0',
              regel.aktiv ? 'bg-[#185FA5]' : 'bg-gray-300',
              toggling === regel.id && 'opacity-50 cursor-wait',
            )}
          >
            <span
              className={clsx(
                'inline-block h-4 w-4 rounded-full bg-white transition-transform',
                regel.aktiv ? 'translate-x-6' : 'translate-x-1',
              )}
            />
          </button>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 3: E-Mail senden
// ---------------------------------------------------------------------------

function EmailSenden() {
  const { data: verfahren } = useApi('/api/verfahren');
  const verfahrenList = Array.isArray(verfahren) ? verfahren : [];

  const [form, setForm] = useState({
    empfaenger: '',
    betreff: '',
    verfahren_id: '',
    nachricht: '',
  });
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setResult(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSending(true);
    setResult(null);

    try {
      await apiPost('/api/email/test', {
        empfaenger: form.empfaenger,
        betreff: form.betreff,
        nachricht: form.nachricht,
        verfahren_id: form.verfahren_id || undefined,
      });
      setResult({ type: 'success', message: 'E-Mail wurde erfolgreich gesendet.' });
      setForm({ empfaenger: '', betreff: '', verfahren_id: '', nachricht: '' });
    } catch (err) {
      setResult({
        type: 'error',
        message: `Fehler beim Senden: ${err.message}`,
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl">
        {/* Empfaenger */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Empfaenger *
          </label>
          <input
            type="email"
            required
            value={form.empfaenger}
            onChange={(e) => updateField('empfaenger', e.target.value)}
            placeholder="empfaenger@beispiel.de"
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
          />
        </div>

        {/* Betreff */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Betreff *
          </label>
          <input
            type="text"
            required
            value={form.betreff}
            onChange={(e) => updateField('betreff', e.target.value)}
            placeholder="Betreff der E-Mail"
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
          />
        </div>

        {/* Verfahren (optional) */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Verfahren (optional)
          </label>
          <select
            value={form.verfahren_id}
            onChange={(e) => updateField('verfahren_id', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
          >
            <option value="">Kein Verfahren zuordnen</option>
            {verfahrenList.map((v) => (
              <option key={v.id} value={v.id}>
                {v.az_intern} - {v.mandant_name}
              </option>
            ))}
          </select>
        </div>

        {/* Nachricht */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Nachricht
          </label>
          <textarea
            rows={6}
            value={form.nachricht}
            onChange={(e) => updateField('nachricht', e.target.value)}
            placeholder="Ihre Nachricht..."
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors resize-none"
          />
        </div>

        {/* Result Message */}
        {result && (
          <div
            className={clsx(
              'flex items-center gap-2 px-4 py-3 rounded-lg text-sm',
              result.type === 'success'
                ? 'bg-[#EAF3DE] text-[#3B6D11]'
                : 'bg-[#FCEBEB] text-[#A32D2D]',
            )}
          >
            {result.type === 'success' ? (
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            {result.message}
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={sending}
          className={clsx(
            'flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium text-white transition-colors',
            sending
              ? 'bg-[#185FA5]/60 cursor-wait'
              : 'bg-[#185FA5] hover:bg-[#14518d]',
          )}
        >
          {sending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          {sending ? 'Wird gesendet...' : 'Senden'}
        </button>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function EmailCenter() {
  const [activeTab, setActiveTab] = useState('verlauf');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">E-Mail Center</h1>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-0 -mb-px">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={clsx(
                  'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                  isActive
                    ? 'border-[#185FA5] text-[#185FA5]'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300',
                )}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'verlauf' && <EmailVerlauf />}
      {activeTab === 'regeln' && <Benachrichtigungsregeln />}
      {activeTab === 'senden' && <EmailSenden />}
    </div>
  );
}
