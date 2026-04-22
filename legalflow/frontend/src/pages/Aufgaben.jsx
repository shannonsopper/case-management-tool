import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import {
  Plus,
  X,
  Filter,
  Loader2,
  AlertCircle,
  Calendar,
  ListTodo,
} from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

import Badge from '../components/Badge';
import AnwaltAvatar from '../components/AnwaltAvatar';
import FristPill from '../components/FristPill';
import { useApi, apiPost, apiPut } from '../hooks/useApi';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const COLUMNS = [
  { id: 'offen', titleKey: 'aufgaben.columns.offen', color: 'bg-gray-50', headerColor: 'bg-gray-200' },
  { id: 'in_bearbeitung', titleKey: 'aufgaben.columns.in_bearbeitung', color: 'bg-blue-50', headerColor: 'bg-blue-200' },
  { id: 'warten_gericht', titleKey: 'aufgaben.columns.warten_gericht', color: 'bg-orange-50', headerColor: 'bg-orange-200' },
  { id: 'zur_pruefung', titleKey: 'aufgaben.columns.zur_pruefung', color: 'bg-yellow-50', headerColor: 'bg-yellow-200' },
  { id: 'erledigt', titleKey: 'aufgaben.columns.erledigt', color: 'bg-green-50', headerColor: 'bg-green-200' },
];

const TYPEN = [
  { value: 'schriftsatz', labelKey: 'aufgaben.typen.schriftsatz' },
  { value: 'frist', labelKey: 'aufgaben.typen.frist' },
  { value: 'gericht', labelKey: 'aufgaben.typen.gericht' },
  { value: 'rvg', labelKey: 'aufgaben.typen.rvg' },
  { value: 'pruefung', labelKey: 'aufgaben.typen.pruefung' },
  { value: 'mandant', labelKey: 'aufgaben.typen.mandant' },
  { value: 'allgemein', labelKey: 'aufgaben.typen.allgemein' },
];

const PRIORITAETEN = [
  { value: 'niedrig', labelKey: 'priority.niedrig' },
  { value: 'normal', labelKey: 'priority.normal' },
  { value: 'hoch', labelKey: 'priority.hoch' },
  { value: 'kritisch', labelKey: 'priority.kritisch' },
];

// ---------------------------------------------------------------------------
// TaskCard (inline component)
// ---------------------------------------------------------------------------

function TaskCard({ task }) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2">
      {/* Title */}
      <p className="text-sm font-medium text-gray-900 line-clamp-2">
        {task.titel}
      </p>

      {/* Verfahren link */}
      {task.verfahren_az_intern && task.verfahren_id && (
        <Link
          to={`/verfahren/${task.verfahren_id}`}
          className="text-xs text-gray-500 hover:text-[#185FA5] font-mono transition-colors"
          onClick={(e) => e.stopPropagation()}
        >
          {t('verfahren.table.az')} {task.verfahren_az_intern}
        </Link>
      )}

      {/* Anwalt, Priority, Typ row */}
      <div className="flex items-center gap-2 flex-wrap">
        {task.anwalt_kuerzel && (
          <AnwaltAvatar
            kuerzel={task.anwalt_kuerzel}
            name={task.anwalt_name}
            farbe={task.anwalt_farbe}
            size="sm"
          />
        )}
        {task.prioritaet && (
          <Badge variant={task.prioritaet}>{task.prioritaet}</Badge>
        )}
        {task.typ && (
          <Badge variant="default">{task.typ}</Badge>
        )}
      </div>

      {/* Due date */}
      {task.faellig_am && (
        <div className="pt-0.5">
          <FristPill datum={task.faellig_am} erledigt={task.status === 'erledigt'} />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// New Task Modal
// ---------------------------------------------------------------------------

function NewTaskModal({ open, onClose, anwaelte, onCreated }) {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    titel: '',
    beschreibung: '',
    typ: 'allgemein',
    prioritaet: 'normal',
    anwalt_id: '',
    verfahren_id: '',
    faellig_am: '',
    status: 'offen',
  });

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titel.trim()) return;

    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        ...form,
        anwalt_id: form.anwalt_id ? Number(form.anwalt_id) : null,
        verfahren_id: form.verfahren_id ? Number(form.verfahren_id) : null,
        faellig_am: form.faellig_am || null,
      };
      await apiPost('/api/aufgaben', payload);
      onCreated();
      onClose();
      setForm({
        titel: '',
        beschreibung: '',
        typ: 'allgemein',
        prioritaet: 'normal',
        anwalt_id: '',
        verfahren_id: '',
        faellig_am: '',
        status: 'offen',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 z-40"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">{t('aufgaben.newAufgabe')}</h2>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Body */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}

            {/* Titel */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('aufgaben.fields.titel')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.titel}
                onChange={(e) => updateField('titel', e.target.value)}
                placeholder={t('aufgaben.fields.titelPlaceholder')}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
              />
            </div>

            {/* Beschreibung */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('aufgaben.fields.beschreibung')}
              </label>
              <textarea
                value={form.beschreibung}
                onChange={(e) => updateField('beschreibung', e.target.value)}
                placeholder={t('aufgaben.fields.beschreibungPlaceholder')}
                rows={3}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors resize-none"
              />
            </div>

            {/* Typ + Prioritaet row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('aufgaben.fields.typ')}
                </label>
                <select
                  value={form.typ}
                  onChange={(e) => updateField('typ', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
                >
                  {TYPEN.map((item) => (
                    <option key={item.value} value={item.value}>
                      {t(item.labelKey)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t('priority.label')}
                </label>
                <select
                  value={form.prioritaet}
                  onChange={(e) => updateField('prioritaet', e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
                >
                  {PRIORITAETEN.map((p) => (
                    <option key={p.value} value={p.value}>
                      {t(p.labelKey)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Anwalt */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('aufgaben.fields.anwalt')}
              </label>
              <select
                value={form.anwalt_id}
                onChange={(e) => updateField('anwalt_id', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
              >
                <option value="">{t('aufgaben.fields.noAnwalt')}</option>
                {(anwaelte || []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Verfahren ID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('aufgaben.fields.verfahrenId')}
              </label>
              <input
                type="number"
                value={form.verfahren_id}
                onChange={(e) => updateField('verfahren_id', e.target.value)}
                placeholder={t('aufgaben.fields.verfahrenIdPlaceholder')}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
              />
            </div>

            {/* Faellig am */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('aufgaben.fields.faelligAm')}
              </label>
              <input
                type="date"
                value={form.faellig_am}
                onChange={(e) => updateField('faellig_am', e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={submitting || !form.titel.trim()}
                className={clsx(
                  'flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors',
                  submitting || !form.titel.trim()
                    ? 'bg-gray-300 cursor-not-allowed'
                    : 'bg-[#185FA5] hover:bg-[#14518d]',
                )}
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {t('aufgaben.createAufgabe')}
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

export default function Aufgaben() {
  const { t } = useTranslation();
  const [tasks, setTasks] = useState({});
  const [anwaltFilter, setAnwaltFilter] = useState('');
  const [typFilter, setTypFilter] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Build API URL with filters
  const buildUrl = useCallback(() => {
    const params = new URLSearchParams();
    if (anwaltFilter) params.set('anwalt_id', anwaltFilter);
    if (typFilter) params.set('typ', typFilter);
    const qs = params.toString();
    return `/api/aufgaben${qs ? `?${qs}` : ''}`;
  }, [anwaltFilter, typFilter]);

  const {
    data: aufgabenRaw,
    loading,
    error,
    refetch,
  } = useApi(buildUrl(), [anwaltFilter, typFilter]);

  const { data: anwaelte } = useApi('/api/anwaelte');

  // Group tasks by status whenever raw data changes
  useEffect(() => {
    if (!Array.isArray(aufgabenRaw)) return;

    const grouped = {};
    COLUMNS.forEach((col) => {
      grouped[col.id] = [];
    });

    aufgabenRaw.forEach((task) => {
      const status = task.status || 'offen';
      if (grouped[status]) {
        grouped[status].push(task);
      } else {
        grouped.offen.push(task);
      }
    });

    setTasks(grouped);
  }, [aufgabenRaw]);

  // Drag and drop handler
  const handleDragEnd = async (result) => {
    if (!result.destination) return;
    const { source, destination, draggableId } = result;

    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    ) {
      return;
    }

    // Optimistic update
    const newTasks = { ...tasks };
    const sourceCol = [...(newTasks[source.droppableId] || [])];
    const [moved] = sourceCol.splice(source.index, 1);
    moved.status = destination.droppableId;

    const destCol =
      source.droppableId === destination.droppableId
        ? sourceCol
        : [...(newTasks[destination.droppableId] || [])];
    destCol.splice(destination.index, 0, moved);

    newTasks[source.droppableId] = sourceCol;
    newTasks[destination.droppableId] = destCol;
    setTasks(newTasks);

    // API call
    try {
      await apiPut(`/api/aufgaben/${draggableId}`, {
        status: destination.droppableId,
      });
    } catch (err) {
      // Revert on error
      refetch();
    }
  };

  const totalTasks = useMemo(
    () =>
      Object.values(tasks).reduce((sum, col) => sum + (col?.length || 0), 0),
    [tasks],
  );

  return (
    <div className="flex flex-col h-full">
      {/* ----------------------------------------------------------------- */}
      {/* Header & Filter Bar                                               */}
      {/* ----------------------------------------------------------------- */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ListTodo className="w-5 h-5 text-[#185FA5]" />
            <h1 className="text-lg font-bold text-gray-900">{t('aufgaben.title')}</h1>
            <span className="bg-gray-100 text-gray-600 text-xs font-medium px-2 py-0.5 rounded-full">
              {totalTasks}
            </span>
          </div>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#185FA5] text-white text-sm font-medium rounded-lg hover:bg-[#14518d] transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t('aufgaben.newAufgabe')}
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-gray-400" />

          <select
            value={anwaltFilter}
            onChange={(e) => setAnwaltFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors min-w-[160px]"
          >
            <option value="">{t('aufgaben.allAnwaelte')}</option>
            {(anwaelte || []).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            value={typFilter}
            onChange={(e) => setTypFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#185FA5]/30 focus:border-[#185FA5] transition-colors min-w-[140px]"
          >
            <option value="">{t('aufgaben.allTypes')}</option>
            {TYPEN.map((item) => (
              <option key={item.value} value={item.value}>
                {t(item.labelKey)}
              </option>
            ))}
          </select>

          {(anwaltFilter || typFilter) && (
            <button
              onClick={() => {
                setAnwaltFilter('');
                setTypFilter('');
              }}
              className="flex items-center gap-1 px-2 py-1.5 text-xs text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-3 h-3" />
              {t('common.resetFilter')}
            </button>
          )}
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* Loading / Error States                                            */}
      {/* ----------------------------------------------------------------- */}
      {loading && Object.keys(tasks).length === 0 && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
          <span className="ml-2 text-sm text-gray-500">
            {t('aufgaben.loading')}
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-center py-8 text-red-600">
          <AlertCircle className="w-5 h-5 mr-2" />
          <span className="text-sm">{t('common.loadError')}: {error}</span>
          <button
            onClick={refetch}
            className="ml-3 text-sm underline hover:no-underline"
          >
            {t('common.retry')}
          </button>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* Kanban Board                                                      */}
      {/* ----------------------------------------------------------------- */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto h-full p-4">
          {COLUMNS.map((col) => (
            <div
              key={col.id}
              className={clsx(
                'w-72 flex-shrink-0 rounded-lg flex flex-col',
                col.color,
              )}
            >
              {/* Column Header */}
              <div
                className={clsx(
                  'px-3 py-2 rounded-t-lg font-semibold text-sm flex items-center justify-between',
                  col.headerColor,
                )}
              >
                <span>{t(col.titleKey)}</span>
                <span className="bg-white/60 rounded-full px-2 py-0.5 text-xs">
                  {tasks[col.id]?.length || 0}
                </span>
              </div>

              {/* Droppable Column */}
              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={clsx(
                      'flex-1 p-2 space-y-2 overflow-y-auto min-h-[200px]',
                      snapshot.isDraggingOver && 'bg-blue-100/50',
                    )}
                  >
                    {(tasks[col.id] || []).map((task, index) => (
                      <Draggable
                        key={task.id}
                        draggableId={String(task.id)}
                        index={index}
                      >
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={clsx(
                              'bg-white rounded-lg border shadow-sm p-3',
                              snapshot.isDragging &&
                                'shadow-lg ring-2 ring-blue-300',
                            )}
                          >
                            <TaskCard task={task} />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>

      {/* ----------------------------------------------------------------- */}
      {/* New Task Modal                                                    */}
      {/* ----------------------------------------------------------------- */}
      <NewTaskModal
        open={showModal}
        onClose={() => setShowModal(false)}
        anwaelte={anwaelte}
        onCreated={refetch}
      />
    </div>
  );
}
