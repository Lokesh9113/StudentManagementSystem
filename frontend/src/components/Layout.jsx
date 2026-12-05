import { useEffect, useState } from 'react';
import Icon from './Icon';
import { probeApi } from '../services/sync';
import { useRoute } from '../router';

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'home' },
  { to: '/departments', label: 'Departments', icon: 'building' },
  { to: '/students', label: 'Students', icon: 'users' },
  { to: '/courses', label: 'Courses', icon: 'book' },
];

const STATUS_LABEL = { checking: 'Checking API…', online: 'API online', offline: 'API offline', degraded: 'API error' };

function ApiStatus() {
  const [status, setStatus] = useState('checking');
  useEffect(() => {
    let alive = true;
    const check = () => probeApi().then((s) => alive && setStatus(s));
    check();
    const t = setInterval(check, 20000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return <div className={`api-status api-${status}`}><span className="dot" />{STATUS_LABEL[status]}</div>;
}

export default function Layout({ children }) {
  const { path } = useRoute();
  const active = (to) => (to === '/' ? path === '/' : path.startsWith(to));

  return (
    <div className="shell">
      <aside className="sidebar">
        <a className="brand" href="#/">
          <span className="brand-mark"><Icon name="book" size={18} /></span>
          <span>EduTrack</span>
        </a>
        <nav aria-label="Main">
          {NAV.map((n) => (
            <a key={n.to} href={`#${n.to}`} className={`nav-link${active(n.to) ? ' active' : ''}`}
               aria-current={active(n.to) ? 'page' : undefined}>
              <Icon name={n.icon} /><span>{n.label}</span>
            </a>
          ))}
        </nav>
        <ApiStatus />
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}
