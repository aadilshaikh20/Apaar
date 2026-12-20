import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store';

const NAV = [
  ['/', 'Dashboard', ['AICTE_ADMIN', 'INSTITUTION_ADMIN', 'AUDITOR']],
  ['/students', 'Students', ['AICTE_ADMIN', 'INSTITUTION_ADMIN', 'AUDITOR']],
  ['/issues', 'Validation issues', ['AICTE_ADMIN', 'INSTITUTION_ADMIN', 'AUDITOR']],
  ['/institutions', 'Institutions & intake', ['AICTE_ADMIN', 'INSTITUTION_ADMIN', 'AUDITOR']],
  ['/reports', 'Reports', ['AICTE_ADMIN', 'INSTITUTION_ADMIN', 'AUDITOR']],
  ['/verify-record', 'Verify a record', ['VERIFIER', 'AICTE_ADMIN', 'AUDITOR']],
  ['/audit', 'Audit trail', ['AICTE_ADMIN', 'AUDITOR']],
];
const ROLE = { AICTE_ADMIN: 'AICTE administrator', INSTITUTION_ADMIN: 'Institution administrator', VERIFIER: 'Verifier', AUDITOR: 'Auditor (read-only)' };

export default function Layout() {
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const nav = useNavigate();
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-ink text-white md:w-60 md:shrink-0">
        <div className="border-b border-white/15 px-4 py-4"><div className="text-lg font-bold">APAAR Registry</div><div className="text-xs text-white/70">AICTE student data platform</div></div>
        <nav className="flex gap-1 overflow-x-auto p-2 md:block md:space-y-1">
          {NAV.filter((n) => n[2].includes(user.role)).map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `block whitespace-nowrap rounded-sm px-3 py-2 text-sm ${isActive ? 'bg-white text-ink font-semibold' : 'text-white/85 hover:bg-white/10'}`}>{label}</NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-rule bg-white px-5 py-3">
          <div className="text-sm"><span className="font-semibold">{user.name}</span> <span className="text-ink/60">{ROLE[user.role]}</span></div>
          <button className="btn-ghost" onClick={async () => { await dispatch(logout()); nav('/login'); }}>Sign out</button>
        </header>
        <main className="mx-auto max-w-7xl space-y-5 p-5"><Outlet /></main>
      </div>
    </div>
  );
}
