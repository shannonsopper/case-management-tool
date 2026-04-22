import Badge from './Badge';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';

const TYP_KEYS = {
  vorgerichtlich: 'instanz.vorgerichtlich',
  mahnverfahren: 'instanz.mahnverfahren',
  instanz1: 'instanz.instanz1',
  instanz2: 'instanz.instanz2',
  revision: 'instanz.revision',
  nzb: 'instanz.nzbLong',
  ev: 'instanz.ev',
  beschwerde: 'instanz.beschwerde',
  zvollstreckung: 'instanz.zvollstreckungLong',
  insolvenz: 'instanz.insolvenz',
};

export default function InstanzTimeline({ instanzen = [] }) {
  const { t, i18n } = useTranslation();
  if (!instanzen.length) return <p className="text-sm text-gray-400">{t('instanz.noInstanzen')}</p>;

  const sorted = [...instanzen].sort((a, b) => a.reihenfolge - b.reihenfolge);
  const locale = i18n.language?.startsWith('en') ? 'en-GB' : 'de-DE';

  return (
    <div className="relative">
      {sorted.map((inst, idx) => {
        const isLast = idx === sorted.length - 1;
        const isActive = inst.status === 'offen' || inst.status === 'laufend';
        const typKey = TYP_KEYS[inst.typ];
        const typLabel = typKey ? t(typKey) : inst.typ;
        return (
          <div key={inst.id} className="flex gap-3 pb-6 last:pb-0">
            {/* Dot + Line */}
            <div className="flex flex-col items-center">
              <div className={clsx(
                'w-3 h-3 rounded-full border-2 flex-shrink-0 mt-1',
                isActive ? 'bg-[#185FA5] border-[#185FA5]' : inst.status === 'abgeschlossen' ? 'bg-[#3B6D11] border-[#3B6D11]' : 'bg-gray-300 border-gray-300'
              )} />
              {!isLast && <div className="w-0.5 flex-1 bg-gray-200 mt-1" />}
            </div>
            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium text-sm">{typLabel}</span>
                <Badge variant={inst.status === 'abgeschlossen' ? 'erledigt' : inst.status === 'offen' ? 'laufend' : 'ruhend'}>
                  {inst.status}
                </Badge>
                {inst.ergebnis && <Badge variant={inst.ergebnis}>{inst.ergebnis}</Badge>}
              </div>
              {inst.gericht && <p className="text-sm text-gray-600 mt-0.5">{inst.gericht}</p>}
              {inst.az_gericht && <p className="text-xs text-gray-400">Az: {inst.az_gericht}</p>}
              {inst.richter && <p className="text-xs text-gray-400">Ri. {inst.richter}</p>}
              <div className="flex gap-3 mt-1 text-xs text-gray-400">
                {inst.datum_einreichung && <span>{new Date(inst.datum_einreichung).toLocaleDateString(locale)}</span>}
                {inst.datum_urteil && <span>{new Date(inst.datum_urteil).toLocaleDateString(locale)}</span>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
