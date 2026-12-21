import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSelector } from 'react-redux';
import api, { download, errMsg, useApi } from '../api';
import { Alert, Badge, Field, IssueList, Pager, Panel, Table } from '../components/ui';

const schema = z.object({
  apaarId: z.string().regex(/^\d{12}$/, 'APAAR ID must be 12 digits'),
  name: z.string().min(2, 'Enter the full name'),
  dob: z.string().min(1, 'Enter date of birth'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  course: z.string().min(1, 'Choose a course'),
  academicYear: z.string().regex(/^\d{4}-\d{2}$/, 'Use 2024-25'),
  admissionCategory: z.string().min(1),
  enrolmentStatus: z.string().default('ACTIVE'),
  contact: z.string().optional(),
  isNRI: z.boolean().default(false), isOCI: z.boolean().default(false), isForeignNational: z.boolean().default(false), isSupernumerary: z.boolean().default(false),
  institutionId: z.string().optional(),
});
const CATS = ['GENERAL', 'OBC', 'SC', 'ST', 'EWS', 'PWD', 'NRI', 'OCI', 'FN'];

export function StudentForm({ institutions, initial, onDone, isAicte }) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initial ? { ...initial, contact: initial.contact || '' } : { gender: 'FEMALE', admissionCategory: 'GENERAL', enrolmentStatus: 'ACTIVE', academicYear: '2024-25', institutionId: institutions[0]?.id },
  });
  const [res, setRes] = useState(null);
  const submit = async (v) => {
    setRes(null);
    try {
      const { data } = initial ? await api.put(`/students/${initial.id}`, v) : await api.post('/students', v);
      setRes({ tone: data.issues?.length ? 'warn' : 'ok', text: initial ? 'Changes saved and logged.' : 'Student saved.', issues: data.issues });
      onDone?.();
    } catch (e) { setRes({ tone: 'error', text: errMsg(e), issues: e.response?.data?.issues }); }
  };
  const instId = initial?.institutionId || institutions[0]?.id;
  const courses = [...new Set((institutions.find((i) => i.id === instId)?.courses || []).map((c) => c.name))];
  return (
    <form onSubmit={handleSubmit(submit)} className="grid gap-4 md:grid-cols-3" noValidate>
      {isAicte && !initial && <Field label="Institution"><select className="input" {...register('institutionId')}>{institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></Field>}
      <Field label="APAAR ID" error={errors.apaarId?.message}><input className="input" inputMode="numeric" maxLength={12} disabled={!!initial} {...register('apaarId')} /></Field>
      <Field label="Full name" error={errors.name?.message}><input className="input" {...register('name')} /></Field>
      <Field label="Date of birth" error={errors.dob?.message}><input className="input" type="date" {...register('dob')} /></Field>
      <Field label="Gender"><select className="input" {...register('gender')}><option>FEMALE</option><option>MALE</option><option>OTHER</option></select></Field>
      <Field label="Course" error={errors.course?.message}><input className="input" list="course-list" {...register('course')} /><datalist id="course-list">{courses.map((c) => <option key={c} value={c} />)}</datalist></Field>
      <Field label="Academic year" error={errors.academicYear?.message}><input className="input" {...register('academicYear')} /></Field>
      <Field label="Admission category"><select className="input" {...register('admissionCategory')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Enrolment status"><select className="input" {...register('enrolmentStatus')}>{['ACTIVE', 'WITHDRAWN', 'GRADUATED', 'TRANSFERRED'].map((c) => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Contact email / phone"><input className="input" {...register('contact')} /></Field>
      <fieldset className="flex flex-wrap items-center gap-4 text-sm md:col-span-3">
        {[['isNRI', 'NRI'], ['isOCI', 'OCI'], ['isForeignNational', 'Foreign national'], ['isSupernumerary', 'Supernumerary seat']].map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" {...register(k)} />{l}</label>)}
      </fieldset>
      <div className="md:col-span-3">
        <button className="btn" disabled={isSubmitting}>{initial ? 'Save changes' : 'Add student'}</button>
        {res && <div className="mt-3"><Alert tone={res.tone}>{res.text}</Alert>{res.issues?.length > 0 && <IssueList issues={res.issues} />}</div>}
      </div>
    </form>
  );
}

function BulkUpload({ institutions, isAicte, onDone }) {
  const [file, setFile] = useState(null);
  const [inst, setInst] = useState(institutions[0]?.id || '');
  const [rep, setRep] = useState(null);
  const [err, setErr] = useState('');
  const run = async (dry) => {
    setErr(''); setRep(null);
    const fd = new FormData(); fd.append('file', file);
    try {
      const { data } = await api.post('/students/bulk', fd, { params: { dryRun: dry, ...(isAicte && { institutionId: inst }) } });
      setRep(data); if (!dry) onDone?.();
    } catch (e) { setErr(errMsg(e)); }
  };
  const errorCsv = () => {
    const lines = ['row,apaarId,status,type,severity,message', ...rep.rows.flatMap((r) => r.issues.map((i) => [r.row, r.apaarId, r.status, i.type, i.severity, `"${i.message.replace(/"/g, '""')}"`].join(',')))];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = 'upload-error-report.csv'; a.click();
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        {isAicte && <label className="w-full text-sm sm:w-auto">Institution<select className="input mt-1" value={inst} onChange={(e) => setInst(e.target.value)}>{institutions.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>}
        <label className="w-full text-sm sm:w-auto">CSV or Excel file<input className="input mt-1" type="file" accept=".csv,.xlsx,.xls" onChange={(e) => setFile(e.target.files[0])} /></label>
        <button className="btn-ghost" disabled={!file} onClick={() => run(true)}>Preview and validate</button>
        <button className="btn" disabled={!file || !rep?.dryRun} onClick={() => run(false)}>Upload valid rows</button>
        <button className="btn-ghost" onClick={() => download('/students/template', {}, 'student-upload-template.csv')}>Download template</button>
      </div>
      <Alert>{err}</Alert>
      {rep && (
        <>
          <p className="text-sm"><b>{rep.summary.total}</b> rows: <Badge>OK</Badge> {rep.summary.ok} <Badge>WARNING</Badge> {rep.summary.warnings} <Badge>ERROR</Badge> {rep.summary.errors}
            {rep.dryRun ? ' (preview, nothing saved yet. Rows with errors are skipped on upload; warnings are saved and flagged.)' : ` Inserted ${rep.summary.inserted}.`}</p>
          {rep.rows.some((r) => r.issues.length) && <button className="btn-ghost" onClick={errorCsv}>Download row-level error report</button>}
          <Table columns={[{ label: 'Row', key: 'row' }, { label: 'APAAR ID', key: 'apaarId' }, { label: 'Status', render: (r) => <Badge>{r.status}</Badge> }, { label: 'Issues', render: (r) => r.issues.map((i) => i.message).join(' | ') || '-' }]} rows={rep.rows.filter((r) => r.status !== 'OK').slice(0, 200)} empty="Every row passed validation." />
        </>
      )}
    </div>
  );
}

export default function Students() {
  const user = useSelector((s) => s.auth.user);
  const canWrite = user.role !== 'AUDITOR';
  const isAicte = user.role === 'AICTE_ADMIN';
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState('list');
  const [edit, setEdit] = useState(null);
  const [hist, setHist] = useState(null);
  const { data, loading, error, reload } = useApi('/students', { q, page, limit: 15 });
  const insts = useApi('/institutions');
  const institutions = insts.data || [];
  const openHistory = async (s) => setHist({ s, rows: (await api.get(`/students/${s.id}/history`)).data });
  const tabs = [['list', 'Records'], ...(canWrite ? [['add', 'Add one student'], ['bulk', 'Bulk upload']] : [])];
  return (
    <>
      <h1 className="text-xl font-semibold sm:text-2xl">Students</h1>
      <div className="flex gap-1 border-b border-rule">{tabs.map(([k, l]) => <button key={k} onClick={() => { setTab(k); setEdit(null); }} className={`px-4 py-2 text-sm ${tab === k ? 'border-b-2 border-accent font-semibold' : 'text-ink/70'}`}>{l}</button>)}</div>
      {tab === 'add' && institutions.length > 0 && <Panel title="Add a student"><StudentForm institutions={institutions} isAicte={isAicte} onDone={reload} /></Panel>}
      {tab === 'bulk' && institutions.length > 0 && <Panel title="Bulk upload"><BulkUpload institutions={institutions} isAicte={isAicte} onDone={reload} /></Panel>}
      {tab === 'list' && (
        <>
          {edit && <Panel title={`Edit ${edit.apaarId}`} actions={<button className="btn-ghost" onClick={() => setEdit(null)}>Close</button>}><StudentForm key={edit.id} institutions={institutions} initial={edit} onDone={reload} /></Panel>}
          <Panel title="Records" actions={<input className="input sm:!w-56" placeholder="Search by APAAR ID prefix" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />}>
            <Alert>{error}</Alert>
            {loading && !data ? <p>Loading...</p> : (
              <>
                <Table columns={[
                  { label: 'APAAR ID', key: 'apaarId' }, { label: 'Name', key: 'name' }, { label: 'Course', key: 'course' }, { label: 'Year', key: 'academicYear' },
                  { label: 'Status', render: (r) => r.enrolmentStatus }, { label: 'Consent', render: (r) => r.consentStatus.replace('_', ' ').toLowerCase() },
                  { label: '', render: (r) => <span className="flex gap-2">{canWrite && <button className="text-accent underline" onClick={() => setEdit(r)}>Edit</button>}<button className="text-accent underline" onClick={() => openHistory(r)}>History</button>{canWrite && <button className="text-accent underline" onClick={() => download(`/students/${r.id}/certificate`, {}, `record-${r.apaarId}.pdf`)}>Certificate</button>}</span> },
                ]} rows={data?.data} empty="No students match. Add one or upload a file." />
                <Pager data={data} onPage={setPage} />
              </>
            )}
          </Panel>
          {hist && <Panel title={`Edit history for ${hist.s.apaarId}`} actions={<button className="btn-ghost" onClick={() => setHist(null)}>Close</button>}>
            <Table empty="No changes recorded." columns={[{ label: 'When', render: (r) => new Date(r.timestamp).toLocaleString() }, { label: 'Action', key: 'action' }, { label: 'By', key: 'user' },
              { label: 'Changed fields', render: (r) => r.before && r.after ? Object.keys(r.after).filter((k) => String(r.before[k]) !== String(r.after[k])).map((k) => `${k}: ${r.before[k]} → ${r.after[k]}`).join('; ') || '-' : '-' }]} rows={hist.rows} /></Panel>}
        </>
      )}
    </>
  );
}
