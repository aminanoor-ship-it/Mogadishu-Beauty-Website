import { useCallback, useEffect, useState } from 'react';

export async function api(url, method = 'GET', body) {
  const form = body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api${url}`, {
      method,
      headers: body && !form ? { 'Content-Type': 'application/json' } : undefined,
      body: form ? body : body && JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(data?.error || 'Something went wrong. Please try again.'), { status: res.status, field: data?.field });
  return data;
}

// Loads a URL and reloads when it changes. Late answers for an old URL are ignored.
export function useApi(url) {
  const [state, setState] = useState({});
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let current = true;
    api(url).then(
      (data) => current && setState({ url, data }),
      (error) => current && setState({ url, error }),
    );
    return () => { current = false; };
  }, [url, version]);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { data: state.data, error: state.url === url ? state.error : undefined, reload };
}

export const money = (value) => `$${Number.isInteger(value) ? value : value.toFixed(2)}`;

export const listSkills = (skills, last = ', ') => {
  const text = skills.length > 1 ? skills.slice(0, -1).join(', ') + last + skills.at(-1) : skills[0] ?? '';
  return text.charAt(0) + text.slice(1).toLowerCase();
};

export const phone = (digits) => digits.replace(/^(\d{3})(\d{3})(\d+)$/, '$1 $2 $3');

export const when = (value) => new Date(value).toLocaleString('en-GB',
  { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
