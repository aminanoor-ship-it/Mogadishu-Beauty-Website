import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useSession } from '../session.jsx';
import { Field, FormError, PasswordField, useSubmit } from '../ui.jsx';
import { HeroArch } from './Home.jsx';

export const homeFor = { customer: '/', professional: '/profile', admin: '/dashboard' };

const LoginLayout = ({ children }) => (
  <div className="split login">
    <div className="split-art"><HeroArch /></div>
    <div className="split-form">{children}</div>
  </div>
);

export function Login() {
  const { user, setUser } = useSession();
  const { state } = useLocation();
  const { submit, busy, error } = useSubmit(async (e) => {
    setUser((await api('/auth/login', 'POST', Object.fromEntries(new FormData(e.target)))).user);
  });
  if (user) return <Navigate to={state?.from ?? homeFor[user.role]} replace />;
  return (
    <LoginLayout>
      <form onSubmit={submit}>
        <h1>Log in</h1>
        <p className="muted">Book an appointment or manage the ones you have.</p>
        <Field label="Email or phone number" name="login" placeholder="you@example.com" autoComplete="username" required error={error} />
        <PasswordField placeholder="Your password" autoComplete="current-password" error={error} />
        <Link className="text-link forgot" to="/forgot-password">Forgot password?</Link>
        <FormError error={error} />
        <button className="btn wide" disabled={busy}>Log in</button>
        <p className="switch">New to Mogadishu Beauty? <Link className="text-link" to="/register" state={state}>Register</Link></p>
      </form>
    </LoginLayout>
  );
}

export function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const { submit, busy, error } = useSubmit(async (e) => {
    await api('/auth/forgot-password', 'POST', Object.fromEntries(new FormData(e.target)));
    setSent(true);
  });
  return (
    <LoginLayout>
      <form onSubmit={submit}>
        <h1>Forgot password</h1>
        {sent ? <p className="muted" role="status">If this email has an account, a link to choose a new password is on its way.</p> : <>
          <p className="muted">We will email you a link to choose a new one.</p>
          <Field label="Email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required error={error} />
          <FormError error={error} />
          <button className="btn wide" disabled={busy}>Send link</button>
        </>}
        <p className="switch"><Link className="text-link" to="/login">Back to log in</Link></p>
      </form>
    </LoginLayout>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { submit, busy, error } = useSubmit(async (e) => {
    await api('/auth/reset-password', 'POST', { token: params.get('token') ?? '', password: new FormData(e.target).get('password') });
    navigate('/login', { replace: true });
  });
  return (
    <LoginLayout>
      <form onSubmit={submit}>
        <h1>New password</h1>
        <p className="muted">Choose a new password, then log in with it.</p>
        <PasswordField label="New password" placeholder="At least 8 characters" minLength={8} autoComplete="new-password" error={error} />
        <FormError error={error} />
        <button className="btn wide" disabled={busy}>Save password</button>
      </form>
    </LoginLayout>
  );
}
