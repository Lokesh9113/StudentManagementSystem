package com.example.studentmanagement.service;

import com.example.studentmanagement.dto.*;
import com.example.studentmanagement.entity.*;
import com.example.studentmanagement.exception.ResourceNotFoundException;
import com.example.studentmanagement.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DepartmentAndCourseServiceTest {

    @Mock DepartmentRepository departments;
    @Mock StudentRepository students;
    @Mock CourseRepository courses;

    // ---------- DepartmentService ----------
    @Test
    void createDepartmentReturnsGeneratedId() {
        when(departments.save(any(Department.class))).thenAnswer(inv -> {
            Department d = inv.getArgument(0);
            ReflectionTestUtils.setField(d, "id", 1L);
            return d;
        });

        DepartmentResponse r = new DepartmentService(departments, students).create(new DepartmentRequest("Physics"));

        assertThat(r).isEqualTo(new DepartmentResponse(1L, "Physics"));
    }

    @Test
    void createDuplicateDepartmentPropagatesConstraintViolation() {
        when(departments.save(any())).thenThrow(new DataIntegrityViolationException("dup"));

        assertThatThrownBy(() -> new DepartmentService(departments, students).create(new DepartmentRequest("Physics")))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void getStudentsMapsEachStudent() {
        Department d = new Department();
        ReflectionTestUtils.setField(d, "id", 1L);
        d.setDepartmentName("Physics");
        Student s = new Student();
        ReflectionTestUtils.setField(s, "id", 9L);
        s.setName("Alice");
        s.setEmail("a@x.com");
        s.setDepartment(d);
        when(departments.existsById(1L)).thenReturn(true);
        when(students.findByDepartmentId(1L)).thenReturn(List.of(s));

        List<StudentResponse> r = new DepartmentService(departments, students).getStudents(1L);

        assertThat(r).containsExactly(new StudentResponse(9L, "Alice", "a@x.com", 1L, "Physics"));
    }

    @Test
    void getStudentsOfEmptyDepartmentReturnsEmptyList() {
        when(departments.existsById(1L)).thenReturn(true);
        when(students.findByDepartmentId(1L)).thenReturn(List.of());

        assertThat(new DepartmentService(departments, students).getStudents(1L)).isEmpty();
    }

    @Test
    void getStudentsOfUnknownDepartmentThrowsNotFound() {
        when(departments.existsById(42L)).thenReturn(false);

        assertThatThrownBy(() -> new DepartmentService(departments, students).getStudents(42L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Department not found: 42");
        verify(students, never()).findByDepartmentId(any());
    }

    // ---------- CourseService ----------
    @Test
    void createCourseReturnsGeneratedId() {
        when(courses.save(any(Course.class))).thenAnswer(inv -> {
            Course c = inv.getArgument(0);
            ReflectionTestUtils.setField(c, "id", 3L);
            return c;
        });

        CourseResponse r = new CourseService(courses).create(new CourseRequest("Algebra"));

        assertThat(r).isEqualTo(new CourseResponse(3L, "Algebra"));
    }

    @Test
    void createDuplicateCoursePropagatesConstraintViolation() {
        when(courses.save(any())).thenThrow(new DataIntegrityViolationException("dup"));

        assertThatThrownBy(() -> new CourseService(courses).create(new CourseRequest("Algebra")))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
