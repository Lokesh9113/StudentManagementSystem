import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/endpoints';
import { registry, useRegistry } from '../store/registry';
import { syncAllStudents } from '../services/sync';
import Modal from '../components/Modal';
import { Avatar, Banner, Button, EmptyState, Field, PageHeader } from '../components/ui';
import Icon from '../components/Icon';
import { useToast } from '../components/Toast';
import { EMAIL_RE, useAction } from '../components/useAction';
import { navigate } from '../router';

function AddStudent({ departments, defaultDept, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', departmentId: defaultDept || departments[0]?.id || '' });
  const [errors, setErrors] = useState({});
  const { busy, run, fieldErrors, formError } = useAction();
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required.';
    if (!form.email.trim()) errs.email = 'Email is required.';
    else if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (!form.departmentId) errs.departmentId = 'Choose a department.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const student = await run(() => api.createStudent({
      name: form.name.trim(), email: form.email.trim(), departmentId: Number(form.departmentId),
    }));
    if (student) {
      registry.upsertStudent(student);
      toast(`${student.name} added to ${student.departmentName}.`);
      onClose();
      navigate(`/students/${student.id}`);
    }
  };

  const all = { ...fieldErrors, ...errors };
  return (
    <Modal title="Add student" onClose={onClose}
      footer={<>
        <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="student-form" busy={busy}>Add student</Button>
      </>}>
      <form id="student-form" onSubmit={submit} noValidate>
        {formError && <Banner type="error">{formError.includes('constraint') ? 'A student with this email already exists.' : formError}</Banner>}
        <Field label="Full name" error={all.name}>
          <input autoFocus value={form.name} maxLength={100} onChange={set('name')} placeholder="e.g. Rahul Sharma" />
        </Field>
        <Field label="Email" error={all.email}>
          <input type="email" value={form.email} onChange={set('email')} placeholder="name@example.com" />
        </Field>
        <Field label="Department" error={all.departmentId}>
          <select value={form.departmentId} onChange={set('departmentId')}>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.departmentName}</option>)}
          </select>
        </Field>
      </form>
    </Modal>
  );
}

export default function Students({ initialDept }) {
  const { departments, students } = useRegistry();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [dept, setDept] = useState(initialDept || 'all');
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => { setDept(initialDept || 'all'); }, [initialDept]);

  const refresh = async () => {
    setLoading(true);
    const failed = await syncAllStudents();
    setLoading(false);
    if (failed) toast(`${failed} department(s) could not be loaded.`, 'error');
  };
  useEffect(() => { if (departments.length) refresh(); /* eslint-disable-next-line */ }, []);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return students
      .filter((s) => dept === 'all' || String(s.departmentId) === String(dept))
      .filter((s) => !term || s.name.toLowerCase().includes(term) || s.email.toLowerCase().includes(term))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [students, q, dept]);

  if (departments.length === 0) {
    return (
      <>
        <PageHeader title="Students" />
        <EmptyState icon="users" title="Create a department first"
          action={<a className="btn btn-primary" href="#/departments">Go to departments</a>}>
          Every student belongs to a department, and the API looks students up through their department.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Students" subtitle={`${students.length} student${students.length === 1 ? '' : 's'} across ${departments.length} department${departments.length === 1 ? '' : 's'}`}
        actions={<>
          <Button variant="ghost" icon="refresh" busy={loading} onClick={refresh}>Refresh</Button>
          <Button icon="plus" onClick={() => setAdding(true)}>Add student</Button>
        </>} />

      <div className="toolbar">
        <div className="search">
          <Icon name="search" size={16} />
          <input type="search" placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search students" />
        </div>
        <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Filter by department">
          <option value="all">All departments</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.departmentName}</option>)}
        </select>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon="users" title={students.length ? 'No matching students' : 'No students yet'}
          action={!students.length && <Button icon="plus" onClick={() => setAdding(true)}>Add the first student</Button>}>
          {students.length ? 'Try a different search or department filter.' : loading ? 'Loading…' : 'Students you add will appear here.'}
        </EmptyState>
      ) : (
        <div className="card table-card">
          <table className="table clickable">
            <thead><tr><th>Student</th><th>Email</th><th>Department</th><th className="narrow"></th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} onClick={() => navigate(`/students/${s.id}`)}>
                  <td data-label="Student">
                    <a className="person" href={`#/students/${s.id}`} onClick={(e) => e.stopPropagation()}>
                      <Avatar name={s.name} size={36} /><strong>{s.name}</strong>
                    </a>
                  </td>
                  <td data-label="Email">{s.email}</td>
                  <td data-label="Department"><span className="chip">{s.departmentName}</span></td>
                  <td className="narrow"><Icon name="arrow" size={16} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {adding && <AddStudent departments={departments} defaultDept={dept !== 'all' ? dept : ''} onClose={() => setAdding(false)} />}
    </>
  );
}
