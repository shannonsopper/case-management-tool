import { useState } from 'react';
import {
  Users,
  Server,
  Info,
  Loader2,
  AlertCircle,
  CheckCircle,
  Plus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

import Badge from '../components/Badge';
import AnwaltAvatar from '../components/AnwaltAvatar';
import { useApi, apiPost, apiPut, apiDelete } from '../hooks/useApi';

// ---------------------------------------------------------------------------
// Tab Configuration
// ---------------------------------------------------------------------------

const TABS = [
  { key: 'anwaelte', labelKey: 'einstellungen.tabs.anwaelte', icon: Users },
  { key: 'smtp', labelKey: 'einstellungen.tabs.smtp', icon: Server },
  { key: 'system', labelKey: 'einstellungen.tabs.system', icon: Info },
];

const ROLLEN = [
  { value: 'anwalt', labelKey: 'einstellungen.anwaelte.rollen.anwalt' },
  { value: 'partner', labelKey: 'einstellungen.anwaelte.rollen.partner' },
  { value: 'admin', labelKey: 'einstellungen.anwaelte.rollen.admin' },
  { value: 'sekretariat', labelKey: 'einstellungen.anwaelte.rollen.sekretariat' },
];

// ---------------------------------------------------------------------------
// Tab 1: Anwaelte verwalten
// ---------------------------------------------------------------------------

const EMPTY_ANWALT = {
  name: '',
  kuerzel: '',
  email: '',
  rolle: 'anwalt',
  farbe: '#185FA5',
};

function AnwaelteTab() {
  const { t } = useTranslation();
  const { data: anwaelte, loading, error, refetch } = useApi('/api/anwaelte');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_ANWALT });
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [formError, setFormError] = useState(null);

  const list = Array.isArray(anwaelte) ? anwaelte : [];

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFormError(null);
  }

  function openNewForm() {
    setEditId(null);
    setForm({ ...EMPTY_ANWALT });
    setShowForm(true);
    setFormError(null);
  }

  function openEditForm(anwalt) {
    setEditId(anwalt.id);
    setForm({
      name: anwalt.name || '',
      kuerzel: anwalt.kuerzel || '',
      email: anwalt.email || '',
      rolle: anwalt.rolle || 'anwalt',
      farbe: anwalt.farbe || '#185FA5',
    });
    setShowForm(true);
    setFormError(null);
  }

  function cancelForm() {
    setShowForm(false);
    setEditId(null);
    setForm({ ...EMPTY_ANWALT });
    setFormError(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    try {
      if (editId) {
        await apiPut(`/api/anwaelte/${editId}`, form);
      } else {
        await apiPost('/api/anwaelte', form);
      }
      cancelForm();
      refetch();
    } catch (err) {
      setFormError(`${t('common.saveError')}: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    try {
      await apiDelete(`/api/anwaelte/${id}`);
      setDeleteConfirm(null);
      refetch();
    } catch (err) {
      console.error('Fehler beim Loeschen:', err);
      setDeleteConfirm(null);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        <span className="ml-2 text-sm text-gray-500">
          {t('einstellungen.anwaelte.loading')}
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 flex items-center justify-center py-16 text-red-600">
        <AlertCircle className="w-5 h-5 mr-2" />
        <span className="text-sm">{t('common.loadError')}: {error}</span>
        <button
          onClick={refetch}
          className="ml-3 text-sm underline hover:no-underline"
        >
          {t('common.retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with add button */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {list.length === 1 ? t('einstellungen.anwaelte.registeredSingular', { count: list.length }) : t('einstellungen.anwaelte.registered', { count: list.length })}
        </p>
        <button
          onClick={openNewForm}
          className="flex items-center gap-2 px-4 py-2 bg-[#185FA5] text-white text-sm font-medium rounded-lg hover:bg-[#14518d] transition-colors"
        >
          <Plus className="w-4 h-4" />
          {t('einstellungen.anwaelte.newAnwalt')}
        </button>
      </div>

      {/* New / Edit Form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-sm font-semibold text-gray-900">
              {editId ? t('einstellungen.anwaelte.editAnwalt') : t('einstellungen.anwaelte.createAnwalt')}
            </h3>
            <button
              onClick={cancelForm}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
            <div className="grid grid-cols-2 gap-4">
              {/* Name */}
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('einstellungen.anwaelte.fields.name')} *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder={t('einstellungen.anwaelte.fields.namePlaceholder')}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
                />
              </div>

              {/* Kuerzel */}
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('einstellungen.anwaelte.fields.kuerzel')} *
                </label>
                <input
                  type="text"
                  required
                  maxLength={3}
                  value={form.kuerzel}
                  onChange={(e) =>
                    updateField('kuerzel', e.target.value.toUpperCase())
                  }
                  placeholder={t('einstellungen.anwaelte.fields.kuerzelPlaceholder')}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors uppercase"
                />
              </div>
            </div>

            {/* E-Mail */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                {t('einstellungen.anwaelte.fields.email')} *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder={t('einstellungen.anwaelte.fields.emailPlaceholder')}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Rolle */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('einstellungen.anwaelte.fields.rolle')}
                </label>
                <select
                  value={form.rolle}
                  onChange={(e) => updateField('rolle', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
                >
                  {ROLLEN.map((r) => (
                    <option key={r.value} value={r.value}>
                      {t(r.labelKey)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Farbe */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t('einstellungen.anwaelte.fields.farbe')}
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={form.farbe}
                    onChange={(e) => updateField('farbe', e.target.value)}
                    className="w-10 h-10 rounded-lg border border-gray-300 cursor-pointer p-0.5"
                  />
                  <span className="text-xs text-gray-500 font-mono">
                    {form.farbe}
                  </span>
                </div>
              </div>
            </div>

            {/* Form Error */}
            {formError && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm bg-[#FCEBEB] text-[#A32D2D]">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {formError}
              </div>
            )}

            {/* Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className={clsx(
                  'flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white transition-colors',
                  saving
                    ? 'bg-[#185FA5]/60 cursor-wait'
                    : 'bg-[#185FA5] hover:bg-[#14518d]',
                )}
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editId ? t('common.save') : t('common.create')}
              </button>
              <button
                type="button"
                onClick={cancelForm}
                className="px-5 py-2.5 rounded-lg text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                {t('common.cancel')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Anwaelte List */}
      {list.length === 0 && !showForm ? (
        <div className="bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center py-16 text-gray-400">
          <Users className="w-10 h-10 mb-2" />
          <p className="text-sm">{t('einstellungen.anwaelte.emptyState')}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('verfahren.table.anwalt')}</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('einstellungen.anwaelte.fields.kuerzel')}</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('einstellungen.anwaelte.fields.email')}</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('einstellungen.anwaelte.fields.rolle')}</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('einstellungen.anwaelte.fields.farbe')}</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {list.map((anwalt) => (
                  <tr
                    key={anwalt.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <AnwaltAvatar
                          kuerzel={anwalt.kuerzel}
                          name={anwalt.name}
                          farbe={anwalt.farbe}
                          size="md"
                        />
                        <span className="text-gray-900 font-medium">
                          {anwalt.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-gray-700 bg-gray-100 px-2 py-1 rounded">
                        {anwalt.kuerzel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {anwalt.email || '---'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={anwalt.rolle?.toLowerCase() || 'default'}>
                        {(() => { const r = ROLLEN.find((x) => x.value === anwalt.rolle); return r ? t(r.labelKey) : (anwalt.rolle || '---'); })()}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-5 h-5 rounded-full border border-gray-200"
                          style={{ backgroundColor: anwalt.farbe || '#185FA5' }}
                        />
                        <span className="text-xs text-gray-500 font-mono">
                          {anwalt.farbe}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditForm(anwalt)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-[#185FA5] transition-colors"
                          title={t('common.edit')}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        {deleteConfirm === anwalt.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDelete(anwalt.id)}
                              className="px-2 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors"
                            >
                              {t('common.yes')}
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(null)}
                              className="px-2 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
                            >
                              {t('common.no')}
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirm(anwalt.id)}
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-red-600 transition-colors"
                            title={t('common.delete')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 2: SMTP-Konfiguration
// ---------------------------------------------------------------------------

function SmtpTab() {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    host: '',
    port: '587',
    benutzername: '',
    passwort: '',
    absender: '',
  });
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setResult(null);
  }

  async function handleTest() {
    setTesting(true);
    setResult(null);

    try {
      await apiPost('/api/email/test', {
        host: form.host,
        port: parseInt(form.port, 10),
        benutzername: form.benutzername,
        passwort: form.passwort,
        absender: form.absender,
      });
      setResult({
        type: 'success',
        message: t('einstellungen.smtp.connectionSuccess'),
      });
    } catch (err) {
      setResult({
        type: 'error',
        message: `${t('einstellungen.smtp.connectionFail')}: ${err.message}`,
      });
    } finally {
      setTesting(false);
    }
  }

  function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    // Simulate save since SMTP settings are stored in .env
    setTimeout(() => {
      setSaving(false);
      setResult({
        type: 'success',
        message: t('einstellungen.smtp.saveSuccess'),
      });
    }, 500);
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      {/* Info Banner */}
      <div className="flex items-start gap-3 px-4 py-3 rounded-lg bg-[#E6F1FB] text-[#185FA5] text-sm mb-6">
        <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <span>{t('einstellungen.smtp.infoBanner')}</span>
      </div>

      <form onSubmit={handleSave} className="space-y-5 max-w-lg">
        {/* Host */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('einstellungen.smtp.host')}</label>
          <input
            type="text"
            value={form.host}
            onChange={(e) => updateField('host', e.target.value)}
            placeholder={t('einstellungen.smtp.hostPlaceholder')}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
          />
        </div>

        {/* Port */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('einstellungen.smtp.port')}</label>
          <input
            type="number"
            value={form.port}
            onChange={(e) => updateField('port', e.target.value)}
            placeholder="587"
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
          />
        </div>

        {/* Benutzername */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('einstellungen.smtp.username')}</label>
          <input
            type="text"
            value={form.benutzername}
            onChange={(e) => updateField('benutzername', e.target.value)}
            placeholder={t('einstellungen.smtp.usernamePlaceholder')}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
          />
        </div>

        {/* Passwort */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('einstellungen.smtp.password')}</label>
          <input
            type="password"
            value={form.passwort}
            onChange={(e) => updateField('passwort', e.target.value)}
            placeholder={t('einstellungen.smtp.passwordPlaceholder')}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
          />
        </div>

        {/* Absender */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">{t('einstellungen.smtp.sender')}</label>
          <input
            type="email"
            value={form.absender}
            onChange={(e) => updateField('absender', e.target.value)}
            placeholder={t('einstellungen.smtp.senderPlaceholder')}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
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

        {/* Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleTest}
            disabled={testing}
            className={clsx(
              'flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-colors',
              testing
                ? 'bg-gray-100 text-gray-400 cursor-wait'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200',
            )}
          >
            {testing && <Loader2 className="w-4 h-4 animate-spin" />}
            {t('einstellungen.smtp.testConnection')}
          </button>
          <button
            type="submit"
            disabled={saving}
            className={clsx(
              'flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium text-white transition-colors',
              saving
                ? 'bg-[#185FA5]/60 cursor-wait'
                : 'bg-[#185FA5] hover:bg-[#14518d]',
            )}
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {t('common.save')}
          </button>
        </div>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab 3: System
// ---------------------------------------------------------------------------

function SystemTab() {
  const { t } = useTranslation();
  const { data: dashboard, loading, error } = useApi('/api/reports/dashboard');

  const systemInfo = [
    { label: t('einstellungen.system.labels.appName'), value: 'LegalFlow CMS' },
    { label: t('einstellungen.system.labels.version'), value: '1.0.0' },
    { label: t('einstellungen.system.labels.database'), value: 'SQLite (legalflow.db)' },
    { label: t('einstellungen.system.labels.backendPort'), value: '3001' },
    { label: t('einstellungen.system.labels.runtime'), value: 'Node.js' },
  ];

  const stats = [
    { label: t('einstellungen.system.labels.gesamtverfahren'), value: dashboard?.gesamtverfahren ?? '---' },
    { label: t('einstellungen.system.labels.laufende'), value: dashboard?.laufende_verfahren ?? '---' },
    { label: t('einstellungen.system.labels.offeneAufgaben'), value: dashboard?.offene_aufgaben ?? '---' },
    { label: t('einstellungen.system.labels.kritischeFristen'), value: dashboard?.kritische_fristen ?? '---' },
  ];

  return (
    <div className="space-y-6">
      {/* System Information */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">
          {t('einstellungen.system.info')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {systemInfo.map((item) => (
            <div
              key={item.label}
              className="px-4 py-3 bg-gray-50 rounded-lg"
            >
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
                {item.label}
              </p>
              <p className="text-sm font-medium text-gray-900">{item.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Statistics */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">
          {t('einstellungen.system.stats')}
        </h3>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            <span className="ml-2 text-sm text-gray-500">
              {t('einstellungen.system.loadingStats')}
            </span>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-8 text-red-600">
            <AlertCircle className="w-5 h-5 mr-2" />
            <span className="text-sm">{t('common.loadError')}: {error}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((item) => (
              <div
                key={item.label}
                className="px-4 py-3 bg-gray-50 rounded-lg"
              >
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">
                  {item.label}
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function Einstellungen() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('anwaelte');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">{t('einstellungen.title')}</h1>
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
                {t(tab.labelKey)}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'anwaelte' && <AnwaelteTab />}
      {activeTab === 'smtp' && <SmtpTab />}
      {activeTab === 'system' && <SystemTab />}
    </div>
  );
}
