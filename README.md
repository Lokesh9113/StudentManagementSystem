# Student Management API

Java 21, Spring Boot 3.5.7, MySQL, Hibernate/JPA.

1. Create database: `CREATE DATABASE student_management_db;`
2. Set `DB_PASSWORD` to your MySQL password (Windows PowerShell: `$env:DB_PASSWORD="your-password"`).
3. Run `mvn spring-boot:run`.
4. Import `postman_collection.json` in Postman. Requests use `http://localhost:8080` and example IDs 1, which may need adjusting.

## Endpoints
- POST /api/departments
- POST /api/students
- POST /api/students/{id}/profile
- POST /api/courses
- POST /api/students/{id}/courses/{courseId}
- GET /api/departments/{id}/students
- GET /api/students/{id}/courses

For development only, ddl-auto=update. For production, use schema migrations (Flyway/Liquibase). No real database is bundled.
