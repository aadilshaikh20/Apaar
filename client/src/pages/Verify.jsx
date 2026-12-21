import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSelector } from 'react-redux';
import api, { errMsg, useApi } from '../api';
import { Alert, Badge, Field, Pager, Panel, Table } from '../components/ui';

const schema = z.object({ apaarId: z.string().regex(/^\d{12}$/, 'APAAR ID must be 12 digits'), purpose: z.string().min(5, 'Describe the purpose (at least 5 characters)') });
export default function Verify() {
  const role = useSelector((s) => s.auth.user.role);
  const [page, setPage] = useState(1);
  const log = useApi('/verification', { page, limit: 10 });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });
  const [res, setRes] = useState(null);
  const submit = async (v) => {
    setRes(null);
    try { setRes({ ok: (await api.post('/verification', v)).data }); } catch (e) { setRes({ err: errMsg(e) }); }
    log.reload();
  };
  return (
    <>
      <h1 className="text-xl font-semibold sm:text-2xl">Verify a student record</h1>
      {role === 'VERIFIER' && (
        <Panel title="New verification request">
          <p className="mb-3 text-sm text-ink/70">Verification works only if the student has granted you consent. Every request is logged.</p>
          <form onSubmit={handleSubmit(submit)} className="grid items-start gap-4 md:grid-cols-[1fr_2fr_auto]" noValidate>
            <Field label="APAAR ID" error={errors.apaarId?.message}><input className="input" inputMode="numeric" maxLength={12} {...register('apaarId')} /></Field>
            <Field label="Purpose" error={errors.purpose?.message}><input className="input" placeholder="e.g. Employment background check" {...register('purpose')} /></Field>
            <button className="btn mt-6" disabled={isSubmitting}>Verify</button>
          </form>
          <div className="mt-4"><Alert>{res?.err}</Alert>
            {res?.ok && <dl className="grid grid-cols-2 gap-2 rounded-sm bg-accent-soft p-4 text-sm md:grid-cols-3">
              <div><dt className="text-ink/60">Record</dt><dd className="font-semibold">Valid and untampered</dd></div>
              {[['Name', 'name'], ['Institution', 'institution'], ['Course', 'course'], ['Academic year', 'academicYear'], ['Enrolment status', 'enrolmentStatus']].map(([l, k]) => <div key={k}><dt className="text-ink/60">{l}</dt><dd className="font-semibold">{res.ok[k]}</dd></div>)}
            </dl>}
          </div>
        </Panel>
      )}
      <Panel title={role === 'VERIFIER' ? 'Your requests' : 'All verification requests'}>
        <Table empty="No requests yet." columns={[{ label: 'When', render: (r) => new Date(r.createdAt).toLocaleString() }, ...(role !== 'VERIFIER' ? [{ label: 'Verifier', render: (r) => r.verifier?.email }] : []), { label: 'APAAR ID', key: 'apaarId' }, { label: 'Purpose', key: 'purpose' }, { label: 'Outcome', render: (r) => <Badge>{r.outcome === 'VERIFIED' ? 'OK' : 'ERROR'}</Badge> }, { label: 'Detail', key: 'outcome' }]} rows={log.data?.data} />
        <Pager data={log.data} onPage={setPage} />
      </Panel>
    </>
  );
}
