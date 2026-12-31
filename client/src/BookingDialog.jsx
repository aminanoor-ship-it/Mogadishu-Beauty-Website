import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, useApi, when } from './api.js';
import { useLoginFirst, useSession } from './session.jsx';
import { Field, FormError, Modal, Select, Status, useSubmit } from './ui.jsx';

const times = Array.from({ length: 25 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Africa/Mogadishu' });

/*
 * What is being booked:
 *   { item: { priceId | designId, name, price, professional } }  one exact service
 *   { category } or { professional }                            the customer chooses in the window
 */
function BookingDialog({ target, onClose }) {
  const { user } = useSession();
  const [booked, setBooked] = useState(null);
  if (user.role !== 'customer') {
    return <Modal title="Book" onClose={onClose}><p className="muted">Only customer accounts can book. This is the button customers use to book.</p></Modal>;
  }
  if (booked) {
    return (
      <Modal title="Booking sent" onClose={onClose}>
        <p className="muted">{booked.name} with {booked.professional}, {when(booked.at)}. You can see or cancel it in My booking.</p>
        <div className="modal-actions"><Link className="btn" to="/my-booking">My booking</Link></div>
      </Modal>
    );
  }
  return (
    <Modal title={target.title} onClose={onClose}>
      {target.item ? <BookingForm item={target.item} onBooked={setBooked} /> : <ChooseService target={target} onBooked={setBooked} />}
    </Modal>
  );
}

function ChooseService({ target, onBooked }) {
  const query = target.category ? `category=${target.category}` : `professional=${target.professional}`;
  const { data, error } = useApi(`/booking-options?${query}`);
  const [professionalId, setProfessionalId] = useState();
  const [priceId, setPriceId] = useState();
  if (!data) return <Status error={error} loading />;
  if (!data.length) return <p className="muted">No services can be booked here yet.</p>;

  const professionals = [...new Map(data.map((o) => [o.professionalId, o.professional]))];
  const proId = professionalId ?? professionals[0][0];
  const options = data.filter((o) => o.professionalId === proId);
  const chosen = options.find((o) => o.id === priceId) ?? options[0];
  return (
    <BookingForm item={{ priceId: chosen.id, ...chosen }} onBooked={onBooked}>
      {target.category && (
        <Field label="Professional">
          <Select value={proId} onChange={(e) => setProfessionalId(Number(e.target.value))}>
            {professionals.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </Select>
        </Field>
      )}
      <Field label="Service">
        <Select value={chosen.id} onChange={(e) => setPriceId(Number(e.target.value))}>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name}, {money(o.price)}</option>)}
        </Select>
      </Field>
    </BookingForm>
  );
}

function BookingForm({ item, onBooked, children }) {
  const { submit, busy, error } = useSubmit(async (event) => {
    const { date, time } = Object.fromEntries(new FormData(event.target));
    await api('/bookings', 'POST', { priceId: item.priceId, designId: item.designId, date, time });
    onBooked({ ...item, at: `${date}T${time}` });
  });
  return (
    <form onSubmit={submit}>
      {children ?? <p className="muted">{item.name} with {item.professional}</p>}
      <div className="two">
        <Field label="Date" name="date" type="date" min={today()} required error={error} />
        <Field label="Time"><Select name="time" defaultValue="10:00">{times.map((t) => <option key={t}>{t}</option>)}</Select></Field>
      </div>
      <FormError error={error} />
      <div className="modal-actions">
        <strong className="price">{money(item.price)}</strong>
        <button className="btn" disabled={busy}>Book</button>
      </div>
    </form>
  );
}

// const [book, dialog] = useBooking();  book(target) opens the window, {dialog} renders it
export function useBooking() {
  const [target, setTarget] = useState(null);
  const loginFirst = useLoginFirst();
  return [(next) => loginFirst(() => setTarget(next)), target && <BookingDialog target={target} onClose={() => setTarget(null)} />];
}
