import { useState } from 'react';
import { useApi } from '../api';
import { Alert, Pager, Panel, Table } from '../components/ui';

export default function Audit() {
  const [f, setF] = useState({ action: '', entity: '', page: 1 });
  const { data, loading, error } = useApi('/audit', { ...f, action: f.action || undefined, entity: f.entity || undefined, limit: 25 });
  return (
    <>
      <h1 className="text-xl font-semibold sm:text-2xl">Audit trail</h1>
      <Panel actions={<>
        <select className="input" value={f.entity} onChange={(e) => setF({ ...f, entity: e.target.value, page: 1 })}><option value="">Any record type</option>{['Student', 'Institution', 'User', 'Consent', 'ValidationIssue'].map((x) => <option key={x}>{x}</option>)}</select>
        <input className="input" placeholder="Action, e.g. STUDENT_UPDATED" value={f.action} onChange={(e) => setF({ ...f, action: e.target.value.toUpperCase(), page: 1 })} /></>}>
        <Alert>{error}</Alert>
        {loading && !data ? <p>Loading...</p> : <><Table empty="No audit entries match." columns={[{ label: 'When', render: (r) => new Date(r.timestamp).toLocaleString() }, { label: 'User', render: (r) => r.userEmail || 'student / system' }, { label: 'Action', key: 'action' }, { label: 'Record', render: (r) => `${r.entity || ''} ${r.entityId || ''}` }, { label: 'IP', key: 'ip' }]} rows={data?.data} /><Pager data={data} onPage={(p) => setF({ ...f, page: p })} /></>}
        <p className="mt-4 border-t border-rule pt-3 text-xs text-ink/60">Retention note: audit entries are kept for the statutory retention period set by AICTE policy (placeholder: 7 years). Personal data in snapshots is stored encrypted and is never shown in this list.</p>
      </Panel>
    </>
  );
}
