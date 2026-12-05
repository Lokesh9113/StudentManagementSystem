import { request } from './client';

// One function per endpoint exposed by the Spring Boot controllers.
export const api = {
  createDepartment: (departmentName) => request('POST', '/api/departments', { departmentName }),
  departmentStudents: (id) => request('GET', `/api/departments/${id}/students`),

  createStudent: (payload) => request('POST', '/api/students', payload),
  addProfile: (studentId, payload) => request('POST', `/api/students/${studentId}/profile`, payload),
  enroll: (studentId, courseId) => request('POST', `/api/students/${studentId}/courses/${courseId}`),
  studentCourses: (studentId) => request('GET', `/api/students/${studentId}/courses`),

  createCourse: (courseName) => request('POST', '/api/courses', { courseName }),
};
