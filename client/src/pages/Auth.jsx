import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { login } from '../store';
import api, { errMsg } from '../api';
import { Alert, Field } from '../components/ui';
import Logo from '../components/Logo';

const loginSchema = z.object({ email: z.string().email('Enter a valid email'), password: z.string().min(1, 'Enter your password') });

export default function Auth() {
  const { user, status, error } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [mode, setMode] = useState('login');
  const [msg, setMsg] = useState({ tone: 'ok', text: '' });
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(loginSchema) });
  const [reset, setReset] = useState({ email: '', token: '', password: '' });
  if (user) return <Navigate to="/" replace />;

  const forgot = async () => {
    try {
      const { data } = await api.post('/auth/forgot-password', { email: reset.email });
      setReset((r) => ({ ...r, token: data.devResetToken || r.token }));
      setMsg({ tone: 'ok', text: data.message + (data.devResetToken ? ' (Dev mode: token pre-filled.)' : '') });
      setMode('reset');
    } catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); }
  };
  const doReset = async () => {
    try { await api.post('/auth/reset-password', { token: reset.token, password: reset.password }); setMsg({ tone: 'ok', text: 'Password updated. Sign in with the new password.' }); setMode('login'); }
    catch (e) { setMsg({ tone: 'error', text: e.response?.data?.issues?.map((i) => i.message).join(', ') || errMsg(e) }); }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <div className="mb-auto"><Logo size={48} /></div>
        <h1 className="max-w-md text-3xl font-bold leading-tight xl:text-4xl">One identifier. One verified record per student.</h1>
        <p className="mt-4 max-w-md text-white/75">Institutions upload by APAAR ID, the registry validates, and authorised parties verify with the student's consent.</p>
      </div>
      <div className="flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Logo light={false} /></div>
          <h2 className="mb-1 text-2xl font-semibold">{mode === 'login' ? 'Sign in' : mode === 'forgot' ? 'Reset your password' : 'Choose a new password'}</h2>
          <p className="mb-5 text-sm text-ink/70">Student? <a className="font-medium text-accent underline" href="/consent">Manage who can verify your record</a></p>
          <Alert tone={msg.tone}>{msg.text}</Alert>
          {mode === 'login' && (
            <form onSubmit={handleSubmit((v) => dispatch(login(v)))} className="space-y-4" noValidate>
              <Alert>{error}</Alert>
              <Field label="Email" error={errors.email?.message}><input className="input" type="email" autoComplete="username" {...register('email')} /></Field>
              <Field label="Password" error={errors.password?.message}><input className="input" type="password" autoComplete="current-password" {...register('password')} /></Field>
              <button className="btn w-full" disabled={status === 'loading'}>{status === 'loading' ? 'Signing in...' : 'Sign in'}</button>
              <button type="button" className="text-sm text-accent underline" onClick={() => { setMode('forgot'); setMsg({ text: '' }); }}>Forgot password?</button>
            </form>
          )}
          {mode === 'forgot' && (
            <div className="space-y-4">
              <Field label="Account email"><input className="input" type="email" value={reset.email} onChange={(e) => setReset({ ...reset, email: e.target.value })} /></Field>
              <button className="btn w-full" onClick={forgot}>Send reset link</button>
              <button className="text-sm text-accent underline" onClick={() => setMode('login')}>Back to sign in</button>
            </div>
          )}
          {mode === 'reset' && (
            <div className="space-y-4">
              <Field label="Reset token"><input className="input" value={reset.token} onChange={(e) => setReset({ ...reset, token: e.target.value })} /></Field>
              <Field label="New password (8+ characters, a letter and a digit)"><input className="input" type="password" value={reset.password} onChange={(e) => setReset({ ...reset, password: e.target.value })} /></Field>
              <button className="btn w-full" onClick={doReset}>Update password</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
