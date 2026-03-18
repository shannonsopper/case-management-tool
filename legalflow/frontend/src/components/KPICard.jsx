import clsx from 'clsx';

export default function KPICard({ label, value, icon: Icon, color = '#185FA5', lightColor = '#E6F1FB' }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-4">
      <div className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: lightColor }}>
        {Icon && <Icon className="w-6 h-6" style={{ color }} />}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value ?? '–'}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  );
}
