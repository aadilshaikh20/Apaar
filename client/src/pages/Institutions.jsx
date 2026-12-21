import { useState } from 'react';
import { useSelector } from 'react-redux';
import api, { errMsg, useApi } from '../api';
import { Alert, Field, Panel, Table } from '../components/ui';

function Manage({ inst, canWrite, onSaved }) {
  const [courses, setCourses] = useState(inst.courses.map((c) => ({ ...c })));
  const [c, setC] = useState({ name: '', level: 'UG', year: '2024-25', approvedIntake: 60 });
  const [msg, setMsg] = useState(null);
  const [key, setKey] = useState('');
  const [hook, setHook] = useState(inst.webhookUrl || '');
  const call = async (fn, ok) => { try { await fn(); setMsg({ tone: 'ok', text: ok }); onSaved(); } catch (e) { setMsg({ tone: 'error', text: e.response?.data?.issues?.map((i) => `${i.path}: ${i.message}`).join('; ') || errMsg(e) }); } };
  return (
    <Panel title={`${inst.name} (${inst.aicteId}), ${inst.state}`}>
      <Alert tone={msg?.tone}>{msg?.text}</Alert>
      <Table empty="No courses yet." columns={[{ label: 'Course', key: 'name' }, { label: 'Level', key: 'level' }, { label: 'Academic year', key: 'year' }, { label: 'Approved intake', key: 'approvedIntake' },
        { label: '', render: (r) => canWrite && <button className="text-accent underline" onClick={() => setCourses(courses.filter((x) => x !== courses.find((y) => y.name === r.name && y.year === r.year)))}>Remove</button> }]} rows={courses} />
      {canWrite && (
        <>
          <div className="mt-4 grid items-end gap-3 md:grid-cols-5">
            <Field label="Course name"><input className="input" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></Field>
            <Field label="Level"><select className="input" value={c.level} onChange={(e) => setC({ ...c, level: e.target.value })}>{['DIPLOMA', 'UG', 'PG', 'PHD'].map((l) => <option key={l}>{l}</option>)}</select></Field>
            <Field label="Academic year"><input className="input" value={c.year} onChange={(e) => setC({ ...c, year: e.target.value })} /></Field>
            <Field label="Approved intake"><input className="input" type="number" min="0" value={c.approvedIntake} onChange={(e) => setC({ ...c, approvedIntake: +e.target.value })} /></Field>
            <button className="btn-ghost" onClick={() => c.name && setCourses([...courses, c])}>Add course</button>
          </div>
          <button className="btn mt-3" onClick={() => call(() => api.put(`/institutions/${inst.id}/courses`, { courses }), 'Courses and intake saved (change logged).')}>Save intake changes</button>
          <div className="mt-6 grid gap-6 border-t border-rule pt-4 md:grid-cols-2">
            <div>
              <h3 className="mb-2 font-semibold">API key for external systems</h3>
              <button className="btn-ghost" onClick={() => call(async () => setKey((await api.post(`/institutions/${inst.id}/api-key`)).data.apiKey), 'New API key generated. Copy it now.')}>Generate new key</button>
              {key && <p className="mt-2 break-all rounded-sm bg-paper p-2 font-mono text-xs">{key}</p>}
            </div>
            <div>
              <h3 className="mb-2 font-semibold">Webhook on validation completion</h3>
              <div className="flex flex-col gap-2 sm:flex-row"><input className="input" placeholder="https://your-system.example/hook" value={hook} onChange={(e) => setHook(e.target.value)} /><button className="btn" onClick={() => call(() => api.put(`/institutions/${inst.id}/webhook`, { webhookUrl: hook }), 'Webhook saved.')}>Save</button></div>
            </div>
          </div>
        </>
      )}
    </Panel>
  );
}
export default function Institutions() {
  const role = useSelector((s) => s.auth.user.role);
  const { data, loading, error, reload } = useApi('/institutions');
  return (
    <>
      <h1 className="text-xl font-semibold sm:text-2xl">Institutions and approved intake</h1>
      <Alert>{error}</Alert>
      {loading && !data ? <p>Loading...</p> : (data || []).map((i) => <Manage key={i.id + JSON.stringify(i.courses).length} inst={i} canWrite={role !== 'AUDITOR'} onSaved={reload} />)}
    </>
  );
}
