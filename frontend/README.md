# Student Management – Frontend

React 19 + Vite single-page app for the Spring Boot **student-management** API.
Runtime dependencies: `react`, `react-dom` only (hash router, CSS and icons are built in).

## Run it

```bash
# 1. backend (from the project root)
mvn spring-boot:run          # http://localhost:8080

# 2. frontend (this folder)
npm install
npm run dev                  # http://localhost:5173
```

In development Vite proxies `/api` to `http://localhost:8080` (see `vite.config.js`),
so **no CORS setup is needed**. Use `npm run build` and `npm run preview` for a production build
(preview also proxies `/api`).

Optional environment variables (copy `.env.example` to `.env`):

| Variable | Purpose |
|---|---|
| `VITE_BACKEND_URL` | Where the dev/preview proxy forwards `/api` (default `http://localhost:8080`). |
| `VITE_API_BASE_URL` | Absolute API origin for a build hosted separately from the API. Requires CORS on the backend (below). |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Dashboard | `GET /api/departments/{id}/students`, `GET /api/students/{id}/courses` (counts, chart, recent students) |
| Departments | `POST /api/departments`, `GET /api/departments/{id}/students` |
| Students | `POST /api/students`, `GET /api/departments/{id}/students` (search + department filter) |
| Student detail | `POST /api/students/{id}/profile`, `POST /api/students/{id}/courses/{courseId}`, `GET /api/students/{id}/courses` |
| Courses | `POST /api/courses`, `GET /api/students/{id}/courses` (enrollment sync) |

Validation mirrors the backend (`@NotBlank`, `@Email`, `@NotNull`, column lengths), and server
errors (400 field errors, 404, 409 conflicts, network failures) are shown inline or as toasts.

## Limits that come from the current API

The backend has no "list all", "get by id", update or delete endpoints, so the app works around it:

- **Departments and courses** cannot be listed. The app remembers the ones created in it (browser `localStorage`),
  and rediscovers courses through students' enrollments (**Courses → Sync enrollments**).
  Departments made elsewhere (Postman, SQL) can be added with **Departments → Link by ID**.
- **Students** are always loaded live, through the known departments.
- A student's **profile** can be created but not read back, so its details are shown only if it was saved from this browser.
- "Remove" on a department only forgets it locally; nothing is deleted on the server.
- Reset the browser memory any time with **Dashboard → Clear local cache**.

Adding `GET /api/departments`, `GET /api/courses` and `GET /api/students` (plus `GET /api/students/{id}`)
would remove most of this workaround; ask and the UI can be switched to use them.

## CORS (only if you deploy the frontend on another origin)

```java
@Configuration
public class CorsConfig implements WebMvcConfigurer {
    @Override public void addCorsMappings(CorsRegistry r) {
        r.addMapping("/api/**").allowedOrigins("https://your-frontend-host")
         .allowedMethods("GET", "POST", "PUT", "DELETE");
    }
}
```
