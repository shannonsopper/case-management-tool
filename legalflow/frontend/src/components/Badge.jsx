import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

const VARIANTS = {
  // Status
  laufend: 'bg-[#E6F1FB] text-[#185FA5] border border-[#185FA5]/20',
  erledigt: 'bg-[#EAF3DE] text-[#3B6D11] border border-[#3B6D11]/20',
  ruhend: 'bg-gray-100 text-gray-600 border border-gray-200',
  ausgesetzt: 'bg-[#FAEEDA] text-[#854F0B] border border-[#854F0B]/20',
  // Priorität
  niedrig: 'bg-gray-100 text-gray-500 border border-gray-200',
  normal: 'bg-[#E6F1FB] text-[#185FA5] border border-[#185FA5]/20',
  hoch: 'bg-[#FAEEDA] text-[#854F0B] border border-[#854F0B]/20',
  kritisch: 'bg-[#FCEBEB] text-[#A32D2D] border border-[#A32D2D]/20',
  // Instanz
  vorgerichtlich: 'bg-gray-100 text-gray-600 border border-gray-200',
  mahnverfahren: 'bg-[#FAEEDA] text-[#854F0B] border border-[#854F0B]/20',
  instanz1: 'bg-[#E6F1FB] text-[#185FA5] border border-[#185FA5]/20',
  instanz2: 'bg-[#EEEDFE] text-[#534AB7] border border-[#534AB7]/20',
  revision: 'bg-[#FCEBEB] text-[#A32D2D] border border-[#A32D2D]/20',
  nzb: 'bg-[#FCEBEB] text-[#A32D2D] border border-[#A32D2D]/20',
  beschwerde: 'bg-[#FAEEDA] text-[#854F0B] border border-[#854F0B]/20',
  zvollstreckung: 'bg-[#EEEDFE] text-[#534AB7] border border-[#534AB7]/20',
  insolvenz: 'bg-[#FCEBEB] text-[#A32D2D] border border-[#A32D2D]/20',
  // Ergebnis
  gewonnen: 'bg-[#EAF3DE] text-[#3B6D11] border border-[#3B6D11]/20',
  verloren: 'bg-[#FCEBEB] text-[#A32D2D] border border-[#A32D2D]/20',
  vergleich: 'bg-[#FAEEDA] text-[#854F0B] border border-[#854F0B]/20',
  ruecknahme: 'bg-gray-100 text-gray-500 border border-gray-200',
  // Default
  default: 'bg-gray-100 text-gray-600 border border-gray-200',
};

// Translation lookup: variant -> i18n key
const TRANSLATION_KEYS = {
  // Status
  laufend: 'status.laufend',
  erledigt: 'status.erledigt',
  ruhend: 'status.ruhend',
  ausgesetzt: 'status.ausgesetzt',
  offen: 'status.offen',
  in_bearbeitung: 'status.in_bearbeitung',
  warten_gericht: 'status.warten_gericht',
  zur_pruefung: 'status.zur_pruefung',
  // Priorität
  niedrig: 'priority.niedrig',
  normal: 'priority.normal',
  hoch: 'priority.hoch',
  kritisch: 'priority.kritisch',
  // Instanz
  vorgerichtlich: 'instanz.vorgerichtlich',
  mahnverfahren: 'instanz.mahnverfahren',
  instanz1: 'instanz.instanz1',
  instanz2: 'instanz.instanz2',
  revision: 'instanz.revision',
  nzb: 'instanz.nzb',
  beschwerde: 'instanz.beschwerde',
  zvollstreckung: 'instanz.zvollstreckung',
  insolvenz: 'instanz.insolvenz',
  // Ergebnis
  gewonnen: 'ergebnis.gewonnen',
  verloren: 'ergebnis.verloren',
  vergleich: 'ergebnis.vergleich',
  ruecknahme: 'ergebnis.ruecknahme',
};

export default function Badge({ variant, children, className }) {
  const { t } = useTranslation();
  const classes = VARIANTS[variant] || VARIANTS.default;
  let label = children;
  if (!label && variant) {
    const key = TRANSLATION_KEYS[variant];
    label = key ? t(key) : variant;
  }
  return (
    <span className={clsx('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap', classes, className)}>
      {label}
    </span>
  );
}
