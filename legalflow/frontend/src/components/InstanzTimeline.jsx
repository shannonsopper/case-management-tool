import Badge from './Badge';
import clsx from 'clsx';

const TYP_LABELS = {
  vorgerichtlich: 'Vorgerichtlich',
  mahnverfahren: 'Mahnverfahren',
  instanz1: '1. Instanz',
  instanz2: '2. Instanz',
  revision: 'Revision',
  nzb: 'Nichtzulassungsbeschwerde',
  ev: 'Einstweilige Verfügung',
  beschwerde: 'Beschwerde',
  zvollstreckung: 'Zwangsvollstreckung',
  insolvenz: 'Insolvenz',
};

export default function InstanzTimeline({ instanzen = [] }) {
  if (!instanzen.length) return <p className="text-sm text-gray-400">Keine Instanzen vorhanden</p>;

  const sorted = [...instanzen].sort((a, b) => a.reihenfolge - b.reihenfolge);

  return (
    <div className="relative">
      {sorted.map((inst, idx) => {
        const isLast = idx === sorted.length - 1;
        const isActive = inst.status === 'offen' || inst.status === 'laufend';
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
                <span className="font-medium text-sm">{TYP_LABELS[inst.typ] || inst.typ}</span>
                <Badge variant={inst.status === 'abgeschlossen' ? 'erledigt' : inst.status === 'offen' ? 'laufend' : 'ruhend'}>
                  {inst.status}
                </Badge>
                {inst.ergebnis && <Badge variant={inst.ergebnis}>{inst.ergebnis}</Badge>}
              </div>
              {inst.gericht && <p className="text-sm text-gray-600 mt-0.5">{inst.gericht}</p>}
              {inst.az_gericht && <p className="text-xs text-gray-400">Az: {inst.az_gericht}</p>}
              {inst.richter && <p className="text-xs text-gray-400">Ri. {inst.richter}</p>}
              <div className="flex gap-3 mt-1 text-xs text-gray-400">
                {inst.datum_einreichung && <span>Eingereicht: {new Date(inst.datum_einreichung).toLocaleDateString('de-DE')}</span>}
                {inst.datum_urteil && <span>Urteil: {new Date(inst.datum_urteil).toLocaleDateString('de-DE')}</span>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
