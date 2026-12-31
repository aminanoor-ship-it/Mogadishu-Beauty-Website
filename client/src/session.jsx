import { createContext, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from './api.js';

const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);
const none = { category: [], professional: [] };

export function SessionProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined while loading, null when logged out
  const [favorites, setFavorites] = useState(none);

  useEffect(() => { api('/auth/me').then((r) => setUser(r.user), () => setUser(null)); }, []);
  useEffect(() => {
    if (user) api('/favorites').then(setFavorites, () => {});
    else setFavorites(none);
  }, [user?.id]);

  const logout = async () => { await api('/auth/logout', 'POST'); setUser(null); };
  const toggleFavorite = async (kind, id) => {
    const saved = favorites[kind].includes(id);
    const flip = (add) => setFavorites((f) => ({ ...f, [kind]: add ? [...f[kind], id] : f[kind].filter((x) => x !== id) }));
    flip(!saved);
    try { await api(`/favorites/${kind}/${id}`, saved ? 'DELETE' : 'PUT'); } catch { flip(saved); }
  };

  return <SessionContext value={{ user, setUser, favorites, toggleFavorite, logout }}>{children}</SessionContext>;
}

// Returns a function that sends visitors to log in and brings them back afterwards
export function useLoginFirst() {
  const { user } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  return (action) => (user ? action() : navigate('/login', { state: { from: location.pathname + location.search } }));
}
