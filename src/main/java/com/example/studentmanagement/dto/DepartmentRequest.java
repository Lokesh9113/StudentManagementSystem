package com.example.studentmanagement.dto;

import jakarta.validation.constraints.*;

public record DepartmentRequest(@NotBlank String departmentName) {
}
