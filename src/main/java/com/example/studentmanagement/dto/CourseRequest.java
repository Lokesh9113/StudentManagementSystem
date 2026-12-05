package com.example.studentmanagement.dto;

import jakarta.validation.constraints.*;

public record CourseRequest(@NotBlank String courseName) {
}
