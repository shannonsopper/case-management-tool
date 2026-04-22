import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { Scale, Calendar, CheckSquare, FileText, Calculator, Mail, BarChart3, Settings, Briefcase, Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';

const NAV_ITEMS = [
  { path: '/verfahren', icon: Briefcase, key: 'verfahren' },
  { path: '/kalender', icon: Calendar, key: 'kalender' },
  { path: '/aufgaben', icon: CheckSquare, key: 'aufgaben' },
  { path: '/dokumente', icon: FileText, key: 'dokumente' },
  { path: '/rvg', icon: Calculator, key: 'rvg' },
  { path: '/email', icon: Mail, key: 'email' },
  { path: '/reports', icon: BarChart3, key: 'reports' },
  { path: '/einstellungen', icon: Settings, key: 'einstellungen' },
];

export default function Layout() {
  const location = useLocation();
  const { t, i18n } = useTranslation();

  const currentLang = i18n.language?.startsWith('en') ? 'en' : 'de';
  const nextLang = currentLang === 'de' ? 'en' : 'de';
  const nextLangLabel = nextLang === 'de' ? 'Deutsch' : 'English';

  const toggleLanguage = () => {
    i18n.changeLanguage(nextLang);
  };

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
            const label = t(`nav.${item.key}`);
            return (
              <NavLink key={item.path} to={item.path} title={label}
                className={clsx(
                  'w-11 h-11 rounded-lg flex items-center justify-center transition-colors',
                  isActive ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white hover:bg-white/10'
                )}>
                <item.icon className="w-5 h-5" />
              </NavLink>
            );
          })}
        </div>
        {/* Language Switcher */}
        <button
          onClick={toggleLanguage}
          title={t('language.switchTo', { lang: nextLangLabel })}
          className="w-11 h-11 rounded-lg flex flex-col items-center justify-center transition-colors text-white/60 hover:text-white hover:bg-white/10 mt-2"
        >
          <Languages className="w-4 h-4" />
          <span className="text-[10px] font-bold mt-0.5 uppercase">{currentLang}</span>
        </button>
      </nav>
      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
