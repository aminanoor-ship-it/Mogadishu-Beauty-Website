import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useLoginFirst, useSession } from './session.jsx';

const shapes = {
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  mail: <path d="M3 6h18v12H3zM3 7l9 6 9-6" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1.5 1.5 0 0 1-1.5 1.5c-8 0-15-7-15-15A1.5 1.5 0 0 1 5 4z" />,
  pin: <><path d="M12 21.5s-7-6-7-11.5a7 7 0 0 1 14 0c0 5.5-7 11.5-7 11.5z" /><circle cx="12" cy="10" r="2.5" /></>,
  search: <path d="M4 11a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M16 16l4.5 4.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  edit: <path d="M4 20l1-4.5L16 4.5 19.5 8l-11 11z" />,
  eye: <><path d="M2.5 12S5.5 5.5 12 5.5 21.5 12 21.5 12 18.5 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  chevron: <path d="M6 9l6 6 6-6" />,
  star: <path d="M12 2.4l3.24 6.84 7.56.96-5.52 5.16 1.44 7.44L12 19.2l-6.72 3.6 1.44-7.44L1.2 10.2l7.56-.96z" />,
};

export const Icon = ({ name, size = 20 }) => (
  <svg className={`icon icon-${name}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name]}</svg>
);

const Logo = () => <Link to="/" className="logo"><img src="/logo.svg" alt="Mogadishu Beauty home" width="195" height="58" /></Link>;

const accountPage = { customer: ['/my-booking', 'My booking'], professional: ['/profile', 'Profile'], admin: ['/dashboard', 'Dashboard'] };

export function Header() {
  const { user, logout } = useSession();
  const navigate = useNavigate();
  const links = [['/', 'Home'], ['/services', 'Services'], ['/professionals', 'Professionals']];
  if (user) links.push(accountPage[user.role]);
  return (
    <header className="header">
      <div className="container">
        <Logo />
        <nav aria-label="Main">{links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}</nav>
        <div className="header-actions">
          {user && <button className="btn outline" onClick={() => logout().then(() => navigate('/'))}>Log out</button>}
          {user === null && <><Link className="btn outline" to="/login">Log in</Link><Link className="btn" to="/register">Register</Link></>}
        </div>
      </div>
    </header>
  );
}

export const Footer = ({ height }) => (
  <footer>
    <div className="footer-main" style={{ minHeight: height }}>
      <div className="container">
        <Logo />
        <address>
          <a href="mailto:info@mogadishubeauty.com"><Icon name="mail" size={24} />info@mogadishubeauty.com</a>
          <a href="tel:+252617700000"><Icon name="phone" size={24} />061 770 0000</a>
        </address>
        <nav aria-label="Footer">
          {[['/', 'Home'], ['/services', 'Services'], ['/professionals', 'Professionals']].map(([to, label]) =>
            <Link key={to} to={to}>{label}<Icon name="arrow" /></Link>)}
        </nav>
      </div>
    </div>
    <p className="credits">Designed by <b>Amina Noor, Asiya Ibrahim, Nacima Maxmud, Ilhan Omar, Sacdio Osman, Faiza Ibrahim</b></p>
  </footer>
);

export function Star({ kind, id, name, size = 20 }) {
  const { favorites, toggleFavorite } = useSession();
  const loginFirst = useLoginFirst();
  const saved = favorites[kind].includes(id);
  return (
    <button type="button" className="star" aria-pressed={saved} aria-label={`Save ${name}`} title={saved ? 'Saved' : 'Save'}
      onClick={() => loginFirst(() => toggleFavorite(kind, id))}><Icon name="star" size={size} /></button>
  );
}

// Seeded portraits are cut-outs standing on a coloured background; uploaded photos fill the frame
export function Portrait({ person, className = '', children }) {
  const cutout = person.photo?.startsWith('/images/person-');
  return (
    <div className={`portrait ${person.tone ?? ''} ${cutout ? 'cutout' : ''} ${className}`}>
      {person.photo ? <img src={person.photo} alt="" /> : <span className="initial" aria-hidden="true">{person.name[0]}</span>}
      {children}
    </div>
  );
}

export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} className="modal" aria-label={title} onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="modal-body">
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => ref.current.close()}><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Confirm({ title, text, action, onConfirm, onClose }) {
  const { submit, busy, error } = useSubmit(async () => { await onConfirm(); onClose(); });
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        <p className="muted">{text}</p>
        <FormError error={error} />
        <div className="modal-actions">
          <button type="button" className="btn outline" onClick={onClose}>Go back</button>
          <button className="btn" disabled={busy}>{action}</button>
        </div>
      </form>
    </Modal>
  );
}

export function useSubmit(work) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try { await work(event); } catch (err) { setError(err); } finally { setBusy(false); }
  };
  return { submit, busy, error };
}

export const FormError = ({ error }) => error ? <p className="form-error" role="alert">{error.message}</p> : null;

export function Field({ label, name, error, children, ...input }) {
  const bad = Boolean(name) && error?.field === name;
  return (
    <label className="field">
      <span>{label}</span>
      {children ?? <input name={name} aria-invalid={bad} {...input} />}
    </label>
  );
}

export function PasswordField({ label = 'Password', error, ...input }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="field">
      <label htmlFor="password">{label}</label>
      <div className="with-icon">
        <input id="password" name="password" type={visible ? 'text' : 'password'} required aria-invalid={error?.field === 'password'} {...input} />
        <button type="button" aria-label="Show password" aria-pressed={visible} onClick={() => setVisible(!visible)}><Icon name="eye" size={24} /></button>
      </div>
    </div>
  );
}

export const Select = ({ children, ...props }) => (
  <div className="with-icon"><select {...props}>{children}</select><Icon name="chevron" size={24} /></div>
);

export function SkillPicker({ categories = [], value, onChange }) {
  const toggle = (slug) => onChange(value.includes(slug) ? value.filter((s) => s !== slug) : [...value, slug]);
  return (
    <fieldset className="field">
      <legend>My skills</legend>
      <div className="chips">
        {categories.map((c) => (
          <button key={c.slug} type="button" aria-pressed={value.includes(c.slug)} onClick={() => toggle(c.slug)}>{c.skill}</button>
        ))}
      </div>
    </fieldset>
  );
}

export const Status = ({ error, loading }) =>
  error ? <p className="status" role="alert">{error.message}</p> : loading ? <p className="status" role="status">Loading…</p> : null;
