import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { Scale, Calendar, CheckSquare, FileText, Calculator, Mail, BarChart3, Settings, Briefcase } from 'lucide-react';
import clsx from 'clsx';

const NAV_ITEMS = [
  { path: '/verfahren', icon: Briefcase, label: 'Verfahren' },
  { path: '/kalender', icon: Calendar, label: 'Kalender' },
  { path: '/aufgaben', icon: CheckSquare, label: 'Aufgaben' },
  { path: '/dokumente', icon: FileText, label: 'Dokumente' },
  { path: '/rvg', icon: Calculator, label: 'RVG' },
  { path: '/email', icon: Mail, label: 'E-Mail' },
  { path: '/reports', icon: BarChart3, label: 'Reports' },
  { path: '/einstellungen', icon: Settings, label: 'Einstellungen' },
];

export default function Layout() {
  const location = useLocation();
  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Icon Rail */}
      <nav className="w-16 bg-[#185FA5] flex flex-col items-center py-4 flex-shrink-0">
        <div className="mb-8">
          <Scale className="w-8 h-8 text-white" />
        </div>
        <div className="flex flex-col gap-1 flex-1">
          {NAV_ITEMS.map(item => {
            const isActive = location.pathname.startsWith(item.path);
            return (
              <NavLink key={item.path} to={item.path} title={item.label}
                className={clsx(
                  'w-11 h-11 rounded-lg flex items-center justify-center transition-colors',
                  isActive ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white hover:bg-white/10'
                )}>
                <item.icon className="w-5 h-5" />
              </NavLink>
            );
          })}
        </div>
      </nav>
      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
