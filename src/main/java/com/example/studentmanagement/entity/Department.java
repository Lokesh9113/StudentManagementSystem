package com.example.studentmanagement.entity;

import jakarta.persistence.*;

import java.util.*;

@Entity
@Table(name = "departments")
public class Department {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 100)
    private String departmentName;
    @OneToMany(mappedBy = "department")
    private List<Student> students = new ArrayList<>();

    public Long getId() {
        return id;
    }

    public String getDepartmentName() {
        return departmentName;
    }

    public void setDepartmentName(String value) {
        departmentName = value;
    }

    public List<Student> getStudents() {
        return students;
    }
}
