package com.example.studentmanagement.dto;

import jakarta.validation.constraints.*;

public record StudentResponse(Long id, String name, String email, Long departmentId, String departmentName) {
}
