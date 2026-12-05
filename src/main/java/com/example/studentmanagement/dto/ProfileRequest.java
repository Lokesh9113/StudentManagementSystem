package com.example.studentmanagement.dto;

import jakarta.validation.constraints.*;

public record ProfileRequest(@NotBlank String phone, @NotBlank String address) {
}
