import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api, { errMsg, useApi } from '../api';
import { Alert, Badge, Pager, Panel, Table } from '../components/ui';
import { StudentForm } from './Students';

const TYPES = ['INVALID_APAAR', 'MISSING_FIELD', 'DUPLICATE_IN_FILE', 'DUPLICATE_IN_DB', 'OVER_INTAKE', 'INCONSISTENT_DATA', 'INVALID_DATE', 'CROSS_INSTITUTION_ENROLMENT', 'APAAR_UNVERIFIED'];
const HELP = {
  OVER_INTAKE: 'This admission is beyond the approved intake. Get the intake revised, withdraw or transfer the admission, or edit the record if the course or year was entered wrongly.',
  CROSS_INSTITUTION_ENROLMENT: 'This APAAR ID is active at another institution. Confirm which enrolment is genuine, then mark the other one TRANSFERRED or WITHDRAWN.',
  INCONSISTENT_DATA: 'Some details do not agree with each other. Correct them in the form below.',
  APAAR_UNVERIFIED: 'The APAAR service was unavailable when this was uploaded. Re-check the ID, then close the issue with a note.',
};
const REJECTED = 'This row was rejected, so no student record exists to edit. Correct the data and add the student again, or upload a fixed file, then close this issue with a note.';

function ResolvePanel({ issue, onClose, onDone }) {
  const id = issue._id || issue.id;
  const { data, loading, error, reload } = useApi(`/issues/${id}`);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState(null);
  const [editing, setEditing] = useState(false);
  const s = data?.student;
  const ctx = data?.context;

  const setStatus = async (enrolmentStatus) => {
    try { await api.put(`/students/${s.id}`, { enrolmentStatus }); setMsg({ tone: 'ok', text: `Student marked ${enrolmentStatus}. Now close the issue below.` }); reload(); }
    catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); }
  };
  const close = async (status) => {
    try { await api.patch(`/issues/${id}`, { status, note }); onDone(); }
    catch (e) { setMsg({ tone: 'error', text: e.response?.data?.issues?.map((i) => i.message).join(', ') || errMsg(e) }); }
  };

  return (
    <Panel title={`Review issue: ${issue.type}`} actions={<button className="btn-ghost" onClick={onClose}>Close</button>}>
      <Alert>{error}</Alert>
      <Alert tone={msg?.tone}>{msg?.text}</Alert>
      <p className="text-sm font-medium">{issue.message}</p>
      <p className="mt-2 rounded-sm bg-paper p-3 text-sm">{s || loading ? HELP[issue.type] || 'Review the record and fix the problem.' : REJECTED}</p>

      {s && (
        <div className="mt-4 space-y-4">
          <dl className="grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
            {[['APAAR ID', s.apaarId], ['Name', s.name], ['Course', s.course], ['Academic year', s.academicYear], ['Status', s.enrolmentStatus]].map(([l, v]) => <div key={l}><dt className="text-ink/60">{l}</dt><dd className="font-medium">{v}</dd></div>)}
          </dl>
          {ctx && <p className="text-sm">Approved intake <b>{ctx.approved}</b>, active enrolment <b>{ctx.actual}</b>, over by <b>{ctx.over}</b>.</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => setEditing(!editing)}>{editing ? 'Hide edit form' : 'Edit student details'}</button>
            <button className="btn-ghost" onClick={() => setStatus('WITHDRAWN')}>Mark withdrawn</button>
            <button className="btn-ghost" onClick={() => setStatus('TRANSFERRED')}>Mark transferred</button>
            {issue.type === 'OVER_INTAKE' && <Link className="btn-ghost" to="/institutions">Revise approved intake</Link>}
          </div>
          {editing && <StudentForm key={s.id} institutions={[]} initial={s} onDone={reload} />}
        </div>
      )}
      {!s && !loading && <Link className="btn-ghost mt-3" to="/students">Go to Students</Link>}

      <div className="mt-5 border-t border-rule pt-4">
        <label className="label" htmlFor="note">What did you do? (required, saved in the audit trail)</label>
        <textarea id="note" className="input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="mt-3 flex gap-2">
          <button className="btn" disabled={note.trim().length < 5} onClick={() => close('RESOLVED')}>Mark resolved</button>
          <button className="btn-ghost" disabled={note.trim().length < 5} onClick={() => close('IGNORED')}>Ignore (accept as is)</button>
        </div>
      </div>
    </Panel>
  );
}

export default function Issues() {
  const canWrite = useSelector((s) => s.auth.user.role !== 'AUDITOR');
  const [f, setF] = useState({ status: 'OPEN', type: '', severity: '', page: 1 });
  const [active, setActive] = useState(null);
  const { data, loading, error, reload } = useApi('/issues', { ...f, limit: 20 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, page: 1 });
  return (
    <>
      <h1 className="text-xl font-semibold sm:text-2xl">Validation issues</h1>
      {active && <ResolvePanel key={active._id || active.id} issue={active} onClose={() => setActive(null)} onDone={() => { setActive(null); reload(); }} />}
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
              { label: 'Note', render: (r) => r.resolutionNote || '' },
              { label: '', render: (r) => canWrite && r.status === 'OPEN' && <button className="text-accent underline" onClick={() => { setActive(r); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Review</button> },
            ]} rows={data?.data} />
            <Pager data={data} onPage={(p) => setF({ ...f, page: p })} />
          </>
        )}
      </Panel>
    </>
  );
}
