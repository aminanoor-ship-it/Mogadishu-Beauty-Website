import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, useApi, when } from '../api.js';
import { Confirm, Status } from '../ui.jsx';

const statusText = { pending: 'Waiting for reply', confirmed: 'Confirmed', declined: 'Declined' };

export default function MyBooking() {
  const { data, error, reload } = useApi('/bookings');
  const [cancelling, setCancelling] = useState(null);
  return (
    <div className="container page">
      <h1>My booking</h1>
      <Status error={error} loading={!data} />
      {data?.length === 0 && <p className="muted">You have no bookings yet. <Link className="text-link" to="/services">See services</Link></p>}
      <div className="bookings">
        {data?.map((b) => (
          <article key={b.id} className="card booking">
            <img className="photo" src={b.image} alt="" />
            <dl>
              <div><dt>Type</dt><dd>{b.type}</dd><dd className="note">{when(b.appointmentAt)}</dd></div>
              <div><dt>Professional</dt><dd>{b.professional}</dd><dd className="note">{statusText[b.status]}</dd></div>
              <div><dt>Price</dt><dd>{money(b.price)}</dd></div>
            </dl>
            <button className="btn outline" onClick={() => setCancelling(b)}>{b.status === 'declined' ? 'Remove' : 'Cancel'}</button>
          </article>
        ))}
      </div>
      {cancelling && (
        <Confirm title={cancelling.status === 'declined' ? 'Remove booking?' : 'Cancel booking?'} action="Yes" onClose={() => setCancelling(null)}
          text={`${cancelling.service} with ${cancelling.professional}, ${when(cancelling.appointmentAt)}.`}
          onConfirm={async () => { await api(`/bookings/${cancelling.id}/cancel`, 'POST'); reload(); }} />
      )}
    </div>
  );
}
