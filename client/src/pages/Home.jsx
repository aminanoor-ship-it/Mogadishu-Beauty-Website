import { Link } from 'react-router-dom';
import { listSkills, useApi } from '../api.js';
import { useBooking } from '../BookingDialog.jsx';
import { Icon, Portrait, Star, Status } from '../ui.jsx';

export default function Home() {
  const categories = useApi('/categories');
  const professionals = useApi('/professionals?view=home');
  const [book, dialog] = useBooking();
  return (
    <>
      <section className="hero">
        <div className="container">
          <div>
            <h1>Book a trusted beauty professional in Mogadishu</h1>
            <p>Henna, makeup, hair and skincare by skilled Somali women.</p>
            <Link className="btn large" to="/services">Start</Link>
          </div>
          <HeroArch />
        </div>
      </section>
      <div className="container home">
        <h2>Service categories</h2>
        <Status error={categories.error} loading={!categories.data} />
        <div className="grid four">
          {categories.data?.map((c) => (
            <article key={c.id} className="category">
              <img className="photo" src={c.image} alt="" />
              <div className="category-name"><h3>{c.name}</h3><Star kind="category" id={c.id} name={c.name} /></div>
              <p>{c.description}</p>
              <Link className="more" to={`/professionals?category=${c.slug}`} aria-label={`View ${c.name}`}>View<Icon name="arrow" /></Link>
            </article>
          ))}
        </div>
        <h2>Professionals</h2>
        <Status error={professionals.error} loading={!professionals.data} />
        <div className="grid three">
          {professionals.data?.map((p) => (
            <article key={p.id}>
              <Portrait person={p} />
              <div className="person">
                <div><h3><Link to={`/professionals/${p.id}`}>{p.name}</Link></h3><p>{listSkills(p.skills)}</p></div>
                <button className="btn" onClick={() => book({ title: `Book ${p.name}`, professional: p.id })}>Book</button>
              </div>
            </article>
          ))}
        </div>
      </div>
      {dialog}
    </>
  );
}

export const HeroArch = () => <div className="hero-arch"><img src="/images/hero.webp" alt="Woman in a green hijab showing henna on both hands" /></div>;
