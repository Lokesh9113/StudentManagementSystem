import { useSyncExternalStore } from 'react';

/*
 * The backend can create and fetch-by-relationship but has no "list all"
 * endpoints. This small persisted registry remembers the departments and
 * courses created through this app, plus the students/enrollments the API
 * has returned, so the UI can show lists. Students and enrollments are
 * always re-fetched from the server; this is only a cache and an index.
 */
const KEY = 'sms.registry.v1';
const EMPTY = { departments: [], courses: [], students: [], enrollments: {}, profiles: {} };

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    return { ...EMPTY, ...(raw && typeof raw === 'object' ? raw : {}) };
  } catch {
    return { ...EMPTY };
  }
}

let state = load();
const listeners = new Set();

function commit(next) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  listeners.forEach((l) => l());
}

const upsertBy = (list, item) => {
  const i = list.findIndex((x) => x.id === item.id);
  return i === -1 ? [...list, item] : list.map((x, n) => (n === i ? { ...x, ...item } : x));
};

export const registry = {
  subscribe(l) { listeners.add(l); return () => listeners.delete(l); },
  get: () => state,

  upsertDepartment: (d) => commit({ ...state, departments: upsertBy(state.departments, d) }),
  removeDepartment: (id) => commit({
    ...state,
    departments: state.departments.filter((d) => d.id !== id),
    students: state.students.filter((s) => s.departmentId !== id),
  }),

  upsertCourse: (c) => commit({ ...state, courses: upsertBy(state.courses, c) }),
  upsertCourses: (list) => commit({ ...state, courses: list.reduce(upsertBy, state.courses) }),
  removeCourse: (id) => commit({ ...state, courses: state.courses.filter((c) => c.id !== id) }),

  upsertStudent: (s) => commit({ ...state, students: upsertBy(state.students, s) }),
  // The server's answer for a department replaces what we knew about it.
  replaceDepartmentStudents: (departmentId, list) => commit({
    ...state,
    students: [...state.students.filter((s) => s.departmentId !== departmentId), ...list],
  }),

  setEnrollments: (studentId, courseIds) =>
    commit({ ...state, enrollments: { ...state.enrollments, [studentId]: courseIds } }),
  setProfile: (studentId, profile) =>
    commit({ ...state, profiles: { ...state.profiles, [studentId]: profile } }),

  clear: () => commit({ ...EMPTY, enrollments: {}, profiles: {} }),
};

export const useRegistry = () => useSyncExternalStore(registry.subscribe, registry.get);
