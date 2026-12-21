export const Stat = ({ label, value, tone }) => (
  <div className={`panel p-3 sm:p-4 ${tone === 'warn' ? 'border-l-4 border-l-signal' : tone === 'bad' ? 'border-l-4 border-l-danger' : 'border-l-4 border-l-accent'}`}>
    <div className="text-xl font-semibold tabular-nums sm:text-2xl">{value ?? '-'}</div>
    <div className="mt-1 text-sm text-ink/70">{label}</div>
  </div>
);
export const Panel = ({ title, actions, children, className = '' }) => (
  <section className={`panel ${className}`}>
    {(title || actions) && <header className="flex flex-col gap-2 border-b border-rule px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4"><h2 className="font-semibold">{title}</h2><div className="flex flex-wrap gap-2 sm:[&_.input]:w-auto">{actions}</div></header>}
    <div className="p-3 sm:p-4">{children}</div>
  </section>
);
export const Table = ({ columns, rows, empty = 'Nothing to show yet.' }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-[560px]">
      <thead><tr>{columns.map((c) => <th key={c.key || c.label}>{c.label}</th>)}</tr></thead>
      <tbody>
        {rows?.length ? rows.map((r, i) => <tr key={r.id || r._id || i}>{columns.map((c) => <td key={c.key || c.label}>{c.render ? c.render(r) : r[c.key]}</td>)}</tr>)
          : <tr><td colSpan={columns.length} className="text-ink/60">{empty}</td></tr>}
      </tbody>
    </table>
  </div>
);
const TONES = { HIGH: 'bg-danger-soft text-danger', ERROR: 'bg-danger-soft text-danger', MEDIUM: 'bg-signal-soft text-signal', WARNING: 'bg-signal-soft text-signal', LOW: 'bg-accent-soft text-accent-dark', OK: 'bg-accent-soft text-accent-dark', OPEN: 'bg-signal-soft text-signal', RESOLVED: 'bg-accent-soft text-accent-dark' };
export const Badge = ({ children }) => <span className={`inline-block rounded-sm px-2 py-0.5 text-xs font-semibold ${TONES[children] || 'bg-paper text-ink'}`}>{children}</span>;
export const Alert = ({ tone = 'error', children }) => children ? <div role="alert" className={`mb-3 rounded-sm px-3 py-2 text-sm ${tone === 'error' ? 'bg-danger-soft text-danger' : tone === 'ok' ? 'bg-accent-soft text-accent-dark' : 'bg-signal-soft text-signal'}`}>{children}</div> : null;
export const Pager = ({ data, onPage }) => data && data.pages > 1 ? (
  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
    <button className="btn-ghost" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>Previous</button>
    <span>Page {data.page} of {data.pages} ({data.total} records)</span>
    <button className="btn-ghost" disabled={data.page >= data.pages} onClick={() => onPage(data.page + 1)}>Next</button>
  </div>
) : null;
export const Field = ({ label, error, children }) => <div><label className="label">{label}{children}</label>{error && <p className="err">{error}</p>}</div>;
export const IssueList = ({ issues }) => <ul className="mt-2 space-y-1 text-sm">{issues.map((i, k) => <li key={k}><Badge>{i.severity}</Badge> <span className="font-medium">{i.type}</span>: {i.message}</li>)}</ul>;
