import { useEffect, useState } from 'react';
import { useRegistry, registry } from '../store/registry';
import { syncAllEnrollments, syncAllStudents } from '../services/sync';
import { Avatar, Button, EmptyState, PageHeader } from '../components/ui';
import Icon from '../components/Icon';
import { useToast } from '../components/Toast';

const Stat = ({ icon, label, value, to }) => (
  <a className="card stat" href={`#${to}`}>
    <span className="stat-icon"><Icon name={icon} size={20} /></span>
    <span className="stat-value">{value}</span>
    <span className="muted">{label}</span>
  </a>
);

export default function Dashboard() {
  const { departments, students, courses, enrollments } = useRegistry();
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    const failedStudents = await syncAllStudents();
    const failedEnroll = await syncAllEnrollments();
    setLoading(false);
    if (failedStudents || failedEnroll) toast('Some data could not be refreshed. Is the backend running?', 'error');
  };
  useEffect(() => { if (departments.length) refresh(); /* eslint-disable-next-line */ }, []);

  if (!departments.length && !courses.length) {
    return (
      <>
        <PageHeader title="Dashboard" subtitle="Welcome to Student Management." />
        <EmptyState icon="home" title="Let’s set things up"
          action={<a className="btn btn-primary" href="#/departments">Create a department</a>}>
          Start with a department, then add students and courses.
        </EmptyState>
      </>
    );
  }

  const totalEnrollments = Object.values(enrollments).reduce((n, ids) => n + ids.length, 0);
  const perDept = departments.map((d) => ({ ...d, count: students.filter((s) => s.departmentId === d.id).length }));
  const max = Math.max(1, ...perDept.map((d) => d.count));
  const recent = [...students].sort((a, b) => b.id - a.id).slice(0, 5);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="An overview of your institution."
        actions={<Button variant="ghost" icon="refresh" busy={loading} onClick={refresh}>Refresh</Button>} />

      <div className="stats">
        <Stat icon="building" label="Departments" value={departments.length} to="/departments" />
        <Stat icon="users" label="Students" value={students.length} to="/students" />
        <Stat icon="book" label="Courses" value={courses.length} to="/courses" />
        <Stat icon="check" label="Enrollments" value={totalEnrollments} to="/courses" />
      </div>

      <div className="two-col">
        <section className="card section">
          <div className="section-head"><h2>Students by department</h2></div>
          {perDept.length === 0 ? <p className="muted">No departments yet.</p> : (
            <ul className="bars">
              {perDept.map((d) => (
                <li key={d.id}>
                  <div className="bar-label"><span>{d.departmentName}</span><strong>{d.count}</strong></div>
                  <div className="bar-track"><div className="bar-fill" style={{ width: `${(d.count / max) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card section">
          <div className="section-head">
            <h2>Recently added</h2>
            <a className="link-btn" href="#/students">View all</a>
          </div>
          {recent.length === 0 ? <p className="muted">No students yet.</p> : (
            <ul className="list">
              {recent.map((s) => (
                <li key={s.id}>
                  <Avatar name={s.name} size={32} />
                  <a href={`#/students/${s.id}`}><strong>{s.name}</strong></a>
                  <span className="muted grow">{s.departmentName}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <p className="muted foot">
        Lists are built from the API plus this browser’s memory of what you created.{' '}
        <button className="link-btn danger" onClick={() => { if (confirm('Forget locally cached departments and courses? Server data is not affected.')) registry.clear(); }}>Clear local cache</button>
      </p>
    </>
  );
}
