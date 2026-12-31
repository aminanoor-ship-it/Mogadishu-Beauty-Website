import { Link, useSearchParams } from 'react-router-dom';
import { listSkills, useApi } from '../api.js';
import { Icon, Portrait, Status } from '../ui.jsx';

export default function Professionals() {
  const [params] = useSearchParams();
  const category = params.get('category');
  const all = params.has('all');
  const { data, error } = useApi(`/professionals${category ? `?category=${encodeURIComponent(category)}` : all ? '?view=all' : ''}`);
  return (
    <div className="container page professionals">
      <div className="heading-row">
        <h1>Professionals</h1>
        {!all && <Link className="more" to="?all">All professionals<Icon name="arrow" /></Link>}
      </div>
      <Status error={error} loading={!data} />
      {data?.length === 0 && <p className="muted">No professionals offer this service yet.</p>}
      <div className="grid three">
        {data?.map((p) => (
          <article key={p.id}>
            <Portrait person={p}><span className="district"><Icon name="pin" />{p.district}</span></Portrait>
            <div className="person">
              <div><h2>{p.name}</h2><p>{listSkills(p.skills)}</p></div>
              <Link className="btn outline" to={`/professionals/${p.id}`} aria-label={`View ${p.name}`}>View</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
