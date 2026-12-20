import { Navigate, Route, Routes } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Layout from './components/Layout';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Students from './pages/Students';
import Issues from './pages/Issues';
import Institutions from './pages/Institutions';
import Verify from './pages/Verify';
import Consent from './pages/Consent';
import Reports from './pages/Reports';
import Audit from './pages/Audit';
import PublicVerify from './pages/PublicVerify';

const Guard = ({ roles, children }) => {
  const user = useSelector((s) => s.auth.user);
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};
const Home = () => {
  const role = useSelector((s) => s.auth.user?.role);
  return role === 'VERIFIER' ? <Navigate to="/verify-record" replace /> : <Dashboard />;
};
const ALL_BUT_V = ['AICTE_ADMIN', 'INSTITUTION_ADMIN', 'AUDITOR'];

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Auth />} />
      <Route path="/verify/:token" element={<PublicVerify />} />
      <Route path="/consent" element={<Consent />} />
      <Route element={<Guard><Layout /></Guard>}>
        <Route index element={<Home />} />
        <Route path="students" element={<Guard roles={ALL_BUT_V}><Students /></Guard>} />
        <Route path="issues" element={<Guard roles={ALL_BUT_V}><Issues /></Guard>} />
        <Route path="institutions" element={<Guard roles={ALL_BUT_V}><Institutions /></Guard>} />
        <Route path="reports" element={<Guard roles={ALL_BUT_V}><Reports /></Guard>} />
        <Route path="audit" element={<Guard roles={['AICTE_ADMIN', 'AUDITOR']}><Audit /></Guard>} />
        <Route path="verify-record" element={<Guard roles={['VERIFIER', 'AICTE_ADMIN', 'AUDITOR']}><Verify /></Guard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
