import { useDeferredValue, useState } from 'react';
import { NavLink, Navigate, useParams } from 'react-router-dom';
import { api, phone, useApi } from '../api.js';
import { Confirm, Field, FormError, Icon, Modal, Status, useSubmit } from '../ui.jsx';

export default function Dashboard() {
  const { group } = useParams();
  if (!['customers', 'professionals'].includes(group)) return <Navigate to="/dashboard/customers" replace />;
  return (
    <div className="dashboard">
      <aside>
        <h2>Admin</h2>
        <nav aria-label="Admin">
          <NavLink to="/dashboard/customers">Manage customers</NavLink>
          <NavLink to="/dashboard/professionals">Manage professionals</NavLink>
        </nav>
      </aside>
      <People key={group} group={group} />
    </div>
  );
}

function People({ group }) {
  const [search, setSearch] = useState('');
  const { data, error, reload } = useApi(`/admin/${group}?q=${encodeURIComponent(useDeferredValue(search))}`);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  return (
    <section className="people">
      <div className="people-head">
        <h1>{group === 'customers' ? 'Customers' : 'Professionals'}</h1>
        <label className="search"><Icon name="search" /><input type="search" placeholder={`Search ${group}`} aria-label={`Search ${group}`}
          value={search} onChange={(e) => setSearch(e.target.value)} /></label>
      </div>
      <Status error={error} loading={!data} />
      {data && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Action</th></tr></thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td><td>{u.email}</td>
                  <td><div>
                    <button className="icon-btn" aria-label={`Delete ${u.name}`} title="Delete" onClick={() => setDeleting(u)}><Icon name="close" /></button>
                    <button className="icon-btn" aria-label={`Edit ${u.name}`} title="Edit" onClick={() => setEditing(u)}><Icon name="edit" /></button>
                  </div></td>
                </tr>
              ))}
              {!data.length && <tr><td colSpan="3">No {group} found</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {editing && <EditPerson group={group} person={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      {deleting && <Confirm title={`Delete ${deleting.name}?`} text="The account and all of its bookings will be deleted. This cannot be undone."
        action="Delete" onClose={() => setDeleting(null)} onConfirm={async () => { await api(`/admin/${group}/${deleting.id}`, 'DELETE'); reload(); }} />}
    </section>
  );
}

function EditPerson({ group, person, onClose, onSaved }) {
  const { submit, busy, error } = useSubmit(async (e) => {
    await api(`/admin/${group}/${person.id}`, 'PUT', Object.fromEntries(new FormData(e.target)));
    onSaved();
  });
  return (
    <Modal title={`Edit ${person.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Full name" name="name" defaultValue={person.name} required error={error} />
        <Field label="Phone number" name="phone" type="tel" defaultValue={phone(person.phone)} required error={error} />
        <Field label="Email" name="email" type="email" defaultValue={person.email} required error={error} />
        <FormError error={error} />
        <div className="modal-actions">
          <button type="button" className="btn outline" onClick={onClose}>Go back</button>
          <button className="btn" disabled={busy}>Save</button>
        </div>
      </form>
    </Modal>
  );
}
