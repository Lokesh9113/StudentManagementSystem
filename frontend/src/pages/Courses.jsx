import { useState } from 'react';
import { api } from '../api/endpoints';
import { registry, useRegistry } from '../store/registry';
import { syncAllEnrollments } from '../services/sync';
import Modal from '../components/Modal';
import { Banner, Button, EmptyState, Field, PageHeader } from '../components/ui';
import Icon from '../components/Icon';
import { useToast } from '../components/Toast';
import { useAction } from '../components/useAction';

function AddCourse({ onClose }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [localError, setLocalError] = useState('');
  const { busy, run, fieldErrors, formError } = useAction();

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setLocalError('Course name is required.');
    setLocalError('');
    const course = await run(() => api.createCourse(name.trim()));
    if (course) {
      registry.upsertCourse(course);
      toast(`Course “${course.courseName}” created.`);
      onClose();
    }
  };

  return (
    <Modal title="New course" onClose={onClose}
      footer={<>
        <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="course-form" busy={busy}>Create course</Button>
      </>}>
      <form id="course-form" onSubmit={submit} noValidate>
        {formError && <Banner type="error">{formError.includes('constraint') ? 'A course with this name already exists.' : formError}</Banner>}
        <Field label="Course name" error={localError || fieldErrors.courseName}>
          <input autoFocus value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="e.g. Data Structures" />
        </Field>
      </form>
    </Modal>
  );
}

export default function Courses() {
  const { courses, students, enrollments } = useRegistry();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [open, setOpen] = useState(null);

  const sync = async () => {
    setSyncing(true);
    const failed = await syncAllEnrollments();
    setSyncing(false);
    toast(failed ? `${failed} student(s) could not be synced.` : 'Enrollments synced from the server.', failed ? 'error' : 'success');
  };

  const enrolled = (courseId) =>
    students.filter((s) => (enrollments[s.id] || []).includes(courseId));

  return (
    <>
      <PageHeader title="Courses" subtitle="Courses and who is enrolled in them."
        actions={<>
          <Button variant="ghost" icon="refresh" busy={syncing} onClick={sync} disabled={!students.length}>Sync enrollments</Button>
          <Button icon="plus" onClick={() => setModal(true)}>New course</Button>
        </>} />

      {courses.length === 0 ? (
        <EmptyState icon="book" title="No courses yet"
          action={<Button icon="plus" onClick={() => setModal(true)}>Create the first course</Button>}>
          The API has no “list courses” endpoint, so this list contains courses created here or discovered through a student’s enrollments.
        </EmptyState>
      ) : (
        <div className="card table-card">
          <table className="table">
            <thead><tr><th>Course</th><th>ID</th><th>Enrolled students</th></tr></thead>
            <tbody>
              {courses.map((c) => {
                const list = enrolled(c.id);
                return (
                  <tr key={c.id}>
                    <td data-label="Course"><strong>{c.courseName}</strong></td>
                    <td data-label="ID"><span className="chip chip-muted">#{c.id}</span></td>
                    <td data-label="Enrolled">
                      {list.length === 0 ? <span className="muted">None known</span> : (
                        <>
                          <button className="link-btn" onClick={() => setOpen(open === c.id ? null : c.id)}>
                            {list.length} student{list.length === 1 ? '' : 's'} <Icon name="arrow" size={14} />
                          </button>
                          {open === c.id && (
                            <div className="chips">
                              {list.map((s) => <a key={s.id} className="chip" href={`#/students/${s.id}`}>{s.name}</a>)}
                            </div>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {modal && <AddCourse onClose={() => setModal(false)} />}
    </>
  );
}
