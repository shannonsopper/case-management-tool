import clsx from 'clsx';

export default function AnwaltAvatar({ kuerzel, name, farbe = '#185FA5', size = 'md' }) {
  const sizes = { sm: 'w-6 h-6 text-[10px]', md: 'w-8 h-8 text-xs', lg: 'w-10 h-10 text-sm' };
  return (
    <div
      className={clsx('rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0', sizes[size])}
      style={{ backgroundColor: farbe }}
      title={name || kuerzel}
    >
      {kuerzel}
    </div>
  );
}
