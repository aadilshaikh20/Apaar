import { useState } from 'react';
import api, { errMsg } from '../api';
import { Alert, Badge, Field, Panel, Table } from '../components/ui';

/** Public page: the student proves identity with APAAR ID + date of birth (swap for OTP/DigiLocker in production). */
export default function Consent() {
  const [id, setId] = useState({ apaarId: '', dob: '' });
  const [list, setList] = useState(null);
  const [grant, setGrant] = useState({ verifierEmail: '', days: 30 });
  const [msg, setMsg] = useState(null);
  const run = async (fn, ok) => {
    try { await fn(); setMsg({ tone: 'ok', text: ok }); await load(); } catch (e) { setMsg({ tone: 'error', text: e.response?.data?.issues?.map((i) => i.message).join(', ') || errMsg(e) }); }
  };
  const load = async () => setList((await api.post('/consent/list', id)).data);
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 sm:space-y-5 sm:p-6">
      <header><a href="/login" className="text-sm text-accent underline">Staff sign in</a><h1 className="mt-2 text-2xl font-semibold">Who can verify your academic record?</h1>
        <p className="text-sm text-ink/70">Enter your APAAR ID and date of birth. Nobody can verify your record unless you allow them here, and you can withdraw permission at any time.</p></header>
      <Panel title="Your details">
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="APAAR ID"><input className="input" inputMode="numeric" maxLength={12} value={id.apaarId} onChange={(e) => setId({ ...id, apaarId: e.target.value })} /></Field>
          <Field label="Date of birth"><input className="input" type="date" value={id.dob} onChange={(e) => setId({ ...id, dob: e.target.value })} /></Field>
          <button className="btn mt-6" onClick={() => run(load, 'Showing your permissions.')}>Show my permissions</button>
        </div>
      </Panel>
      <Alert tone={msg?.tone}>{msg?.text}</Alert>
      {list && (
        <>
          <Panel title="Allow a verifier">
            <div className="grid items-end gap-4 md:grid-cols-3">
              <Field label="Verifier email"><input className="input" type="email" value={grant.verifierEmail} onChange={(e) => setGrant({ ...grant, verifierEmail: e.target.value })} /></Field>
              <Field label="Allow for (days)"><input className="input" type="number" min="1" max="365" value={grant.days} onChange={(e) => setGrant({ ...grant, days: +e.target.value })} /></Field>
              <button className="btn" onClick={() => run(() => api.post('/consent/grant', { ...id, ...grant }), 'Permission granted.')}>Grant permission</button>
            </div>
          </Panel>
          <Panel title="Your permissions">
            <Table empty="You have not granted anyone permission." columns={[{ label: 'Verifier', render: (r) => `${r.grantedTo?.name} (${r.grantedTo?.email})` }, { label: 'Expires', render: (r) => new Date(r.expiresAt).toLocaleDateString() },
              { label: 'Status', render: (r) => <Badge>{r.revoked ? 'ERROR' : new Date(r.expiresAt) < new Date() ? 'WARNING' : 'OK'}</Badge> },
              { label: '', render: (r) => !r.revoked && <button className="text-accent underline" onClick={() => run(() => api.post('/consent/revoke', { ...id, consentId: r.id }), 'Permission withdrawn.')}>Withdraw</button> }]} rows={list} />
          </Panel>
        </>
      )}
    </div>
  );
}
