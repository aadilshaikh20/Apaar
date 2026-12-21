import { useParams } from 'react-router-dom';
import { useApi } from '../api';

export default function PublicVerify() {
  const { token } = useParams();
  const { data, loading, error } = useApi(`/public/verify/${token}`);
  const ok = data?.valid;
  return (
    <div className="mx-auto min-h-dvh max-w-lg p-4 sm:p-6">
      <h1 className="mb-4 text-xl font-semibold">AICTE record verification</h1>
      {loading ? <p>Checking record...</p> : error ? <p role="alert" className="text-danger">{error}</p> : (
        <div className={`border-l-4 p-5 ${ok ? 'border-accent bg-accent-soft' : 'border-danger bg-danger-soft'}`} role="status">
          <p className="text-lg font-semibold">{ok ? 'This record is valid' : 'This record could not be verified'}</p>
          {ok ? (
            <dl className="mt-3 space-y-1 text-sm">
              {[['APAAR ID', 'apaarId'], ['Name', 'name'], ['Institution', 'institution'], ['Course', 'course'], ['Academic year', 'academicYear'], ['Enrolment status', 'enrolmentStatus']].map(([l, k]) => <div key={k} className="flex gap-2"><dt className="w-28 shrink-0 text-ink/60 sm:w-36">{l}</dt><dd className="font-medium">{data[k]}</dd></div>)}
            </dl>
          ) : <p className="mt-2 text-sm">{data?.reason}</p>}
        </div>
      )}
      <p className="mt-4 text-xs text-ink/60">Identifiers are partly masked. Full details are released only to verifiers the student has approved.</p>
    </div>
  );
}
