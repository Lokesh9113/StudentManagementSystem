import { useEffect, useState } from 'react';
import { api } from '../api/endpoints';
import { registry, useRegistry } from '../store/registry';
import { syncAllStudents, syncDepartment } from '../services/sync';
import Modal from '../components/Modal';
import { Banner, Button, EmptyState, Field, PageHeader } from '../components/ui';
import Icon from '../components/Icon';
import { useToast } from '../components/Toast';
import { useAction } from '../components/useAction';

function AddDepartment({ onClose }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [localError, setLocalError] = useState('');
  const { busy, run, fieldErrors, formError } = useAction();

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setLocalError('Department name is required.');
    setLocalError('');
    const dept = await run(() => api.createDepartment(name.trim()));
    if (dept) {
      registry.upsertDepartment(dept);
      toast(`Department “${dept.departmentName}” created.`);
      onClose();
    }
  };

  return (
    <Modal title="New department" onClose={onClose}
      footer={<>
        <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="dept-form" busy={busy}>Create department</Button>
      </>}>
      <form id="dept-form" onSubmit={submit} noValidate>
        {formError && <Banner type="error">{formError.includes('constraint') ? 'A department with this name already exists.' : formError}</Banner>}
        <Field label="Department name" error={localError || fieldErrors.departmentName}>
          <input autoFocus value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="e.g. Computer Science" />
        </Field>
      </form>
    </Modal>
  );
}

function LinkDepartment({ onClose }) {
  const toast = useToast();
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [errors, setErrors] = useState({});
  const { busy, run, formError } = useAction();

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!/^\d+$/.test(id) || Number(id) < 1) errs.id = 'Enter a valid department ID.';
    if (!name.trim()) errs.name = 'Give it a label so you can recognise it.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const ok = await run(() => syncDepartment(Number(id)).then(() => true));
    if (ok) {
      registry.upsertDepartment({ id: Number(id), departmentName: name.trim() });
      toast('Department linked.');
      onClose();
    }
  };

  return (
    <Modal title="Link an existing department" onClose={onClose}
      footer={<>
        <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="link-form" busy={busy}>Verify &amp; link</Button>
      </>}>
      <form id="link-form" onSubmit={submit} noValidate>
        <p className="muted">The API cannot list departments, so ones created elsewhere (Postman, SQL) must be linked by ID. The ID is verified against the server.</p>
        {formError && <Banner type="error">{formError.startsWith('Department not found') ? `No department with ID ${id} exists on the server.` : formError}</Banner>}
        <Field label="Department ID" error={errors.id}>
          <input autoFocus inputMode="numeric" value={id} onChange={(e) => setId(e.target.value.trim())} placeholder="1" />
        </Field>
        <Field label="Label" error={errors.name} hint="Only stored in this browser; the API does not return department names for this lookup.">
          <input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="e.g. Computer Science" />
        </Field>
      </form>
    </Modal>
  );
}

export default function Departments() {
  const { departments, students } = useRegistry();
  const toast = useToast();
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pendingRemove, setPendingRemove] = useState(null);

  const refresh = async () => {
    setLoading(true);
    const failed = await syncAllStudents();
    setLoading(false);
    if (failed) toast(`${failed} department(s) could not be refreshed.`, 'error');
  };
  useEffect(() => { if (departments.length) refresh(); /* eslint-disable-next-line */ }, []);

  const count = (id) => students.filter((s) => s.departmentId === id).length;

  return (
    <>
      <PageHeader title="Departments" subtitle="Academic departments and the students enrolled in each."
        actions={<>
          <Button variant="ghost" icon="link" onClick={() => setModal('link')}>Link by ID</Button>
          <Button variant="ghost" icon="refresh" busy={loading} onClick={refresh} disabled={!departments.length}>Refresh</Button>
          <Button icon="plus" onClick={() => setModal('add')}>New department</Button>
        </>} />

      {departments.length === 0 ? (
        <EmptyState icon="building" title="No departments yet"
          action={<Button icon="plus" onClick={() => setModal('add')}>Create the first department</Button>}>
          Departments you create here appear in this list. Existing ones can be linked by ID.
        </EmptyState>
      ) : (
        <div className="grid">
          {departments.map((d) => (
            <article key={d.id} className="card dept-card">
              <div className="dept-top">
                <span className="chip chip-muted">ID {d.id}</span>
                {pendingRemove === d.id ? (
                  <span className="confirm-remove">
                    Forget locally?
                    <button className="link-btn danger" onClick={() => { registry.removeDepartment(d.id); setPendingRemove(null); }}>Yes</button>
                    <button className="link-btn" onClick={() => setPendingRemove(null)}>No</button>
                  </span>
                ) : (
                  <button className="icon-btn" title="Remove from this list (does not delete on the server)" aria-label={`Remove ${d.departmentName} from list`} onClick={() => setPendingRemove(d.id)}><Icon name="trash" size={16} /></button>
                )}
              </div>
              <h3>{d.departmentName}</h3>
              <p className="big-number">{count(d.id)}<span className="muted"> student{count(d.id) === 1 ? '' : 's'}</span></p>
              <a className="card-link" href={`#/students?dept=${d.id}`}>View students <Icon name="arrow" size={16} /></a>
            </article>
          ))}
        </div>
      )}

      {modal === 'add' && <AddDepartment onClose={() => setModal(null)} />}
      {modal === 'link' && <LinkDepartment onClose={() => setModal(null)} />}
    </>
  );
}
