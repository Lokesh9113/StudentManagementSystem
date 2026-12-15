package com.example.studentmanagement.controller;

import com.example.studentmanagement.dto.*;
import com.example.studentmanagement.exception.GlobalExceptionHandler;
import com.example.studentmanagement.exception.ResourceNotFoundException;
import com.example.studentmanagement.service.CourseService;
import com.example.studentmanagement.service.DepartmentService;
import com.example.studentmanagement.service.StudentService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({StudentController.class, DepartmentController.class, CourseController.class})
@Import(GlobalExceptionHandler.class)
class ControllerApiTest {

    @Autowired MockMvc mvc;
    @MockitoBean StudentService students;
    @MockitoBean DepartmentService departments;
    @MockitoBean CourseService courses;

    private static final String VALID_STUDENT = """
            {"name":"Alice","email":"alice@x.com","departmentId":1}""";

    // ================= Students: positive =================
    @Test
    void createStudentReturns201WithBody() throws Exception {
        when(students.create(any())).thenReturn(new StudentResponse(10L, "Alice", "alice@x.com", 1L, "CS"));

        mvc.perform(post("/api/students").contentType(MediaType.APPLICATION_JSON).content(VALID_STUDENT))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.email").value("alice@x.com"))
                .andExpect(jsonPath("$.departmentName").value("CS"));
    }

    @Test
    void updateStudentReturns200() throws Exception {
        when(students.update(eq(10L), any())).thenReturn(new StudentResponse(10L, "Alice", "alice@x.com", 1L, "CS"));

        mvc.perform(put("/api/students/10").contentType(MediaType.APPLICATION_JSON).content(VALID_STUDENT))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10));
    }

    @Test
    void deleteStudentReturns204WithNoBody() throws Exception {
        mvc.perform(delete("/api/students/10"))
                .andExpect(status().isNoContent())
                .andExpect(content().string(""));
        verify(students).delete(10L);
    }

    @Test
    void addProfileReturns201() throws Exception {
        when(students.addProfile(eq(10L), any())).thenReturn(new ProfileResponse(1L, "123", "addr", 10L));

        mvc.perform(post("/api/students/10/profile").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"123\",\"address\":\"addr\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.studentId").value(10));
    }

    @Test
    void enrollReturns200WithCourse() throws Exception {
        when(students.enroll(10L, 7L)).thenReturn(new CourseResponse(7L, "Math"));

        mvc.perform(post("/api/students/10/courses/7"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.courseName").value("Math"));
    }

    @Test
    void listStudentCoursesReturnsArray() throws Exception {
        when(students.getCourses(10L)).thenReturn(List.of(new CourseResponse(1L, "A"), new CourseResponse(2L, "B")));

        mvc.perform(get("/api/students/10/courses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].courseName").value("B"));
    }

    @Test
    void listStudentCoursesEmptyReturnsEmptyArray() throws Exception {
        when(students.getCourses(10L)).thenReturn(List.of());

        mvc.perform(get("/api/students/10/courses"))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));
    }

    // ================= Students: validation (400) =================
    @Test
    void createStudentWithAllFieldsInvalidReturns400FieldMap() throws Exception {
        mvc.perform(post("/api/students").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\" \",\"email\":\"nope\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.name").exists())
                .andExpect(jsonPath("$.email").exists())
                .andExpect(jsonPath("$.departmentId").exists());
        verifyNoInteractions(students);
    }

    @Test
    void updateStudentWithInvalidEmailReturns400() throws Exception {
        mvc.perform(put("/api/students/10").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"A\",\"email\":\"bad\",\"departmentId\":1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.email").exists());
    }

    @Test
    void addProfileWithBlankFieldsReturns400() throws Exception {
        mvc.perform(post("/api/students/10/profile").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"\",\"address\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.phone").exists())
                .andExpect(jsonPath("$.address").exists());
    }

    @Test
    void malformedJsonReturns400WithMessage() throws Exception {
        mvc.perform(post("/api/students").contentType(MediaType.APPLICATION_JSON).content("{not json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Malformed or missing request body"));
    }

    @Test
    void missingBodyReturns400() throws Exception {
        mvc.perform(post("/api/students").contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void nonNumericPathIdReturns400() throws Exception {
        mvc.perform(delete("/api/students/abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid value for parameter 'id'"));
        verifyNoInteractions(students);
    }

    @Test
    void nonNumericCourseIdReturns400() throws Exception {
        mvc.perform(post("/api/students/1/courses/xyz"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Invalid value for parameter 'courseId'"));
    }

    @Test
    void wrongContentTypeReturns415() throws Exception {
        mvc.perform(post("/api/students").contentType(MediaType.TEXT_PLAIN).content(VALID_STUDENT))
                .andExpect(status().isUnsupportedMediaType());
    }

    // ================= Error contract: 404 / 409 =================
    @Test
    void notFoundIsMappedTo404() throws Exception {
        doThrow(new ResourceNotFoundException("Student not found: 5")).when(students).delete(5L);

        mvc.perform(delete("/api/students/5"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Student not found: 5"));
    }

    @Test
    void createStudentUnknownDepartmentIs404() throws Exception {
        when(students.create(any())).thenThrow(new ResourceNotFoundException("Department not found: 1"));

        mvc.perform(post("/api/students").contentType(MediaType.APPLICATION_JSON).content(VALID_STUDENT))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Department not found: 1"));
    }

    @Test
    void duplicateProfileIsMappedTo409() throws Exception {
        when(students.addProfile(eq(10L), any())).thenThrow(new IllegalStateException("Student already has a profile: 10"));

        mvc.perform(post("/api/students/10/profile").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"phone\":\"1\",\"address\":\"a\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Student already has a profile: 10"));
    }

    @Test
    void duplicateEnrollmentIsMappedTo409() throws Exception {
        when(students.enroll(10L, 7L)).thenThrow(new IllegalStateException("Student is already enrolled in course: 7"));

        mvc.perform(post("/api/students/10/courses/7"))
                .andExpect(status().isConflict());
    }

    @Test
    void duplicateEmailIsMappedTo409() throws Exception {
        when(students.create(any())).thenThrow(new DataIntegrityViolationException("dup"));

        mvc.perform(post("/api/students").contentType(MediaType.APPLICATION_JSON).content(VALID_STUDENT))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("A unique or database constraint was violated"));
    }

    @Test
    void getCoursesOfUnknownStudentIs404() throws Exception {
        when(students.getCourses(99L)).thenThrow(new ResourceNotFoundException("Student not found: 99"));

        mvc.perform(get("/api/students/99/courses"))
                .andExpect(status().isNotFound());
    }

    // ================= Departments =================
    @Test
    void createDepartmentReturns201() throws Exception {
        when(departments.create(any())).thenReturn(new DepartmentResponse(1L, "Physics"));

        mvc.perform(post("/api/departments").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"departmentName\":\"Physics\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.departmentName").value("Physics"));
    }

    @Test
    void createDepartmentBlankNameReturns400() throws Exception {
        mvc.perform(post("/api/departments").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"departmentName\":\"  \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.departmentName").exists());
    }

    @Test
    void createDuplicateDepartmentReturns409() throws Exception {
        when(departments.create(any())).thenThrow(new DataIntegrityViolationException("dup"));

        mvc.perform(post("/api/departments").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"departmentName\":\"Physics\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void listDepartmentStudentsReturnsArray() throws Exception {
        when(departments.getStudents(1L)).thenReturn(List.of(new StudentResponse(9L, "Alice", "a@x.com", 1L, "Physics")));

        mvc.perform(get("/api/departments/1/students"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Alice"));
    }

    @Test
    void listStudentsOfUnknownDepartmentIs404() throws Exception {
        when(departments.getStudents(42L)).thenThrow(new ResourceNotFoundException("Department not found: 42"));

        mvc.perform(get("/api/departments/42/students"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Department not found: 42"));
    }

    // ================= Courses =================
    @Test
    void createCourseReturns201() throws Exception {
        when(courses.create(any())).thenReturn(new CourseResponse(3L, "Algebra"));

        mvc.perform(post("/api/courses").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"courseName\":\"Algebra\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(3));
    }

    @Test
    void createCourseMissingNameReturns400() throws Exception {
        mvc.perform(post("/api/courses").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.courseName").exists());
    }

    // ================= Routing edge cases =================
    @Test
    void unsupportedMethodOnStudentsCollectionIsRejected() throws Exception {
        // No "list all" endpoint exists
        mvc.perform(get("/api/students"))
                .andExpect(status().is4xxClientError());
    }
}
