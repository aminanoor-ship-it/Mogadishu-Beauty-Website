import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { api, useApi } from '../api.js';
import { useSession } from '../session.jsx';
import { Field, FormError, PasswordField, Select, SkillPicker, useSubmit } from '../ui.jsx';
import { homeFor } from './Login.jsx';

export default function Register() {
  const { user, setUser } = useSession();
  const { state } = useLocation();
  const [role, setRole] = useState('customer');
  const [skills, setSkills] = useState([]);
  const categories = useApi('/categories');
  const districts = useApi('/districts');
  const pro = role === 'professional';
  const { submit, busy, error } = useSubmit(async (e) => {
    const data = { ...Object.fromEntries(new FormData(e.target)), role };
    if (pro) data.skills = skills;
    setUser((await api('/auth/register', 'POST', data)).user);
  });
  if (user) return <Navigate to={state?.from ?? homeFor[user.role]} replace />;
  return (
    <div className={`split register ${role}`}>
      <div className="split-art">
        <h2>{pro ? <>Turn your skill into<br />your own work</> : <>Find a professional<br />you can trust</>}</h2>
        <div className="trio">
          <img src="/images/person-rose.webp" alt="" /><img src="/images/person-navy.webp" alt="" /><img src="/images/person-olive.webp" alt="" />
        </div>
      </div>
      <div className="split-form">
        <form onSubmit={submit}>
          <h1>Register</h1>
          <p className="muted">{pro ? 'Create your profile so customers can find and book you.' : 'Create an account to book henna, makeup, hair and skincare.'}</p>
          <fieldset className="field">
            <legend>I want to</legend>
            <div className="choice">
              <button type="button" aria-pressed={!pro} onClick={() => setRole('customer')}>Book services</button>
              <button type="button" aria-pressed={pro} onClick={() => setRole('professional')}>Offer my skills</button>
            </div>
          </fieldset>
          <Field label="Full name" name="name" placeholder="Your name" autoComplete="name" required maxLength={100} error={error} />
          <Field label="Phone number" name="phone" type="tel" placeholder="061 000 0000" autoComplete="tel" required error={error} />
          <Field label="Email" name="email" type="email" placeholder="you@example.com" autoComplete="email" required error={error} />
          {pro && <>
            <SkillPicker categories={categories.data} value={skills} onChange={setSkills} />
            <Field label="District">
              <Select name="districtId" required defaultValue="">
                <option value="" disabled>Choose your district</option>
                {districts.data?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
          </>}
          <PasswordField placeholder="At least 8 characters" minLength={8} autoComplete="new-password" error={error} />
          <FormError error={error} />
          <button className="btn wide" disabled={busy}>Register</button>
          <p className="switch">Already have an account? <Link className="text-link" to="/login" state={state}>Log in</Link></p>
        </form>
      </div>
    </div>
  );
}
