import { useEffect, useState } from 'react';
import { api } from '../api/endpoints';
import { registry, useRegistry } from '../store/registry';
import { syncAllStudents, syncStudentCourses } from '../services/sync';
import Modal from '../components/Modal';
import { Avatar, Banner, Button, EmptyState, Field } from '../components/ui';
import Icon from '../components/Icon';
import { useToast } from '../components/Toast';
import { useAction } from '../components/useAction';

function ProfileModal({ studentId, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState({ phone: '', address: '' });
  const [errors, setErrors] = useState({});
  const { busy, run, error, fieldErrors, formError } = useAction();
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.phone.trim()) errs.phone = 'Phone is required.';
    if (!form.address.trim()) errs.address = 'Address is required.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = { phone: form.phone.trim(), address: form.address.trim() };
    const profile = await run(() => api.addProfile(studentId, payload));
    if (profile) {
      registry.setProfile(studentId, { phone: profile.phone, address: profile.address });
      toast('Profile saved.');
      onClose();
    }
  };

  // The API refuses a second profile (409). Remember that one exists.
  useEffect(() => {
    if (error?.status === 409 && /already has a profile/i.test(error.message)) {
      registry.setProfile(studentId, { exists: true });
    }
  }, [error, studentId]);

  const all = { ...fieldErrors, ...errors };
  return (
    <Modal title="Add profile" onClose={onClose}
      footer={<>
        <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="profile-form" busy={busy}>Save profile</Button>
      </>}>
      <form id="profile-form" onSubmit={submit} noValidate>
        {formError && <Banner type="error">{formError}</Banner>}
        <Field label="Phone" error={all.phone}>
          <input autoFocus type="tel" value={form.phone} maxLength={20} onChange={set('phone')} placeholder="9876543210" />
        </Field>
        <Field label="Address" error={all.address}>
          <textarea rows={3} value={form.address} maxLength={255} onChange={set('address')} placeholder="Street, city" />
        </Field>
      </form>
    </Modal>
  );
}

function EnrollModal({ studentId, enrolledIds, onDone, onClose }) {
  const toast = useToast();
  const { courses } = useRegistry();
  const available = courses.filter((c) => !enrolledIds.includes(c.id));
  const [choice, setChoice] = useState(available[0] ? String(available[0].id) : 'other');
  const [otherId, setOtherId] = useState('');
  const [localError, setLocalError] = useState('');
  const { busy, run, formError } = useAction();

  const submit = async (e) => {
    e.preventDefault();
    const courseId = choice === 'other' ? otherId : choice;
    if (!/^\d+$/.test(courseId) || Number(courseId) < 1) return setLocalError('Enter a valid course ID.');
    setLocalError('');
    const course = await run(() => api.enroll(studentId, Number(courseId)));
    if (course) {
      registry.upsertCourse(course);
      toast(`Enrolled in ${course.courseName}.`);
      onDone();
      onClose();
    }
  };

  return (
    <Modal title="Enroll in a course" onClose={onClose}
      footer={<>
        <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="enroll-form" busy={busy}>Enroll</Button>
      </>}>
      <form id="enroll-form" onSubmit={submit} noValidate>
        {formError && <Banner type="error">{formError}</Banner>}
        <Field label="Course" error={choice !== 'other' ? localError : ''}>
          <select value={choice} onChange={(e) => setChoice(e.target.value)} autoFocus>
            {available.map((c) => <option key={c.id} value={c.id}>{c.courseName}</option>)}
            <option value="other">Other course (enter ID)…</option>
          </select>
        </Field>
        {choice === 'other' && (
          <Field label="Course ID" error={localError}>
            <input inputMode="numeric" value={otherId} onChange={(e) => setOtherId(e.target.value.trim())} placeholder="1" />
          </Field>
        )}
        {available.length === 0 && <p className="muted">No other known courses. <a href="#/courses">Create one</a>, or enter an existing course ID.</p>}
      </form>
    </Modal>
  );
}

export default function StudentDetail({ id }) {
  const { students, courses, profiles } = useRegistry();
  const toast = useToast();
  const student = students.find((s) => s.id === id);
  const profile = profiles[id];

  const [courseList, setCourseList] = useState(null); // null = loading
  const [courseError, setCourseError] = useState('');
  const [lookingUp, setLookingUp] = useState(!student);
  const [modal, setModal] = useState(null);

  const loadCourses = () => {
    setCourseError('');
    return syncStudentCourses(id)
      .then(setCourseList)
      .catch((e) => { setCourseList([]); setCourseError(e.message); });
  };

  useEffect(() => {
    setCourseList(null);
    loadCourses();
    // The API cannot fetch one student, so find them through the known departments.
    if (!registry.get().students.some((s) => s.id === id)) {
      setLookingUp(true);
      syncAllStudents().finally(() => setLookingUp(false));
    }
    // eslint-disable-next-line
  }, [id]);

  const back = <a className="back" href="#/students"><Icon name="back" size={16} /> Students</a>;

  if (!student) {
    return (
      <>
        {back}
        <EmptyState icon="users" title={lookingUp ? 'Looking for student…' : `Student #${id} not found`}>
          {lookingUp ? 'Searching your departments.' : 'No known department contains this student. If the department was created elsewhere, link it by ID on the Departments page.'}
        </EmptyState>
      </>
    );
  }

  const known = new Map(courses.map((c) => [c.id, c]));
  const enrolledIds = (courseList || []).map((c) => c.id);

  return (
    <>
      {back}
      <header className="hero card">
        <Avatar name={student.name} size={64} />
        <div className="hero-text">
          <h1>{student.name}</h1>
          <p className="muted"><Icon name="mail" size={14} /> {student.email}</p>
          <div className="chips">
            <span className="chip">{student.departmentName}</span>
            <span className="chip chip-muted">ID {student.id}</span>
          </div>
        </div>
      </header>

      <div className="two-col">
        <section className="card section">
          <div className="section-head">
            <h2>Profile</h2>
            {!profile && <Button variant="ghost" icon="plus" onClick={() => setModal('profile')}>Add profile</Button>}
          </div>
          {profile?.phone ? (
            <dl className="details">
              <dt><Icon name="phone" size={15} /> Phone</dt><dd>{profile.phone}</dd>
              <dt><Icon name="pin" size={15} /> Address</dt><dd>{profile.address}</dd>
            </dl>
          ) : profile?.exists ? (
            <Banner>This student already has a profile, but the API has no endpoint to read it back.</Banner>
          ) : (
            <p className="muted">No profile recorded from this app. If one was added elsewhere, adding it again will be rejected by the server.</p>
          )}
        </section>

        <section className="card section">
          <div className="section-head">
            <h2>Courses {courseList && <span className="count">{courseList.length}</span>}</h2>
            <Button variant="ghost" icon="plus" onClick={() => setModal('enroll')} disabled={courseList === null}>Enroll</Button>
          </div>
          {courseError && <Banner type="error">{courseError}</Banner>}
          {courseList === null ? <p className="muted">Loading courses…</p>
            : courseList.length === 0 && !courseError ? <p className="muted">Not enrolled in any course yet.</p>
            : (
              <ul className="list">
                {courseList.map((c) => (
                  <li key={c.id}><span className="list-icon"><Icon name="book" size={16} /></span>
                    <span>{known.get(c.id)?.courseName || c.courseName}</span>
                    <span className="chip chip-muted">#{c.id}</span></li>
                ))}
              </ul>
            )}
        </section>
      </div>

      {modal === 'profile' && <ProfileModal studentId={id} onClose={() => setModal(null)} />}
      {modal === 'enroll' && <EnrollModal studentId={id} enrolledIds={enrolledIds} onDone={() => { loadCourses(); }} onClose={() => setModal(null)} />}
    </>
  );
}
