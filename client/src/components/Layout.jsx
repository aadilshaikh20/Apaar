import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store';
import Logo from './Logo';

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
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]); // close the phone/tablet menu after navigating

  return (
    <div className="min-h-dvh lg:flex">
      {/* Phone and tablet: top bar with a menu button */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-ink px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white lg:hidden">
        <Logo size={32} compact />
        <button type="button" aria-label="Menu" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)} className="rounded-sm p-2 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">{open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
        </button>
      </div>
      <aside id="main-nav" className={`${open ? 'block' : 'hidden'} bg-ink text-white lg:block lg:h-dvh lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:sticky lg:top-0`}>
        <div className="hidden border-b border-white/15 px-4 py-4 lg:block"><Logo /></div>
        <nav className="space-y-1 p-2">
          {NAV.filter((n) => n[2].includes(user.role)).map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `block rounded-sm px-3 py-2.5 text-sm ${isActive ? 'bg-white font-semibold text-ink' : 'text-white/85 hover:bg-white/10'}`}>{label}</NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-rule bg-white px-4 py-3 sm:px-5">
          <div className="min-w-0 text-sm"><span className="font-semibold">{user.name}</span> <span className="text-ink/60">{ROLE[user.role]}</span></div>
          <button className="btn-ghost" onClick={async () => { await dispatch(logout()); nav('/login'); }}>Sign out</button>
        </header>
        <main className="mx-auto w-full max-w-[1600px] space-y-4 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:space-y-5 sm:p-5"><Outlet /></main>
      </div>
    </div>
  );
}
