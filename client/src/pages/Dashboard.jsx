import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApi } from '../api';
import { useLiveUpdates } from '../socket';
import { Alert, Badge, Panel, Stat, Table } from '../components/ui';

const COLORS = { approved: '#8A97A8', actual: '#0B6E6E' };
const Chart = ({ data, xKey }) => (
  <ResponsiveContainer width="100%" height={300}>
    <BarChart data={data}><CartesianGrid strokeDasharray="3 3" stroke="#CBD3DC" /><XAxis dataKey={xKey} tick={{ fontSize: 11 }} interval={0} angle={-25} textAnchor="end" height={70} /><YAxis tick={{ fontSize: 11 }} width={40} /><Tooltip /><Legend />
      <Bar dataKey="approved" name="Approved intake" fill={COLORS.approved} /><Bar dataKey="actual" name="Active enrolment" fill={COLORS.actual} /></BarChart>
  </ResponsiveContainer>
);

function National() {
  const [f, setF] = useState({ state: '', academicYear: '' });
  const { data, loading, error, reload } = useApi('/dashboard/aicte', f);
  const inst = useApi('/institutions');
  useLiveUpdates(useCallback(() => reload(), [reload]));
  const states = [...new Set((inst.data || []).map((i) => i.state))].sort();
  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <h1 className="w-full text-xl font-semibold sm:mr-auto sm:w-auto sm:text-2xl">National overview</h1>
        <label className="w-full text-sm sm:w-auto">State<select className="input mt-1" value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}><option value="">All states</option>{states.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="w-full text-sm sm:w-auto">Academic year<select className="input mt-1" value={f.academicYear} onChange={(e) => setF({ ...f, academicYear: e.target.value })}><option value="">All years</option>{['2022-23', '2023-24', '2024-25'].map((y) => <option key={y}>{y}</option>)}</select></label>
      </div>
      <Alert>{error}</Alert>
      {loading && !data ? <p>Loading dashboard...</p> : data && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-5">
            <Stat label="Institutions" value={data.totals.institutions} /><Stat label="Student records" value={data.totals.students.toLocaleString()} />
            <Stat label="Approved intake" value={data.totals.approvedIntake.toLocaleString()} /><Stat label="Active enrolment" value={data.totals.activeEnrolment.toLocaleString()} />
            <Stat label="Seats over intake" value={data.totals.overIntakeSeats} tone={data.totals.overIntakeSeats ? 'bad' : undefined} />
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Intake vs enrolment by state"><Chart data={data.byState} xKey="name" /></Panel>
            <Panel title="Student records by academic year">
              <ResponsiveContainer width="100%" height={280}><LineChart data={data.trend}><CartesianGrid strokeDasharray="3 3" stroke="#CBD3DC" /><XAxis dataKey="year" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip /><Line dataKey="students" stroke="#0B6E6E" strokeWidth={2} /></LineChart></ResponsiveContainer>
            </Panel>
          </div>
          <Panel title="Top institutions: intake vs enrolment"><Chart data={data.byInstitution.map((x) => ({ ...x, name: x.name.slice(0, 22) }))} xKey="name" /></Panel>
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Over-intake alerts">
              <Table empty="No institution is over its approved intake." columns={[{ label: 'Institution', key: 'institution' }, { label: 'Course', key: 'course' }, { label: 'Year', key: 'year' }, { label: 'Approved', key: 'approved' }, { label: 'Actual', key: 'actual' }, { label: 'Over', render: (r) => <Badge>{'+' + r.over}</Badge> }]} rows={data.overIntakeAlerts} />
            </Panel>
            <Panel title="Flagged institutions (risk score)">
              <Table empty="No institution is currently flagged." columns={[{ label: 'Institution', key: 'institution' }, { label: 'Score', key: 'score' }, { label: 'Level', render: (r) => <Badge>{r.level}</Badge> }, { label: 'Why', render: (r) => <ul className="list-disc pl-4 text-xs">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul> }]} rows={data.flagged} />
            </Panel>
          </div>
        </>
      )}
    </>
  );
}

function Institution() {
  const { data, loading, error, reload } = useApi('/dashboard/institution');
  useLiveUpdates(useCallback(() => reload(), [reload]));
  if (loading && !data) return <p>Loading dashboard...</p>;
  return (
    <>
      <h1 className="text-xl font-semibold sm:text-2xl">Your institution</h1>
      <Alert>{error}</Alert>
      {data && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-5">
            <Stat label="Student records" value={data.totals.students} /><Stat label="Approved intake" value={data.totals.approvedIntake} />
            <Stat label="Active enrolment" value={data.totals.activeEnrolment} /><Stat label="Seat utilisation" value={data.totals.seatUtilisation + '%'} tone={data.totals.seatUtilisation > 100 ? 'bad' : undefined} />
            <Stat label="Pending validation issues" value={data.totals.openIssues} tone={data.totals.openIssues ? 'warn' : undefined} />
          </div>
          {data.risk && <Panel title="Risk assessment"><p className="mb-2">Score <b>{data.risk.score}</b> <Badge>{data.risk.level}</Badge></p><ul className="list-disc pl-5 text-sm">{data.risk.reasons.length ? data.risk.reasons.map((r) => <li key={r}>{r}</li>) : <li>No risk signals detected.</li>}</ul></Panel>}
          <Panel title="Seat utilisation by course and year"><Chart data={data.courses.map((c) => ({ ...c, label: `${c.course.slice(0, 14)} ${c.year}` }))} xKey="label" /></Panel>
          <Panel title="Open issues by type"><Table empty="No open issues." columns={[{ label: 'Type', key: 'type' }, { label: 'Count', key: 'count' }]} rows={data.issuesByType} /></Panel>
        </>
      )}
    </>
  );
}
export default function Dashboard() {
  const role = useSelector((s) => s.auth.user.role);
  return role === 'INSTITUTION_ADMIN' ? <Institution /> : <National />;
}
