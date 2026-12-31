import { Link, useParams } from 'react-router-dom';
import { listSkills, money, phone, useApi } from '../api.js';
import { useBooking } from '../BookingDialog.jsx';
import { useSession } from '../session.jsx';
import { Icon, Portrait, Star, Status } from '../ui.jsx';

export const PublicProfile = () => <Profile id={useParams().id} />;
export const OwnProfile = () => <Profile id={useSession().user.id} own />;

function Profile({ id, own }) {
  const { data: p, error } = useApi(`/professionals/${id}`);
  const [book, dialog] = useBooking();
  if (!p || error) return <div className="container page"><Status error={error} loading /></div>;
  const priced = p.categories.map((c) => ({ ...c, prices: p.prices.filter((x) => x.categoryId === c.id) })).filter((c) => c.prices.length);
  return (
    <div className="container page profile">
      <div className="profile-head">
        <Portrait person={p} className="square" />
        <div className="profile-name">
          <div><h1>{p.name}</h1><Star kind="professional" id={p.id} name={p.name} size={28} /></div>
          <p>Professional</p>
          <p>{listSkills(p.skills, ' and ')}</p>
        </div>
        <address className="card contact">
          <a href={`tel:${p.phone}`}><Icon name="phone" size={24} />{phone(p.phone)}</a>
          <a href={`mailto:${p.email}`}><Icon name="mail" size={24} />{p.email}</a>
          <span><Icon name="pin" size={24} />{[p.district, p.districtParent].filter(Boolean).join(', ')}</span>
        </address>
      </div>
      <div className="heading-row">
        <h2>My design gallery</h2>
        {own && <Link className="more" to="/profile/manage">Manage profile and bookings<Icon name="arrow" /></Link>}
      </div>
      {!p.designs.length && <p className="muted">No designs yet.</p>}
      <div className="grid three">
        {p.designs.map((d) => (
          <article key={d.id} className="design">
            <img className="photo" src={d.image} alt={d.title} />
            <Link className="btn" to={`${own ? '/profile' : ''}/designs/${d.id}`} aria-label={`View ${d.title}`}>View</Link>
          </article>
        ))}
      </div>
      <h2>My prices</h2>
      {!priced.length && <p className="muted">No prices yet.</p>}
      <div className="grid three">
        {priced.map((c) => (
          <section key={c.id} className="price-card">
            <h3>{c.name}</h3>
            {c.prices.map((x) => (
              <div key={x.id}>
                <p><strong className="price">{money(x.price)}</strong>{x.name}</p>
                <button className="btn" aria-label={`Book ${x.name}`} onClick={() => book({
                  title: `Book ${x.name.toLowerCase()}`, item: { priceId: x.id, name: x.name, price: x.price, professional: p.name },
                })}>Book</button>
              </div>
            ))}
          </section>
        ))}
      </div>
      {dialog}
    </div>
  );
}
