import { useState } from 'react';
import { useSelector } from 'react-redux';
import api, { useApi } from '../api';
import { Alert, Badge, Pager, Panel, Table } from '../components/ui';

const TYPES = ['INVALID_APAAR', 'MISSING_FIELD', 'DUPLICATE_IN_FILE', 'DUPLICATE_IN_DB', 'OVER_INTAKE', 'INCONSISTENT_DATA', 'INVALID_DATE', 'CROSS_INSTITUTION_ENROLMENT', 'APAAR_UNVERIFIED'];
export default function Issues() {
  const canWrite = useSelector((s) => s.auth.user.role !== 'AUDITOR');
  const [f, setF] = useState({ status: 'OPEN', type: '', severity: '', page: 1 });
  const { data, loading, error, reload } = useApi('/issues', { ...f, limit: 20 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, page: 1 });
  const act = async (id, status) => { await api.patch(`/issues/${id}`, { status }); reload(); };
  return (
    <>
      <h1 className="text-2xl font-semibold">Validation issues</h1>
      <Panel actions={<>
        <select className="input" value={f.status} onChange={set('status')}><option value="">Any status</option><option>OPEN</option><option>RESOLVED</option><option>IGNORED</option></select>
        <select className="input" value={f.severity} onChange={set('severity')}><option value="">Any severity</option><option>ERROR</option><option>WARNING</option></select>
        <select className="input" value={f.type} onChange={set('type')}><option value="">Any type</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></>}>
        <Alert>{error}</Alert>
        {loading && !data ? <p>Loading...</p> : (
          <>
            <Table empty="No issues match these filters." columns={[
              { label: 'Institution', render: (r) => r.institutionId?.name }, { label: 'APAAR ID', render: (r) => r.apaarId || '-' }, { label: 'Row', render: (r) => r.row ?? '-' },
              { label: 'Type', key: 'type' }, { label: 'Severity', render: (r) => <Badge>{r.severity}</Badge> }, { label: 'Message', key: 'message' }, { label: 'Status', render: (r) => <Badge>{r.status}</Badge> },
              { label: '', render: (r) => canWrite && r.status === 'OPEN' && <span className="flex gap-2"><button className="text-accent underline" onClick={() => act(r._id || r.id, 'RESOLVED')}>Resolve</button><button className="text-accent underline" onClick={() => act(r.id, 'IGNORED')}>Ignore</button></span> },
            ]} rows={data?.data} />
            <Pager data={data} onPage={(p) => setF({ ...f, page: p })} />
          </>
        )}
      </Panel>
    </>
  );
}
