import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
// Import all pages
import VerfahrenListe from './pages/VerfahrenListe';
import VerfahrenDetail from './pages/VerfahrenDetail';
import Kalender from './pages/Kalender';
import Aufgaben from './pages/Aufgaben';
import Dokumente from './pages/Dokumente';
import RVGAbrechnung from './pages/RVGAbrechnung';
import EmailCenter from './pages/EmailCenter';
import Reports from './pages/Reports';
import Einstellungen from './pages/Einstellungen';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/verfahren" replace />} />
        <Route path="/verfahren" element={<VerfahrenListe />} />
        <Route path="/verfahren/:id" element={<VerfahrenDetail />} />
        <Route path="/kalender" element={<Kalender />} />
        <Route path="/aufgaben" element={<Aufgaben />} />
        <Route path="/dokumente" element={<Dokumente />} />
        <Route path="/rvg" element={<RVGAbrechnung />} />
        <Route path="/email" element={<EmailCenter />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/einstellungen" element={<Einstellungen />} />
      </Route>
    </Routes>
  );
}
