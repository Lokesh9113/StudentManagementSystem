import { api } from '../api/endpoints';
import { registry } from '../store/registry';

// Pull a department's students from the server into the registry.
export async function syncDepartment(id) {
  const students = await api.departmentStudents(id);
  registry.replaceDepartmentStudents(id, students);
  return students;
}

// Refresh every known department. Returns the number of departments that failed.
export async function syncAllStudents() {
  const { departments } = registry.get();
  const results = await Promise.allSettled(departments.map((d) => syncDepartment(d.id)));
  return results.filter((r) => r.status === 'rejected').length;
}

// Fetch one student's courses and remember the course names and enrollment.
export async function syncStudentCourses(studentId) {
  const courses = await api.studentCourses(studentId);
  registry.upsertCourses(courses);
  registry.setEnrollments(studentId, courses.map((c) => c.id));
  return courses;
}

// Refresh enrollments for all known students. Returns the failure count.
export async function syncAllEnrollments() {
  const { students } = registry.get();
  const results = await Promise.allSettled(students.map((s) => syncStudentCourses(s.id)));
  return results.filter((r) => r.status === 'rejected').length;
}

// Is the backend reachable? A 404 for an unknown department still means "up".
export async function probeApi() {
  try {
    await api.departmentStudents(0);
    return 'online';
  } catch (e) {
    if (e.status === 0) return 'offline';
    if (e.status === 404) return 'online';
    return 'degraded';
  }
}
