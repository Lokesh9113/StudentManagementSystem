import { useSyncExternalStore } from 'react';

// Tiny hash router: "#/students/3?dept=1" -> { path: '/students/3', query: {dept: '1'} }
function parse() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  return { path: path || '/', query: Object.fromEntries(new URLSearchParams(qs)), raw };
}

let current = parse();
const subscribe = (cb) => {
  const handler = () => { current = parse(); cb(); };
  window.addEventListener('hashchange', handler);
  return () => window.removeEventListener('hashchange', handler);
};

export const useRoute = () => useSyncExternalStore(subscribe, () => current);
export const navigate = (to) => { window.location.hash = to; };
