import { useState } from 'react';
import { download, useApi } from '../api';
import { Alert, Panel, Table } from '../components/ui';

export default function Reports() {
  const [f, setF] = useState({ type: 'enrolment', state: '', academicYear: '' });
  const params = { state: f.state || undefined, academicYear: f.academicYear || undefined };
  const { data, loading, error } = useApi(`/reports/${f.type}`, params);
  const inst = useApi('/institutions');
  const states = [...new Set((inst.data || []).map((i) => i.state))].sort();
  const dl = (format) => download(`/reports/${f.type}`, { ...params, format }, `${f.type}-report.${format}`);
  return (
    <>
      <h1 className="text-xl font-semibold sm:text-2xl">Reports</h1>
      <Panel actions={<><button className="btn-ghost" onClick={() => dl('xlsx')}>Export Excel</button><button className="btn-ghost" onClick={() => dl('pdf')}>Export PDF</button></>}>
        <div className="mb-4 flex flex-wrap gap-3">
          <label className="w-full text-sm sm:w-auto">Report<select className="input mt-1" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="enrolment">Intake vs enrolment (accreditation)</option><option value="risk">Institution risk (monitoring)</option></select></label>
          <label className="w-full text-sm sm:w-auto">State<select className="input mt-1" value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}><option value="">All</option>{states.map((s) => <option key={s}>{s}</option>)}</select></label>
          {f.type === 'enrolment' && <label className="w-full text-sm sm:w-auto">Academic year<select className="input mt-1" value={f.academicYear} onChange={(e) => setF({ ...f, academicYear: e.target.value })}><option value="">All</option>{['2022-23', '2023-24', '2024-25'].map((y) => <option key={y}>{y}</option>)}</select></label>}
        </div>
        <Alert>{error}</Alert>
        {loading && !data ? <p>Loading...</p> : data && <Table columns={data.columns.map((c) => ({ label: c.label, key: c.key }))} rows={data.rows.slice(0, 200)} empty="No rows for these filters." />}
        {data?.rows.length > 200 && <p className="mt-2 text-sm text-ink/60">Showing the first 200 rows. Exports contain everything.</p>}
      </Panel>
    </>
  );
}
