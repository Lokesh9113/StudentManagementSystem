package com.example.studentmanagement.service;

import com.example.studentmanagement.dto.*;
import com.example.studentmanagement.entity.*;
import com.example.studentmanagement.exception.ResourceNotFoundException;
import com.example.studentmanagement.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StudentServiceTest {

    @Mock StudentRepository students;
    @Mock DepartmentRepository departments;
    @Mock CourseRepository courses;
    @InjectMocks StudentService service;

    private Department dept;

    @BeforeEach
    void setUp() {
        dept = department(1L, "Computer Science");
    }

    // ---------- helpers ----------
    private static Department department(Long id, String name) {
        Department d = new Department();
        ReflectionTestUtils.setField(d, "id", id);
        d.setDepartmentName(name);
        return d;
    }

    private static Student student(Long id, String name, String email, Department d) {
        Student s = new Student();
        ReflectionTestUtils.setField(s, "id", id);
        s.setName(name);
        s.setEmail(email);
        s.setDepartment(d);
        return s;
    }

    private static Course course(Long id, String name) {
        Course c = new Course();
        ReflectionTestUtils.setField(c, "id", id);
        c.setCourseName(name);
        return c;
    }

    // ================= create =================
    @Nested
    class Create {
        @Test
        void createsStudentAndMapsResponse() {
            when(departments.findById(1L)).thenReturn(Optional.of(dept));
            when(students.save(any(Student.class))).thenAnswer(inv -> {
                Student s = inv.getArgument(0);
                ReflectionTestUtils.setField(s, "id", 10L);
                return s;
            });

            StudentResponse r = service.create(new StudentRequest("Alice", "alice@x.com", 1L));

            assertThat(r).isEqualTo(new StudentResponse(10L, "Alice", "alice@x.com", 1L, "Computer Science"));
        }

        @Test
        void persistsEntityWithRequestedFields() {
            when(departments.findById(1L)).thenReturn(Optional.of(dept));
            when(students.save(any(Student.class))).thenAnswer(inv -> inv.getArgument(0));

            service.create(new StudentRequest("Bob", "bob@x.com", 1L));

            var captor = org.mockito.ArgumentCaptor.forClass(Student.class);
            verify(students).save(captor.capture());
            assertThat(captor.getValue().getName()).isEqualTo("Bob");
            assertThat(captor.getValue().getEmail()).isEqualTo("bob@x.com");
            assertThat(captor.getValue().getDepartment()).isSameAs(dept);
        }

        @Test
        void unknownDepartmentThrowsNotFoundAndNothingSaved() {
            when(departments.findById(99L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.create(new StudentRequest("A", "a@x.com", 99L)))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessage("Department not found: 99");
            verify(students, never()).save(any());
        }

        @Test
        void duplicateEmailPropagatesDataIntegrityViolation() {
            when(departments.findById(1L)).thenReturn(Optional.of(dept));
            when(students.save(any())).thenThrow(new DataIntegrityViolationException("dup"));

            assertThatThrownBy(() -> service.create(new StudentRequest("A", "dup@x.com", 1L)))
                    .isInstanceOf(DataIntegrityViolationException.class);
        }
    }

    // ================= update =================
    @Nested
    class Update {
        @Test
        void updatesFieldsAndMovesDepartment() {
            Department other = department(2L, "Physics");
            Student existing = student(5L, "Old", "old@x.com", dept);
            when(students.findById(5L)).thenReturn(Optional.of(existing));
            when(departments.findById(2L)).thenReturn(Optional.of(other));
            when(students.saveAndFlush(existing)).thenReturn(existing);

            StudentResponse r = service.update(5L, new StudentRequest("New", "new@x.com", 2L));

            assertThat(r).isEqualTo(new StudentResponse(5L, "New", "new@x.com", 2L, "Physics"));
        }

        @Test
        void missingStudentThrowsNotFound() {
            when(students.findById(404L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.update(404L, new StudentRequest("A", "a@x.com", 1L)))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessage("Student not found: 404");
            verify(departments, never()).findById(any());
        }

        @Test
        void missingDepartmentThrowsNotFoundAndStudentIsNotFlushed() {
            when(students.findById(5L)).thenReturn(Optional.of(student(5L, "A", "a@x.com", dept)));
            when(departments.findById(77L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.update(5L, new StudentRequest("A", "a@x.com", 77L)))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessage("Department not found: 77");
            verify(students, never()).saveAndFlush(any());
        }

        @Test
        void duplicateEmailSurfacesFromFlush() {
            Student existing = student(5L, "A", "a@x.com", dept);
            when(students.findById(5L)).thenReturn(Optional.of(existing));
            when(departments.findById(1L)).thenReturn(Optional.of(dept));
            when(students.saveAndFlush(existing)).thenThrow(new DataIntegrityViolationException("dup"));

            assertThatThrownBy(() -> service.update(5L, new StudentRequest("A", "taken@x.com", 1L)))
                    .isInstanceOf(DataIntegrityViolationException.class);
        }
    }

    // ================= delete =================
    @Nested
    class Delete {
        @Test
        void deletesAndFlushes() {
            Student existing = student(5L, "A", "a@x.com", dept);
            when(students.findById(5L)).thenReturn(Optional.of(existing));

            service.delete(5L);

            var order = inOrder(students);
            order.verify(students).delete(existing);
            order.verify(students).flush();
        }

        @Test
        void missingStudentThrowsNotFoundAndDeletesNothing() {
            when(students.findById(404L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.delete(404L))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessage("Student not found: 404");
            verify(students, never()).delete(any());
        }
    }

    // ================= addProfile =================
    @Nested
    class AddProfile {
        @Test
        void attachesProfileAndLinksBothSides() {
            Student existing = student(5L, "A", "a@x.com", dept);
            when(students.findById(5L)).thenReturn(Optional.of(existing));
            when(students.saveAndFlush(existing)).thenAnswer(inv -> {
                ReflectionTestUtils.setField(existing.getProfile(), "id", 33L);
                return existing;
            });

            ProfileResponse r = service.addProfile(5L, new ProfileRequest("123456", "1 Main St"));

            assertThat(r).isEqualTo(new ProfileResponse(33L, "123456", "1 Main St", 5L));
            assertThat(existing.getProfile().getStudent()).isSameAs(existing);
        }

        @Test
        void secondProfileIsRejectedAsConflict() {
            Student existing = student(5L, "A", "a@x.com", dept);
            existing.setProfile(new StudentProfile());
            when(students.findById(5L)).thenReturn(Optional.of(existing));

            assertThatThrownBy(() -> service.addProfile(5L, new ProfileRequest("1", "x")))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessage("Student already has a profile: 5");
            verify(students, never()).saveAndFlush(any());
        }

        @Test
        void missingStudentThrowsNotFound() {
            when(students.findById(404L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.addProfile(404L, new ProfileRequest("1", "x")))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    // ================= enroll =================
    @Nested
    class Enroll {
        @Test
        void enrollsStudentInCourse() {
            Student existing = student(5L, "A", "a@x.com", dept);
            Course c = course(7L, "Math");
            when(students.findById(5L)).thenReturn(Optional.of(existing));
            when(courses.findById(7L)).thenReturn(Optional.of(c));

            CourseResponse r = service.enroll(5L, 7L);

            assertThat(r).isEqualTo(new CourseResponse(7L, "Math"));
            assertThat(existing.getCourses()).containsExactly(c);
        }

        @Test
        void duplicateEnrollmentIsConflict() {
            Student existing = student(5L, "A", "a@x.com", dept);
            Course c = course(7L, "Math");
            existing.getCourses().add(c);
            when(students.findById(5L)).thenReturn(Optional.of(existing));
            when(courses.findById(7L)).thenReturn(Optional.of(c));

            assertThatThrownBy(() -> service.enroll(5L, 7L))
                    .isInstanceOf(IllegalStateException.class)
                    .hasMessage("Student is already enrolled in course: 7");
            assertThat(existing.getCourses()).hasSize(1);
        }

        @Test
        void missingStudentThrowsNotFoundBeforeCourseLookup() {
            when(students.findById(404L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.enroll(404L, 7L))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessage("Student not found: 404");
            verifyNoInteractions(courses);
        }

        @Test
        void missingCourseThrowsNotFound() {
            when(students.findById(5L)).thenReturn(Optional.of(student(5L, "A", "a@x.com", dept)));
            when(courses.findById(88L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.enroll(5L, 88L))
                    .isInstanceOf(ResourceNotFoundException.class)
                    .hasMessage("Course not found: 88");
        }
    }

    // ================= getCourses =================
    @Nested
    class GetCourses {
        @Test
        void returnsCoursesSortedById() {
            Student existing = student(5L, "A", "a@x.com", dept);
            existing.getCourses().add(course(30L, "C"));
            existing.getCourses().add(course(10L, "A"));
            existing.getCourses().add(course(20L, "B"));
            when(students.findById(5L)).thenReturn(Optional.of(existing));

            List<CourseResponse> r = service.getCourses(5L);

            assertThat(r).extracting(CourseResponse::id).containsExactly(10L, 20L, 30L);
        }
        @Test
        void studentWithNoCoursesReturnsEmptyList() {
            when(students.findById(5L)).thenReturn(Optional.of(student(5L, "A", "a@x.com", dept)));

            assertThat(service.getCourses(5L)).isEmpty();
        }

        @Test
        void missingStudentThrowsNotFound() {
            when(students.findById(404L)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.getCourses(404L))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }
}
