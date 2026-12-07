package com.example.studentmanagement.controller;

import com.example.studentmanagement.dto.*;
import com.example.studentmanagement.service.StudentService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/students")
public class StudentController {
    private final StudentService service;

    public StudentController(StudentService service) {
        this.service = service;
    }

    @PostMapping
    public ResponseEntity<StudentResponse> create(@Valid @RequestBody StudentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(request));
    }

    @PutMapping("/{id}")
    public StudentResponse update(@PathVariable Long id, @Valid @RequestBody StudentRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/profile")
    public ResponseEntity<ProfileResponse> profile(@PathVariable Long id, @Valid @RequestBody ProfileRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addProfile(id, request));
    }

    @PostMapping("/{id}/courses/{courseId}")
    public ResponseEntity<CourseResponse> enroll(@PathVariable Long id, @PathVariable Long courseId) {
        return ResponseEntity.ok(service.enroll(id, courseId));
    }

    @GetMapping("/{id}/courses")
    public List<CourseResponse> courses(@PathVariable Long id) {
        return service.getCourses(id);
    }
}
