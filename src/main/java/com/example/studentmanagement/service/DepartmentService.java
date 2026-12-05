package com.example.studentmanagement.service;

import com.example.studentmanagement.dto.*;
import com.example.studentmanagement.entity.*;
import com.example.studentmanagement.exception.ResourceNotFoundException;
import com.example.studentmanagement.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class DepartmentService {
    private final DepartmentRepository departments;
    private final StudentRepository students;

    public DepartmentService(DepartmentRepository departments, StudentRepository students) {
        this.departments = departments;
        this.students = students;
    }

    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        Department department = new Department();
        department.setDepartmentName(request.departmentName());
        Department saved = departments.save(department);
        return new DepartmentResponse(saved.getId(), saved.getDepartmentName());
    }

    @Transactional(readOnly = true)
    public List<StudentResponse> getStudents(Long id) {
        if (!departments.existsById(id)) throw new ResourceNotFoundException("Department not found: " + id);
        return students.findByDepartmentId(id).stream().map(s -> new StudentResponse(s.getId(), s.getName(), s.getEmail(), s.getDepartment().getId(), s.getDepartment().getDepartmentName())).toList();
    }
}
