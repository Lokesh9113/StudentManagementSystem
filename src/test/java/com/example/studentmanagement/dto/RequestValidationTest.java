package com.example.studentmanagement.dto;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class RequestValidationTest {

    private static ValidatorFactory factory;
    private static Validator validator;

    @BeforeAll
    static void init() {
        factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @AfterAll
    static void close() {
        factory.close();
    }

    private static Set<String> invalidFields(Object o) {
        return validator.validate(o).stream()
                .map(v -> v.getPropertyPath().toString())
                .collect(Collectors.toSet());
    }

    // ---------- StudentRequest ----------
    @Test
    void validStudentHasNoViolations() {
        assertThat(invalidFields(new StudentRequest("Alice", "alice@x.com", 1L))).isEmpty();
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", " ", "   \t"})
    void studentNameMustNotBeBlank(String name) {
        assertThat(invalidFields(new StudentRequest(name, "a@x.com", 1L))).containsExactly("name");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", " "})
    void studentEmailMustNotBeBlank(String email) {
        assertThat(invalidFields(new StudentRequest("A", email, 1L))).contains("email");
    }

    @ParameterizedTest
    @ValueSource(strings = {"plainaddress", "@no-local.com", "two@@x.com", "spaces in@x.com"})
    void studentEmailMustBeWellFormed(String email) {
        assertThat(invalidFields(new StudentRequest("A", email, 1L))).containsExactly("email");
    }

    @Test
    void studentDepartmentIdIsRequired() {
        assertThat(invalidFields(new StudentRequest("A", "a@x.com", null))).containsExactly("departmentId");
    }

    @Test
    void studentWithEverythingWrongReportsEveryField() {
        assertThat(invalidFields(new StudentRequest("", "bad", null)))
                .containsExactlyInAnyOrder("name", "email", "departmentId");
    }

    // ---------- ProfileRequest ----------
    @Test
    void validProfileHasNoViolations() {
        assertThat(invalidFields(new ProfileRequest("123", "addr"))).isEmpty();
    }

    @Test
    void profileRejectsBlankAndNullFields() {
        assertThat(invalidFields(new ProfileRequest(" ", null))).containsExactlyInAnyOrder("phone", "address");
    }

    // ---------- Department / Course ----------
    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "  "})
    void departmentNameMustNotBeBlank(String name) {
        assertThat(invalidFields(new DepartmentRequest(name))).containsExactly("departmentName");
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "  "})
    void courseNameMustNotBeBlank(String name) {
        assertThat(invalidFields(new CourseRequest(name))).containsExactly("courseName");
    }

    @Test
    void validDepartmentAndCourseHaveNoViolations() {
        assertThat(invalidFields(new DepartmentRequest("Physics"))).isEmpty();
        assertThat(invalidFields(new CourseRequest("Algebra"))).isEmpty();
    }
}
