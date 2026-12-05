package com.example.studentmanagement.dto;

import jakarta.validation.constraints.*;

public record StudentRequest(@NotBlank String name, @NotBlank @Email String email, @NotNull Long departmentId) {
}
