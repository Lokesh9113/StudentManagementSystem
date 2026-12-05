package com.example.studentmanagement.dto;

import jakarta.validation.constraints.*;

public record ProfileResponse(Long id, String phone, String address, Long studentId) {
}
