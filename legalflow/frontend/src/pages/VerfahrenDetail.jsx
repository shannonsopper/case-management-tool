import { useState, useCallback, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  Save,
  X,
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle,
  FileText,
  Upload,
  Download,
  Trash2,
  Mail,
  Gavel,
  CalendarDays,
  ListTodo,
  FolderOpen,
  Calculator,
} from 'lucide-react';
import clsx from 'clsx';
import { format } from 'date-fns';
import { de } from 'date-fns/locale/de';
import { enGB } from 'date-fns/locale/en-GB';
import { useTranslation } from 'react-i18next';

import Badge from '../components/Badge';
import AnwaltAvatar from '../components/AnwaltAvatar';
import FristPill from '../components/FristPill';
import InstanzTimeline from '../components/InstanzTimeline';
import { useApi, apiGet, apiPost, apiPut } from '../hooks/useApi';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function useLocale() {
  const { i18n } = useTranslation();
  return i18n.language?.startsWith('en') ? enGB : de;
}

function useCurrencyLocale() {
  const { i18n } = useTranslation();
  return i18n.language?.startsWith('en') ? 'en-GB' : 'de-DE';
}

function useFormatCurrency() {
  const locale = useCurrencyLocale();
  return (value) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(value || 0);
}

function useFormatDate() {
  const locale = useLocale();
  return (dateStr) => {
    if (!dateStr) return '---';
    try {
      return format(new Date(dateStr), 'dd.MM.yyyy', { locale });
    } catch {
      return dateStr;
    }
  };
}

function useFormatDateTime() {
  const locale = useLocale();
  return (dateStr) => {
    if (!dateStr) return '---';
    try {
      return format(new Date(dateStr), 'dd.MM.yyyy HH:mm', { locale });
    } catch {
      return dateStr;
    }
  };
}

function Spinner({ className }) {
  return <Loader2 className={clsx('animate-spin', className || 'w-5 h-5 text-gray-400')} />;
}

function ErrorMessage({ message, onRetry }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center py-12 text-red-600">
      <AlertCircle className="w-5 h-5 mr-2 flex-shrink-0" />
      <span className="text-sm">{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="ml-3 text-sm underline hover:no-underline">
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}

function EmptyState({ icon: Icon, text }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-gray-400">
      <Icon className="w-8 h-8 mb-2" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab definitions
// ---------------------------------------------------------------------------

const TABS = [
  { key: 'fristen', labelKey: 'tabs.fristen', icon: CalendarDays },
  { key: 'termine', labelKey: 'tabs.termine', icon: Gavel },
  { key: 'aufgaben', labelKey: 'tabs.aufgaben', icon: ListTodo },
  { key: 'dokumente', labelKey: 'tabs.dokumente', icon: FolderOpen },
  { key: 'rvg', labelKey: 'tabs.rvg', icon: Calculator },
  { key: 'email', labelKey: 'tabs.email', icon: Mail },
];

// ---------------------------------------------------------------------------
// Fristen Tab
// ---------------------------------------------------------------------------

function FristenTab({ verfahrenId }) {
  const { t } = useTranslation();
  const { data, loading, error, refetch } = useApi(`/api/fristen?verfahren_id=${verfahrenId}`);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ titel: '', typ: 'frist', faellig_am: '' });
  const [saving, setSaving] = useState(false);

  const fristen = Array.isArray(data) ? data : [];

  const handleToggle = async (frist) => {
    try {
      await apiPut(`/api/fristen/${frist.id}`, { erledigt: !frist.erledigt });
      refetch();
    } catch (err) {
      console.error('Fehler beim Aktualisieren:', err);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/api/fristen', { ...formData, verfahren_id: verfahrenId });
      setFormData({ titel: '', typ: 'frist', faellig_am: '' });
      setShowForm(false);
      refetch();
    } catch (err) {
      console.error('Fehler beim Erstellen:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error) return <ErrorMessage message={error} onRetry={refetch} />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium text-gray-500">{t('fristen.count', { count: fristen.length })}</h3>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-[#185FA5] rounded-lg hover:bg-[#14518d] transition-colors"
        >
          <Plus className="w-4 h-4" />
          {t('fristen.newFrist')}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-gray-50 rounded-lg p-4 border border-gray-200 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder={t('fristen.fields.titel')}
              required
              value={formData.titel}
              onChange={(e) => setFormData((f) => ({ ...f, titel: e.target.value }))}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            />
            <select
              value={formData.typ}
              onChange={(e) => setFormData((f) => ({ ...f, typ: e.target.value }))}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            >
              <option value="frist">{t('fristen.typen.frist')}</option>
              <option value="vorfrist">{t('fristen.typen.vorfrist')}</option>
              <option value="wiedervorlage">{t('fristen.typen.wiedervorlage')}</option>
              <option value="notfrist">{t('fristen.typen.notfrist')}</option>
            </select>
            <input
              type="date"
              required
              value={formData.faellig_am}
              onChange={(e) => setFormData((f) => ({ ...f, faellig_am: e.target.value }))}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-[#185FA5] rounded-lg hover:bg-[#14518d] disabled:opacity-50 transition-colors"
            >
              {saving ? <Spinner className="w-4 h-4 text-white" /> : <Save className="w-4 h-4" />}
              {t('common.save')}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 transition-colors"
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      {fristen.length === 0 ? (
        <EmptyState icon={CalendarDays} text={t('fristen.emptyState')} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('fristen.fields.titel')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('fristen.fields.typ')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('fristen.fields.faelligAm')}</th>
                <th className="text-center px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('common.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {fristen.map((f) => (
                <tr key={f.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-2.5 font-medium text-gray-900">{f.titel}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant={f.typ}>{f.typ}</Badge>
                  </td>
                  <td className="px-4 py-2.5">
                    <FristPill datum={f.faellig_am} erledigt={f.erledigt} />
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <button
                      onClick={() => handleToggle(f)}
                      className={clsx(
                        'w-5 h-5 rounded border-2 flex items-center justify-center transition-colors',
                        f.erledigt
                          ? 'bg-[#3B6D11] border-[#3B6D11] text-white'
                          : 'border-gray-300 hover:border-[#185FA5]',
                      )}
                    >
                      {f.erledigt && <CheckCircle className="w-3.5 h-3.5" />}
                    </button>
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
// Termine Tab
// ---------------------------------------------------------------------------

function TermineTab({ verfahrenId }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  const { data, loading, error, refetch } = useApi(`/api/termine?verfahren_id=${verfahrenId}`);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ titel: '', typ: 'verhandlung', datum: '', uhrzeit: '', ort: '' });
  const [saving, setSaving] = useState(false);

  const termine = Array.isArray(data) ? data : [];

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        ...formData,
        verfahren_id: verfahrenId,
        datum: formData.datum && formData.uhrzeit
          ? `${formData.datum}T${formData.uhrzeit}`
          : formData.datum,
      };
      delete body.uhrzeit;
      await apiPost('/api/termine', body);
      setFormData({ titel: '', typ: 'verhandlung', datum: '', uhrzeit: '', ort: '' });
      setShowForm(false);
      refetch();
    } catch (err) {
      console.error('Fehler beim Erstellen:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error) return <ErrorMessage message={error} onRetry={refetch} />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium text-gray-500">{t('termine.count', { count: termine.length })}</h3>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-[#185FA5] rounded-lg hover:bg-[#14518d] transition-colors"
        >
          <Plus className="w-4 h-4" />
          {t('termine.newTermin')}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-gray-50 rounded-lg p-4 border border-gray-200 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder={t('termine.fields.titel')}
              required
              value={formData.titel}
              onChange={(e) => setFormData((f) => ({ ...f, titel: e.target.value }))}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            />
            <select
              value={formData.typ}
              onChange={(e) => setFormData((f) => ({ ...f, typ: e.target.value }))}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            >
              <option value="verhandlung">{t('termine.typen.verhandlung')}</option>
              <option value="guetetermin">{t('termine.typen.guetetermin')}</option>
              <option value="verkuendung">{t('termine.typen.verkuendung')}</option>
              <option value="besprechung">{t('termine.typen.besprechung')}</option>
              <option value="ortstermin">{t('termine.typen.ortstermin')}</option>
            </select>
            <input
              type="date"
              required
              value={formData.datum}
              onChange={(e) => setFormData((f) => ({ ...f, datum: e.target.value }))}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            />
            <input
              type="time"
              value={formData.uhrzeit}
              onChange={(e) => setFormData((f) => ({ ...f, uhrzeit: e.target.value }))}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            />
            <input
              type="text"
              placeholder={t('termine.fields.ort')}
              value={formData.ort}
              onChange={(e) => setFormData((f) => ({ ...f, ort: e.target.value }))}
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-[#185FA5] rounded-lg hover:bg-[#14518d] disabled:opacity-50 transition-colors"
            >
              {saving ? <Spinner className="w-4 h-4 text-white" /> : <Save className="w-4 h-4" />}
              {t('common.save')}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 transition-colors"
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      {termine.length === 0 ? (
        <EmptyState icon={Gavel} text={t('termine.emptyState')} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('termine.fields.titel')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('termine.fields.typ')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('termine.fields.datumUhrzeit')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('termine.fields.ort')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {termine.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-2.5 font-medium text-gray-900">{t.titel}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant={t.typ}>{t.typ}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-gray-700">{formatDateTime(t.datum)}</td>
                  <td className="px-4 py-2.5 text-gray-700">{t.ort || '---'}</td>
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
// Aufgaben Tab
// ---------------------------------------------------------------------------

function AufgabenTab({ verfahrenId }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const { data, loading, error, refetch } = useApi(`/api/aufgaben?verfahren_id=${verfahrenId}`);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    titel: '',
    typ: 'aufgabe',
    prioritaet: 'normal',
    faellig_am: '',
  });
  const [saving, setSaving] = useState(false);

  const aufgaben = Array.isArray(data) ? data : [];

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPost('/api/aufgaben', { ...formData, verfahren_id: verfahrenId });
      setFormData({ titel: '', typ: 'aufgabe', prioritaet: 'normal', faellig_am: '' });
      setShowForm(false);
      refetch();
    } catch (err) {
      console.error('Fehler beim Erstellen:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error) return <ErrorMessage message={error} onRetry={refetch} />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium text-gray-500">{aufgaben.length} {t('aufgaben.title')}</h3>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-[#185FA5] rounded-lg hover:bg-[#14518d] transition-colors"
        >
          <Plus className="w-4 h-4" />
          {t('aufgaben.newAufgabe')}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-gray-50 rounded-lg p-4 border border-gray-200 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              placeholder={t('aufgaben.fields.titel')}
              required
              value={formData.titel}
              onChange={(e) => setFormData((f) => ({ ...f, titel: e.target.value }))}
              className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            />
            <select
              value={formData.typ}
              onChange={(e) => setFormData((f) => ({ ...f, typ: e.target.value }))}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            >
              <option value="aufgabe">{t('aufgaben.typen.aufgabe')}</option>
              <option value="schriftsatz">{t('aufgaben.typen.schriftsatz')}</option>
              <option value="recherche">{t('aufgaben.typen.recherche')}</option>
              <option value="telefonat">{t('aufgaben.typen.telefonat')}</option>
            </select>
            <select
              value={formData.prioritaet}
              onChange={(e) => setFormData((f) => ({ ...f, prioritaet: e.target.value }))}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            >
              <option value="niedrig">{t('priority.niedrig')}</option>
              <option value="normal">{t('priority.normal')}</option>
              <option value="hoch">{t('priority.hoch')}</option>
              <option value="kritisch">{t('priority.kritisch')}</option>
            </select>
            <input
              type="date"
              value={formData.faellig_am}
              onChange={(e) => setFormData((f) => ({ ...f, faellig_am: e.target.value }))}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-[#185FA5] rounded-lg hover:bg-[#14518d] disabled:opacity-50 transition-colors"
            >
              {saving ? <Spinner className="w-4 h-4 text-white" /> : <Save className="w-4 h-4" />}
              {t('common.save')}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 transition-colors"
            >
              {t('common.cancel')}
            </button>
          </div>
        </form>
      )}

      {aufgaben.length === 0 ? (
        <EmptyState icon={ListTodo} text={t('aufgaben.emptyState')} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('aufgaben.fields.titel')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('aufgaben.fields.typ')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('common.status')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('priority.label')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('aufgaben.fields.faelligAm')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('aufgaben.fields.anwalt')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {aufgaben.map((a) => (
                <tr key={a.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-2.5 font-medium text-gray-900">{a.titel}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant={a.typ}>{a.typ}</Badge>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant={a.status}>{a.status}</Badge>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant={a.prioritaet}>{a.prioritaet}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-gray-700">{formatDate(a.faellig_am)}</td>
                  <td className="px-4 py-2.5">
                    {a.anwalt_kuerzel ? (
                      <div className="flex items-center gap-2">
                        <AnwaltAvatar kuerzel={a.anwalt_kuerzel} name={a.anwalt_name} farbe={a.anwalt_farbe} size="sm" />
                        <span className="text-gray-700">{a.anwalt_name}</span>
                      </div>
                    ) : (
                      <span className="text-gray-400">---</span>
                    )}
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
// Dokumente Tab
// ---------------------------------------------------------------------------

function DokumenteTab({ verfahrenId }) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const { data, loading, error, refetch } = useApi(`/api/dokumente?verfahren_id=${verfahrenId}`);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const dokumente = Array.isArray(data) ? data : [];

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('verfahren_id', verfahrenId);

      const res = await fetch('/api/dokumente/upload', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      refetch();
    } catch (err) {
      console.error('Fehler beim Upload:', err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  function formatFileSize(bytes) {
    if (!bytes) return '---';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error) return <ErrorMessage message={error} onRetry={refetch} />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium text-gray-500">{t('dokumente.count', { count: dokumente.length })}</h3>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleUpload}
            className="hidden"
            id="doc-upload"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-[#185FA5] rounded-lg hover:bg-[#14518d] disabled:opacity-50 transition-colors"
          >
            {uploading ? <Spinner className="w-4 h-4 text-white" /> : <Upload className="w-4 h-4" />}
            {t('common.upload')}
          </button>
        </div>
      </div>

      {dokumente.length === 0 ? (
        <EmptyState icon={FolderOpen} text={t('dokumente.noDocs')} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('common.name')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('common.type')}</th>
                <th className="text-right px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('common.size')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('dokumente.table.hochgeladen')}</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {dokumente.map((d) => (
                <tr key={d.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="font-medium text-gray-900 truncate">{d.name || d.dateiname}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-gray-600">{d.typ || d.mime_type || '---'}</td>
                  <td className="px-4 py-2.5 text-right text-gray-600">{formatFileSize(d.size || d.groesse)}</td>
                  <td className="px-4 py-2.5 text-gray-600">{formatDate(d.created_at || d.hochgeladen_am)}</td>
                  <td className="px-4 py-2.5">
                    <a
                      href={d.download_url || `/api/dokumente/${d.id}/download`}
                      className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-[#185FA5] transition-colors inline-flex"
                      title={t('common.download')}
                    >
                      <Download className="w-4 h-4" />
                    </a>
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
// RVG Tab
// ---------------------------------------------------------------------------

function RVGTab({ verfahrenId }) {
  const { t } = useTranslation();
  const formatCurrency = useFormatCurrency();
  const { data, loading, error, refetch } = useApi(`/api/rvg/positionen/${verfahrenId}`);

  const positionen = Array.isArray(data?.positionen || data) ? (data?.positionen || data) : [];
  const summen = data?.summen || null;

  // Compute sums from positionen if summen block not provided
  const netto = summen?.netto ?? positionen.reduce((acc, p) => acc + (p.netto || 0), 0);
  const ust = summen?.ust ?? netto * 0.19;
  const brutto = summen?.brutto ?? netto + ust;

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error) return <ErrorMessage message={error} onRetry={refetch} />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-medium text-gray-500">{positionen.length} Positionen</h3>
        <Link
          to="/rvg"
          className="text-sm text-[#185FA5] hover:underline font-medium"
        >
          {t('rvg.openRvg')}
        </Link>
      </div>

      {positionen.length === 0 ? (
        <EmptyState icon={Calculator} text={t('rvg.emptyRvgPositionen')} />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('rvg.table.vvNr')}</th>
                  <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('rvg.table.bezeichnung')}</th>
                  <th className="text-right px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('rvg.table.satz')}</th>
                  <th className="text-right px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('rvg.table.gebuehrenwert')}</th>
                  <th className="text-right px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('rvg.table.netto')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {positionen.map((p, idx) => (
                  <tr key={p.id || idx} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-gray-900">{p.vv_nr || '---'}</td>
                    <td className="px-4 py-2.5 text-gray-900">{p.bezeichnung}</td>
                    <td className="px-4 py-2.5 text-right text-gray-700">{p.satz != null ? `${p.satz}` : '---'}</td>
                    <td className="px-4 py-2.5 text-right text-gray-700">{formatCurrency(p.gebuehrenwert)}</td>
                    <td className="px-4 py-2.5 text-right font-medium text-gray-900">{formatCurrency(p.netto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summenblock */}
          <div className="bg-gray-50 rounded-lg border border-gray-200 p-4 max-w-xs ml-auto">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">{t('rvg.sums.netto')}</span>
                <span className="font-medium text-gray-900">{formatCurrency(netto)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{t('rvg.sums.ust')}</span>
                <span className="font-medium text-gray-900">{formatCurrency(ust)}</span>
              </div>
              <div className="border-t border-gray-300 pt-2 flex justify-between">
                <span className="font-semibold text-gray-900">{t('rvg.sums.brutto')}</span>
                <span className="font-bold text-gray-900">{formatCurrency(brutto)}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// E-Mail Tab
// ---------------------------------------------------------------------------

function EmailTab({ verfahrenId }) {
  const { t } = useTranslation();
  const formatDateTime = useFormatDateTime();
  const { data, loading, error, refetch } = useApi(`/api/email/log?verfahren_id=${verfahrenId}`);

  const emails = Array.isArray(data) ? data : [];

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;
  if (error) return <ErrorMessage message={error} onRetry={refetch} />;

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-gray-500">{t('email.detailCount', { count: emails.length })}</h3>

      {emails.length === 0 ? (
        <EmptyState icon={Mail} text={t('email.emptyState')} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('email.table.datum')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('email.table.empfaenger')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('email.table.betreff')}</th>
                <th className="text-left px-4 py-2.5 font-medium text-gray-500 text-xs uppercase tracking-wide">{t('email.table.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {emails.map((e) => (
                <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-2.5 text-gray-700 whitespace-nowrap">{formatDateTime(e.datum || e.created_at)}</td>
                  <td className="px-4 py-2.5 text-gray-700">{e.empfaenger}</td>
                  <td className="px-4 py-2.5 font-medium text-gray-900">{e.betreff}</td>
                  <td className="px-4 py-2.5">
                    <Badge variant={e.status}>{e.status}</Badge>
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
// Main Component
// ---------------------------------------------------------------------------

export default function VerfahrenDetail() {
  const { t } = useTranslation();
  const formatCurrency = useFormatCurrency();
  const { id } = useParams();
  const { data: verfahren, loading, error, refetch } = useApi(`/api/verfahren/${id}`);

  const [activeTab, setActiveTab] = useState('fristen');
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [saving, setSaving] = useState(false);

  // Sync edit data when verfahren loads
  useEffect(() => {
    if (verfahren) {
      setEditData({
        beschreibung: verfahren.beschreibung || '',
        streitwert: verfahren.streitwert || '',
        forderungsart: verfahren.forderungsart || '',
        status: verfahren.status || '',
        prioritaet: verfahren.prioritaet || '',
      });
    }
  }, [verfahren]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiPut(`/api/verfahren/${id}`, editData);
      setEditing(false);
      refetch();
    } catch (err) {
      console.error('Fehler beim Speichern:', err);
    } finally {
      setSaving(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Loading / Error
  // ---------------------------------------------------------------------------

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Spinner className="w-8 h-8 text-gray-400" />
      </div>
    );
  }

  if (error || !verfahren) {
    return (
      <div className="space-y-4">
        <Link to="/verfahren" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          {t('common.backToList')}
        </Link>
        <ErrorMessage message={error || t('verfahren.notFound')} onRetry={refetch} />
      </div>
    );
  }

  const v = verfahren;

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------------- */}
      {/* Header                                                              */}
      {/* ------------------------------------------------------------------- */}
      <div>
        <Link
          to="/verfahren"
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('common.backToList')}
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-gray-900 font-mono">
                {v.az_intern}
              </h1>
              <Badge variant={v.status?.toLowerCase()} />
              {v.prioritaet && (
                <Badge variant={v.prioritaet?.toLowerCase()} />
              )}
            </div>
            {editing ? (
              <input
                type="text"
                value={editData.beschreibung}
                onChange={(e) => setEditData((d) => ({ ...d, beschreibung: e.target.value }))}
                className="mt-2 w-full px-3 py-1.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
                placeholder={t('common.description')}
              />
            ) : (
              v.beschreibung && (
                <p className="text-gray-600 mt-1">{v.beschreibung}</p>
              )
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {editing ? (
              <>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#185FA5] rounded-lg hover:bg-[#14518d] disabled:opacity-50 transition-colors"
                >
                  {saving ? <Spinner className="w-4 h-4 text-white" /> : <Save className="w-4 h-4" />}
                  {t('common.save')}
                </button>
                <button
                  onClick={() => setEditing(false)}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <X className="w-4 h-4" />
                  {t('common.cancel')}
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Edit3 className="w-4 h-4" />
                {t('common.edit')}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------- */}
      {/* Info Cards Row                                                      */}
      {/* ------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Mandant Card */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
            {t('verfahren.table.mandant')}
          </h3>
          <p className="font-semibold text-gray-900">{v.mandant_name || '---'}</p>
          {v.mandant_strasse && (
            <p className="text-sm text-gray-600 mt-1">{v.mandant_strasse}</p>
          )}
          {(v.mandant_plz || v.mandant_ort) && (
            <p className="text-sm text-gray-600">
              {v.mandant_plz} {v.mandant_ort}
            </p>
          )}
          {v.mandant_email && (
            <p className="text-sm text-[#185FA5] mt-2">{v.mandant_email}</p>
          )}
          {v.mandant_telefon && (
            <p className="text-sm text-gray-600">{v.mandant_telefon}</p>
          )}
        </div>

        {/* Gegner Card */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
            {t('verfahren.table.gegner')}
          </h3>
          <p className="font-semibold text-gray-900">{v.gegner_name || '---'}</p>
          {v.gegner_strasse && (
            <p className="text-sm text-gray-600 mt-1">{v.gegner_strasse}</p>
          )}
          {(v.gegner_plz || v.gegner_ort) && (
            <p className="text-sm text-gray-600">
              {v.gegner_plz} {v.gegner_ort}
            </p>
          )}
          {v.anwalt_gegner && (
            <p className="text-sm text-gray-600 mt-2">
              <span className="text-gray-400">{t('verfahren.fields.raGegner')}</span> {v.anwalt_gegner}
            </p>
          )}
        </div>

        {/* Verfahren Card */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-3">
            {t('verfahren.titleSingular')}
          </h3>
          <div className="space-y-2">
            <div>
              <span className="text-sm text-gray-400">{t('verfahren.table.streitwert')}</span>
              {editing ? (
                <input
                  type="number"
                  step="0.01"
                  value={editData.streitwert}
                  onChange={(e) => setEditData((d) => ({ ...d, streitwert: e.target.value }))}
                  className="block w-full mt-0.5 px-2 py-1 rounded border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
                />
              ) : (
                <p className="font-semibold text-gray-900">{formatCurrency(v.streitwert)}</p>
              )}
            </div>
            <div>
              <span className="text-sm text-gray-400">{t('verfahren.fields.forderungsart')}</span>
              {editing ? (
                <input
                  type="text"
                  value={editData.forderungsart}
                  onChange={(e) => setEditData((d) => ({ ...d, forderungsart: e.target.value }))}
                  className="block w-full mt-0.5 px-2 py-1 rounded border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
                />
              ) : (
                <p className="text-sm text-gray-900">{v.forderungsart || '---'}</p>
              )}
            </div>
            {v.ist_pkh && (
              <div>
                <Badge variant="hoch">PKH</Badge>
              </div>
            )}
            {v.anwalt_kuerzel && (
              <div className="flex items-center gap-2 pt-1">
                <AnwaltAvatar
                  kuerzel={v.anwalt_kuerzel}
                  name={v.anwalt_name}
                  farbe={v.anwalt_farbe}
                  size="sm"
                />
                <span className="text-sm font-medium text-gray-900">{v.anwalt_name}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------------- */}
      {/* Instanz Timeline                                                    */}
      {/* ------------------------------------------------------------------- */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wide">
            {t('instanz.label')}
          </h3>
          <button
            onClick={async () => {
              try {
                await apiPost('/api/instanzen', { verfahren_id: id });
                refetch();
              } catch (err) {
                console.error('Fehler:', err);
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[#185FA5] border border-[#185FA5]/30 rounded-lg hover:bg-[#E6F1FB] transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t('instanz.newInstanz')}
          </button>
        </div>
        <InstanzTimeline instanzen={v.instanzen || []} />
      </div>

      {/* ------------------------------------------------------------------- */}
      {/* Tabbed Content                                                      */}
      {/* ------------------------------------------------------------------- */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Tab Headers */}
        <div className="border-b border-gray-200 overflow-x-auto">
          <nav className="flex -mb-px" aria-label="Tabs">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={clsx(
                    'flex items-center gap-1.5 px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                    isActive
                      ? 'border-[#185FA5] text-[#185FA5]'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300',
                  )}
                >
                  <TabIcon className="w-4 h-4" />
                  {t(tab.labelKey)}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-5">
          {activeTab === 'fristen' && <FristenTab verfahrenId={id} />}
          {activeTab === 'termine' && <TermineTab verfahrenId={id} />}
          {activeTab === 'aufgaben' && <AufgabenTab verfahrenId={id} />}
          {activeTab === 'dokumente' && <DokumenteTab verfahrenId={id} />}
          {activeTab === 'rvg' && <RVGTab verfahrenId={id} />}
          {activeTab === 'email' && <EmailTab verfahrenId={id} />}
        </div>
      </div>
    </div>
  );
}
