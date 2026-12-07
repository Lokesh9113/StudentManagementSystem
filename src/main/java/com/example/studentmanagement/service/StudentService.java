package com.example.studentmanagement.service;

import com.example.studentmanagement.dto.*;
import com.example.studentmanagement.entity.*;
import com.example.studentmanagement.exception.ResourceNotFoundException;
import com.example.studentmanagement.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class StudentService {
    private final StudentRepository students;
    private final DepartmentRepository departments;
    private final CourseRepository courses;

    public StudentService(StudentRepository students, DepartmentRepository departments, CourseRepository courses) {
        this.students = students;
        this.departments = departments;
        this.courses = courses;
    }

    @Transactional
    public StudentResponse create(StudentRequest request) {
        Department dept = departments.findById(request.departmentId()).orElseThrow(() -> new ResourceNotFoundException("Department not found: " + request.departmentId()));
        Student student = new Student();
        student.setName(request.name());
        student.setEmail(request.email());
        student.setDepartment(dept);
        Student saved = students.save(student);
        System.out.println("student created successfully!...");
        return toResponse(saved);
    }

    @Transactional
    public StudentResponse update(Long id, StudentRequest request) {
        Student student = findStudent(id);
        Department dept = departments.findById(request.departmentId()).orElseThrow(() -> new ResourceNotFoundException("Department not found: " + request.departmentId()));
        student.setName(request.name());
        student.setEmail(request.email());
        student.setDepartment(dept);
        // Flush so a duplicate email surfaces as DataIntegrityViolationException (409) here.
        return toResponse(students.saveAndFlush(student));
    }

    @Transactional
    public void delete(Long id) {
        // Profile is removed via cascade; student_courses join rows are removed with the owning side.
        students.delete(findStudent(id));
        students.flush();
    }

    @Transactional
    public ProfileResponse addProfile(Long studentId, ProfileRequest request) {
        Student student = findStudent(studentId);
        if (student.getProfile() != null)
            throw new IllegalStateException("Student already has a profile: " + studentId);
        StudentProfile profile = new StudentProfile();
        profile.setPhone(request.phone());
        profile.setAddress(request.address());
        student.setProfile(profile);
        students.saveAndFlush(student);
        // Flush ensures the generated profile ID is available for the response.
        return new ProfileResponse(profile.getId(), profile.getPhone(), profile.getAddress(), studentId);
    }

    @Transactional
    public CourseResponse enroll(Long studentId, Long courseId) {
        Student student = findStudent(studentId);
        Course course = courses.findById(courseId).orElseThrow(() -> new ResourceNotFoundException("Course not found: " + courseId));
        if (!student.getCourses().add(course))
            throw new IllegalStateException("Student is already enrolled in course: " + courseId);
        return new CourseResponse(course.getId(), course.getCourseName());
    }

    @Transactional(readOnly = true)
    public List<CourseResponse> getCourses(Long studentId) {
        Student student = findStudent(studentId);
        return student.getCourses().stream().sorted(Comparator.comparing(Course::getId)).map(c -> new CourseResponse(c.getId(), c.getCourseName())).toList();
    }

    private Student findStudent(Long id) {
        return students.findById(id).orElseThrow(() -> new ResourceNotFoundException("Student not found: " + id));
    }

    private StudentResponse toResponse(Student s) {
        return new StudentResponse(s.getId(), s.getName(), s.getEmail(), s.getDepartment().getId(), s.getDepartment().getDepartmentName());
    }
}
