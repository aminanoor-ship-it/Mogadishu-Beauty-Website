import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, phone, useApi, when } from '../api.js';
import { useSession } from '../session.jsx';
import { Field, FormError, Icon, Portrait, Select, SkillPicker, Status, useSubmit } from '../ui.jsx';

export default function ManageProfile() {
  const { user } = useSession();
  const profile = useApi(`/professionals/${user.id}`);
  const categories = useApi('/categories');
  const districts = useApi('/districts');
  const p = profile.data;
  const error = profile.error ?? categories.error ?? districts.error;
  if (!p || !categories.data || !districts.data) {
    return (
      <div className="container page">
        <Status error={error} loading />
      </div>
    );
  }

  return (
    <div className="container page manage">
      <div className="heading-row">
        <h1>Manage profile</h1>
        <Link className="more" to="/profile">
          See my profile<Icon name="arrow" />
        </Link>
      </div>
      <Bookings />
      <Details
        p={p}
        categories={categories.data}
        districts={districts.data}
        onSaved={profile.reload}
      />
      <Prices p={p} reload={profile.reload} />
      <Designs p={p} reload={profile.reload} />
    </div>
  );
}

function Bookings() {
  const { data, error, reload } = useApi('/me/bookings');
  const [problem, setProblem] = useState(null);
  const answer = async (id, status) => {
    setProblem(null);
    try {
      await api(`/me/bookings/${id}`, 'PUT', { status });
    } catch (err) {
      setProblem(err);
    }
    reload();
  };
  return (
    <section className="card">
      <h2>Bookings</h2>
      <Status error={error} loading={!data} />
      <FormError error={problem} />
      {data?.length === 0 && <p className="muted">No bookings yet.</p>}
      <ul className="rows">
        {data?.map((b) => (
          <li key={b.id}>
            <span>
              <b>{b.service}, {money(b.price)}</b>
              {when(b.appointmentAt)}
            </span>
            <span>
              <b>{b.customer}</b>
              <a href={`tel:${b.phone}`}>{phone(b.phone)}</a>
            </span>
            <span className="row-actions">
              {b.status === 'pending' ? (
                <button
                  className="btn"
                  onClick={() => answer(b.id, 'confirmed')}
                >
                  Accept
                </button>
              ) : (
                <b>Confirmed</b>
              )}
              <button
                className="btn outline"
                onClick={() => answer(b.id, 'declined')}
              >
                Decline
              </button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Details({ p, categories, districts, onSaved }) {
  const { user, setUser } = useSession();
  const [skills, setSkills] = useState(p.categories.map((c) => c.slug));
  const [saved, setSaved] = useState(false);
  const { submit, busy, error } = useSubmit(async (e) => {
    setSaved(false);
    const data = Object.fromEntries(new FormData(e.target));
    await api('/me/profile', 'PUT', { ...data, skills });
    setUser({ ...user, name: data.name });
    onSaved();
    setSaved(true);
  });
  const photo = useSubmit(async (e) => {
    const form = new FormData();
    form.set('image', e.target.files[0]);
    await api('/me/photo', 'POST', form);
    onSaved();
  });
  return (
    <section className="card">
      <h2>My details</h2>
      <div className="details">
        <div>
          <Portrait person={p} className="square" />
          <label className="btn outline file">
            Change photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={photo.submit}
              disabled={photo.busy}
            />
          </label>
          <FormError error={photo.error} />
        </div>
        <form onSubmit={submit}>
          <Field
            label="Full name"
            name="name"
            defaultValue={p.name}
            required
            error={error}
          />
          <div className="two">
            <Field
              label="Phone number"
              name="phone"
              type="tel"
              defaultValue={phone(p.phone)}
              required
              error={error}
            />
            <Field
              label="Email"
              name="email"
              type="email"
              defaultValue={p.email}
              required
              error={error}
            />
          </div>
          <SkillPicker
            categories={categories}
            value={skills}
            onChange={setSkills}
          />
          <Field label="District">
            <Select
              name="districtId"
              defaultValue={districts.find((d) => d.name === p.district)?.id}
            >
              {districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <p className="muted small">
            Removing a skill also removes its prices.
          </p>
          <FormError error={error} />
          <button className="btn" disabled={busy}>Save</button>
          {saved && <span className="saved" role="status">Saved</span>}
        </form>
      </div>
    </section>
  );
}

const SkillSelect = ({ p }) => (
  <Field label="Skill">
    <Select name="categoryId">
      {p.categories.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </Select>
  </Field>
);

function useRemove(url, reload) {
  const [error, setError] = useState(null);
  const remove = async (id) => {
    setError(null);
    try {
      await api(`${url}/${id}`, 'DELETE');
    } catch (err) {
      setError(err);
    }
    reload();
  };
  return [remove, error];
}

function Prices({ p, reload }) {
  const [remove, removeError] = useRemove('/me/prices', reload);
  const { submit, busy, error } = useSubmit(async (e) => {
    const form = e.target;
    await api('/me/prices', 'POST', Object.fromEntries(new FormData(form)));
    form.reset();
    reload();
  });
  return (
    <section className="card">
      <h2>My prices</h2>
      <FormError error={removeError} />
      <ul className="rows">
        {p.prices.map((x) => (
          <li key={x.id}>
            <span>
              <b>{x.name}</b>
            </span>
            <span>{money(x.price)}</span>
            <span className="row-actions">
              <button
                className="icon-btn"
                aria-label={`Delete ${x.name}`}
                onClick={() => remove(x.id)}
              >
                <Icon name="close" />
              </button>
            </span>
          </li>
        ))}
      </ul>
      <form className="add" onSubmit={submit}>
        <SkillSelect p={p} />
        <Field
          label="Service name"
          name="name"
          placeholder="Simple henna"
          required
          maxLength={80}
          error={error}
        />
        <Field
          label="Price ($)"
          name="price"
          type="number"
          min="0.01"
          step="0.01"
          required
          error={error}
        />
        <button className="btn" disabled={busy}>Add price</button>
      </form>
      <FormError error={error} />
    </section>
  );
}

function Designs({ p, reload }) {
  const [remove, removeError] = useRemove('/me/designs', reload);
  const { submit, busy, error } = useSubmit(async (e) => {
    const form = e.target;
    await api('/me/designs', 'POST', new FormData(form));
    form.reset();
    reload();
  });
  return (
    <section className="card">
      <h2>My design gallery</h2>
      <FormError error={removeError} />
      <ul className="rows">
        {p.designs.map((d) => (
          <li key={d.id}>
            <span className="thumb">
              <img src={d.image} alt="" />
              <b>{d.title}</b>
            </span>
            <span>{money(d.price)}</span>
            <span className="row-actions">
              <button
                className="icon-btn"
                aria-label={`Delete ${d.title}`}
                onClick={() => remove(d.id)}
              >
                <Icon name="close" />
              </button>
            </span>
          </li>
        ))}
      </ul>
      <form className="add" onSubmit={submit}>
        <SkillSelect p={p} />
        <Field
          label="Title"
          name="title"
          placeholder="Henna design"
          required
          maxLength={80}
          error={error}
        />
        <Field
          label="Price ($)"
          name="price"
          type="number"
          min="0.01"
          step="0.01"
          required
          error={error}
        />
        <Field
          label="Photo"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          error={error}
        />
        <button className="btn" disabled={busy}>Add design</button>
      </form>
      <FormError error={error} />
    </section>
  );
}
