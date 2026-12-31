import { useParams } from 'react-router-dom';
import { money, useApi } from '../api.js';
import { useBooking } from '../BookingDialog.jsx';
import { Status } from '../ui.jsx';

export default function Design() {
  const { data: d, error } = useApi(`/designs/${useParams().id}`);
  const [book, dialog] = useBooking();
  if (!d || error) return <div className="container page"><Status error={error} loading /></div>;
  return (
    <div className="container page design-page">
      <h1>{d.title}</h1>
      <article className="card">
        <img className="photo" src={d.image} alt={d.title} />
        <div>
          <button className="btn" onClick={() => book({
            title: `Book ${d.title.toLowerCase()}`, item: { designId: d.id, name: d.title, price: d.price, professional: d.professional },
          })}>Book</button>
          <strong className="price">{money(d.price)}</strong>
        </div>
      </article>
      {dialog}
    </div>
  );
}
