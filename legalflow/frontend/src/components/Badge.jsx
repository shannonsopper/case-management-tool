import clsx from 'clsx';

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

const LABELS = {
  instanz1: '1. Instanz',
  instanz2: '2. Instanz',
  nzb: 'NZB',
  zvollstreckung: 'Vollstreckung',
  vorgerichtlich: 'Vorgerichtlich',
  mahnverfahren: 'Mahnverfahren',
  revision: 'Revision',
  beschwerde: 'Beschwerde',
  insolvenz: 'Insolvenz',
  in_bearbeitung: 'In Bearbeitung',
  warten_gericht: 'Warten',
  zur_pruefung: 'Prüfung',
};

export default function Badge({ variant, children, className }) {
  const classes = VARIANTS[variant] || VARIANTS.default;
  const label = children || LABELS[variant] || variant;
  return (
    <span className={clsx('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium whitespace-nowrap', classes, className)}>
      {label}
    </span>
  );
}
