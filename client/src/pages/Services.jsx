import { useSearchParams, Link } from 'react-router-dom';
import { money, useApi } from '../api.js';
import { useBooking } from '../BookingDialog.jsx';
import { Icon, Portrait, Star, Status } from '../ui.jsx';

export default function Services() {
  const { data, error } = useApi('/services');
  const [params] = useSearchParams();
  const [book, dialog] = useBooking();
  const showAll = params.has('all');
  if (!data) return <div className="container page"><Status error={error} loading /></div>;
  const featured = data.filter((c) => c.featuredPrice !== null);

  const card = (c, price, content) => (
    <article key={c.id} className="card service">
      <img className="photo" src={c.image} alt="" />
      <div className="service-body">
        <div className="service-name"><h3>{c.name}</h3><Star kind="category" id={c.id} name={c.name} /><strong className="price">{price}</strong></div>
        {content}
        <button className="btn wide" onClick={() => book({ title: `Book ${c.name.toLowerCase()}`, category: c.slug })}>Book</button>
      </div>
    </article>
  );

  return (
    <div className="container page services">
      <h1>Featured services</h1>
      <div className="grid three">
        {featured.map((c) => card(c, money(c.featuredPrice), (
          <ul className="service-people">
            {c.professionals.map((p) => (
              <li key={p.id}><Link to={`/professionals/${p.id}`}><Portrait person={p} className="avatar" />{p.name}<Icon name="arrow" size={24} /></Link></li>
            ))}
          </ul>
        )))}
      </div>
      <div className="heading-row">
        <h2>All services</h2>
        {!showAll && <Link className="more" to="?all" preventScrollReset>View all<Icon name="arrow" /></Link>}
      </div>
      <div className="grid three">
        {(showAll ? data : featured).map((c) => card(c, c.from === null ? '' : `From ${money(c.from)}`, (
          <ul className="service-prices">{c.services.map((s) => <li key={s.id}>{s.name}<b>{money(s.price)}</b></li>)}</ul>
        )))}
      </div>
      {dialog}
    </div>
  );
}
