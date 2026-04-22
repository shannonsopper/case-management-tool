import { Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

export default function FristPill({ datum, erledigt }) {
  const { t, i18n } = useTranslation();

  if (!datum) return null;

  const today = new Date();
  today.setHours(0,0,0,0);
  const fristDate = new Date(datum);
  fristDate.setHours(0,0,0,0);
  const diffMs = fristDate - today;
  const tage = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (erledigt) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[#EAF3DE] text-[#3B6D11] border border-[#3B6D11]/20">
        <CheckCircle className="w-3 h-3" />
        {t('status.erledigt')}
      </span>
    );
  }

  let classes, label, Icon = Clock, pulse = false;
  if (tage < 0) {
    classes = 'bg-red-50 text-red-700 border border-red-200';
    label = t('fristen.ueberfaellig', { count: Math.abs(tage) });
    Icon = AlertTriangle;
    pulse = true;
  } else if (tage <= 3) {
    classes = 'bg-red-50 text-red-700 border border-red-200';
    label = tage === 0 ? t('fristen.heute') : tage === 1 ? t('fristen.morgen') : t('fristen.tage', { count: tage });
    pulse = true;
  } else if (tage <= 7) {
    classes = 'bg-red-50 text-red-700 border border-red-200';
    label = t('fristen.tage', { count: tage });
  } else if (tage <= 14) {
    classes = 'bg-amber-50 text-amber-700 border border-amber-200';
    label = t('fristen.tage', { count: tage });
  } else {
    classes = 'bg-gray-50 text-gray-600 border border-gray-200';
    label = t('fristen.tage', { count: tage });
  }

  const locale = i18n.language?.startsWith('en') ? 'en-GB' : 'de-DE';
  const dateStr = fristDate.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });

  return (
    <span className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium', classes, pulse && 'animate-pulse')}>
      <Icon className="w-3 h-3" />
      {dateStr} ({label})
    </span>
  );
}
