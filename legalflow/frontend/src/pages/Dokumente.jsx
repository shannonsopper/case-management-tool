import { useState, useCallback, useRef } from 'react';
import {
  Upload,
  FileText,
  File,
  Download,
  Trash2,
  Grid2X2,
  List,
  X,
  Loader2,
  AlertCircle,
  Search,
  CheckCircle,
} from 'lucide-react';
import clsx from 'clsx';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

import Badge from '../components/Badge';
import { useApi, apiDelete } from '../hooks/useApi';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatFileSize(bytes) {
  if (!bytes) return '\u2013';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function formatDate(dateStr) {
  if (!dateStr) return '\u2013';
  try {
    return format(new Date(dateStr), 'dd.MM.yyyy HH:mm', { locale: de });
  } catch {
    return dateStr;
  }
}

function getFileIcon(dateiname) {
  if (!dateiname) return File;
  const ext = dateiname.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return FileText;
  return File;
}

const DOK_TYPEN = [
  { value: '', label: 'Alle Typen' },
  { value: 'klageschrift', label: 'Klageschrift' },
  { value: 'schriftsatz', label: 'Schriftsatz' },
  { value: 'urteil', label: 'Urteil' },
  { value: 'beschluss', label: 'Beschluss' },
  { value: 'gutachten', label: 'Gutachten' },
  { value: 'vertrag', label: 'Vertrag' },
  { value: 'korrespondenz', label: 'Korrespondenz' },
  { value: 'vollmacht', label: 'Vollmacht' },
  { value: 'rechnung', label: 'Rechnung' },
  { value: 'sonstiges', label: 'Sonstiges' },
];

// ---------------------------------------------------------------------------
// Upload Modal
// ---------------------------------------------------------------------------

function UploadModal({ open, onClose, verfahrenList, onSuccess }) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [verfahrenId, setVerfahrenId] = useState('');
  const [typ, setTyp] = useState('');
  const [notizen, setNotizen] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const resetForm = () => {
    setSelectedFiles([]);
    setVerfahrenId('');
    setTyp('');
    setNotizen('');
    setError(null);
    setUploadSuccess(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    setSelectedFiles(files);
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOver(false);
  }, []);

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles(files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0 || !verfahrenId) return;

    setUploading(true);
    setError(null);

    try {
      for (const file of selectedFiles) {
        const formData = new FormData();
        formData.append('datei', file);
        formData.append('verfahren_id', verfahrenId);
        if (typ) formData.append('typ', typ);
        if (notizen) formData.append('notizen', notizen);

        const res = await fetch('/api/dokumente/upload', {
          method: 'POST',
          body: formData,
        });
        if (!res.ok) throw new Error(`Upload fehlgeschlagen (HTTP ${res.status})`);
      }
      setUploadSuccess(true);
      setTimeout(() => {
        handleClose();
        if (onSuccess) onSuccess();
      }, 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-40 transition-opacity"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="bg-white rounded-xl shadow-2xl w-full max-w-lg"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">Dokument hochladen</h2>
            <button
              onClick={handleClose}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {uploadSuccess ? (
              <div className="flex flex-col items-center py-8 text-green-600">
                <CheckCircle className="w-12 h-12 mb-3" />
                <p className="text-sm font-medium">Upload erfolgreich!</p>
              </div>
            ) : (
              <>
                {/* Drop Zone */}
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={clsx(
                    'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors',
                    dragOver
                      ? 'border-[#185FA5] bg-[#E6F1FB]'
                      : 'border-gray-300 hover:border-gray-400',
                  )}
                >
                  <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                  {selectedFiles.length > 0 ? (
                    <div className="space-y-1">
                      {selectedFiles.map((f, i) => (
                        <p key={i} className="text-sm text-gray-700 font-medium">
                          {f.name} ({formatFileSize(f.size)})
                        </p>
                      ))}
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-gray-600 font-medium">
                        Dateien hierher ziehen
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        oder klicken zum Durchsuchen
                      </p>
                    </>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>

                {/* Verfahren */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                    Verfahren *
                  </label>
                  <select
                    value={verfahrenId}
                    onChange={(e) => setVerfahrenId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
                    required
                  >
                    <option value="">-- Verfahren waehlen --</option>
                    {(verfahrenList || []).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.az_intern} - {v.mandant_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Dokument-Typ */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                    Dokument-Typ
                  </label>
                  <select
                    value={typ}
                    onChange={(e) => setTyp(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5]"
                  >
                    <option value="">-- Typ waehlen --</option>
                    {DOK_TYPEN.filter((t) => t.value).map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Notizen */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                    Notizen
                  </label>
                  <textarea
                    value={notizen}
                    onChange={(e) => setNotizen(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] resize-none"
                    placeholder="Optionale Anmerkungen..."
                  />
                </div>

                {/* Error */}
                {error && (
                  <div className="flex items-center gap-2 text-red-600 text-sm">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    {error}
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={uploading || selectedFiles.length === 0 || !verfahrenId}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#185FA5] text-white text-sm font-medium rounded-lg hover:bg-[#14518d] transition-colors disabled:opacity-50"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Wird hochgeladen...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      Hochladen
                    </>
                  )}
                </button>
              </>
            )}
          </form>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Grid View Card
// ---------------------------------------------------------------------------

function DokumentCard({ dok, onDelete }) {
  const Icon = getFileIcon(dok.dateiname || dok.originaldateiname);

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow group">
      <div className="flex items-start justify-between mb-3">
        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5 text-gray-500" />
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <a
            href={`/api/dokumente/${dok.id}/download`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-[#185FA5] transition-colors"
            title="Herunterladen"
          >
            <Download className="w-4 h-4" />
          </a>
          <button
            onClick={() => onDelete(dok)}
            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
            title="Loeschen"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <h4 className="text-sm font-medium text-gray-900 truncate mb-1">
        {dok.dateiname || dok.originaldateiname || 'Unbenannt'}
      </h4>

      {dok.typ && (
        <Badge variant="default" className="mb-2">
          {DOK_TYPEN.find((t) => t.value === dok.typ)?.label || dok.typ}
        </Badge>
      )}

      <div className="space-y-1 mt-2">
        {dok.az_intern && (
          <p className="text-xs text-gray-500 font-mono">{dok.az_intern}</p>
        )}
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>{formatDate(dok.erstellt_am)}</span>
          <span>{formatFileSize(dok.groesse)}</span>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export default function Dokumente() {
  const [view, setView] = useState('grid');
  const [showUpload, setShowUpload] = useState(false);
  const [verfahrenFilter, setVerfahrenFilter] = useState('');
  const [typFilter, setTypFilter] = useState('');

  // Build query params
  const buildUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (verfahrenFilter) params.set('verfahren_id', verfahrenFilter);
    if (typFilter) params.set('typ', typFilter);
    const qs = params.toString();
    return `/api/dokumente${qs ? `?${qs}` : ''}`;
  }, [verfahrenFilter, typFilter]);

  const { data: dokumente, loading, error, refetch } = useApi(buildUrl());
  const { data: verfahren } = useApi('/api/verfahren');

  const list = Array.isArray(dokumente) ? dokumente : [];
  const verfahrenList = Array.isArray(verfahren) ? verfahren : [];

  const handleDelete = async (dok) => {
    const confirmed = window.confirm(
      `Dokument "${dok.dateiname || dok.originaldateiname}" wirklich loeschen?`,
    );
    if (!confirmed) return;

    try {
      await apiDelete(`/api/dokumente/${dok.id}`);
      refetch();
    } catch {
      // error silently handled
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold text-gray-900">Dokumente</h1>

            {/* View Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-0.5">
              <button
                onClick={() => setView('grid')}
                className={clsx(
                  'p-1.5 rounded-md transition-colors',
                  view === 'grid'
                    ? 'bg-white shadow-sm text-[#185FA5]'
                    : 'text-gray-400 hover:text-gray-600',
                )}
                title="Kachelansicht"
              >
                <Grid2X2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setView('list')}
                className={clsx(
                  'p-1.5 rounded-md transition-colors',
                  view === 'list'
                    ? 'bg-white shadow-sm text-[#185FA5]'
                    : 'text-gray-400 hover:text-gray-600',
                )}
                title="Listenansicht"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Verfahren Filter */}
            <select
              value={verfahrenFilter}
              onChange={(e) => setVerfahrenFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors min-w-[160px]"
            >
              <option value="">Alle Verfahren</option>
              {verfahrenList.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.az_intern}
                </option>
              ))}
            </select>

            {/* Typ Filter */}
            <select
              value={typFilter}
              onChange={(e) => setTypFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors min-w-[140px]"
            >
              {DOK_TYPEN.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>

            {/* Upload Button */}
            <button
              onClick={() => setShowUpload(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#185FA5] text-white text-sm font-medium rounded-lg hover:bg-[#14518d] transition-colors"
            >
              <Upload className="w-4 h-4" />
              Hochladen
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          <span className="ml-2 text-sm text-gray-500">Dokumente werden geladen...</span>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center py-16 text-red-600">
          <AlertCircle className="w-5 h-5 mr-2" />
          <span className="text-sm">Fehler beim Laden: {error}</span>
          <button onClick={refetch} className="ml-3 text-sm underline hover:no-underline">
            Erneut versuchen
          </button>
        </div>
      ) : list.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center py-20 text-gray-400">
          <FileText className="w-12 h-12 mb-3" />
          <p className="text-sm font-medium">Keine Dokumente gefunden</p>
          <p className="text-xs mt-1">Laden Sie ein Dokument hoch, um zu beginnen</p>
        </div>
      ) : view === 'grid' ? (
        /* ----------------------------------------------------------------- */
        /* Grid View                                                         */
        /* ----------------------------------------------------------------- */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {list.map((dok) => (
            <DokumentCard key={dok.id} dok={dok} onDelete={handleDelete} />
          ))}
        </div>
      ) : (
        /* ----------------------------------------------------------------- */
        /* List View                                                         */
        /* ----------------------------------------------------------------- */
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Dateiname
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Verfahren
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Typ
                  </th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Groesse
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Hochgeladen am
                  </th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 text-xs uppercase tracking-wide">
                    Aktionen
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {list.map((dok) => {
                  const Icon = getFileIcon(dok.dateiname || dok.originaldateiname);
                  return (
                    <tr key={dok.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <span className="text-gray-900 font-medium truncate max-w-[250px]">
                            {dok.dateiname || dok.originaldateiname || 'Unbenannt'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-gray-600">
                          {dok.az_intern || '---'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {dok.typ ? (
                          <Badge variant="default">
                            {DOK_TYPEN.find((t) => t.value === dok.typ)?.label || dok.typ}
                          </Badge>
                        ) : (
                          <span className="text-gray-400">---</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-600 whitespace-nowrap">
                        {formatFileSize(dok.groesse)}
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        {formatDate(dok.erstellt_am)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <a
                            href={`/api/dokumente/${dok.id}/download`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-[#185FA5] transition-colors"
                            title="Herunterladen"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => handleDelete(dok)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                            title="Loeschen"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      <UploadModal
        open={showUpload}
        onClose={() => setShowUpload(false)}
        verfahrenList={verfahrenList}
        onSuccess={refetch}
      />
    </div>
  );
}
