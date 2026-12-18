# Cloud Manager — Command Reference

Development, build and production commands for the React + Spring Boot project.

## 1. Project structure

```text
instabox-vm-manager/
├── frontend/
│   ├── package.json
│   └── package-lock.json
├── backend/
│   ├── .env
│   ├── pom.xml
│   └── mvnw
└── script/
    ├── load-env.sh
    ├── start-dev.sh
    ├── build-frontend.sh
    ├── build-all.sh
    └── start-prod.sh
```

Run the commands in this guide from the project root (the directory containing `frontend`, `backend` and `script`).

### One-time setup

```bash
chmod +x script/*.sh
```

Make sure Node.js, npm and a Java version compatible with the backend are installed. The Maven wrapper is used when available. The backend environment variables are kept in `backend/.env`, using the variable names expected by the application. Keep the file private and ignored by Git.

## 2. Quick command reference

| Requirement | Command |
|---|---|
| Start development servers | `./script/start-dev.sh` |
| Start backend only | `./script/start-dev.sh backend` |
| Start frontend only | `./script/start-dev.sh frontend` |
| Build and copy React only | `./script/build-frontend.sh` |
| Build everything with tests | `./script/build-all.sh` |
| Build everything without tests | `./script/build-all.sh --skip-tests` |
| Run existing production JAR | `./script/start-prod.sh` |
| Run on port 9090 | `./script/start-prod.sh --server.port=9090` |
| Run with production profile | `./script/start-prod.sh --spring.profiles.active=prod` |
| Build and run with tests | `./script/build-all.sh && ./script/start-prod.sh` |
| Build and run without tests | `./script/build-all.sh --skip-tests && ./script/start-prod.sh` |

## 3. Development (மேம்பாடு — Mempadu)

### Start both React and Spring Boot

```bash
./script/start-dev.sh
```

The launcher opens separate terminals on macOS or supported Linux desktops. React runs through Vite with hot reload; Spring Boot runs separately and loads `backend/.env`.

- React: http://localhost:5173
- Spring Boot: http://localhost:8080

These are the expected default ports; your configuration may override them.

### Start Spring Boot only

```bash
./script/start-dev.sh backend
```

### Start React only

```bash
./script/start-dev.sh frontend
```

If frontend dependencies have not yet been installed:

```bash
(cd frontend && npm ci)
```

Use `npm install` instead if there is no package-lock.json. The Vite proxy must forward /api and /ws to the backend.

## 4. Frontend build (முன்பக்க உருவாக்கம் — Munpakka Uruvakkam)

```bash
./script/build-frontend.sh
```

The script installs dependencies (npm ci when a lock file exists, otherwise npm install), runs npm run build, verifies dist/index.html and copies the build contents:

```text
frontend/dist/  →  backend/src/main/resources/static/
```

Use this after changing only React code, then restart Spring Boot if needed. This command does not package or start the backend.

Verify the copy:

```bash
ls -lh backend/src/main/resources/static/index.html
ls backend/src/main/resources/static/assets
```

## 5. Complete build (முழுமையான உருவாக்கம் — Muzhumaiyana Uruvakkam)

### Build with tests enabled (recommended)

```bash
./script/build-all.sh
```

Builds React, copies the frontend files, loads backend/.env, runs backend tests and packages the combined application.

### Build without running tests

```bash
./script/build-all.sh --skip-tests
```

Use only when intentionally packaging without executing tests. This does not fix failed tests or database connection problems.

### Rebuild only the Maven JAR

If a successful frontend build has already been copied to static, avoid repeating the npm build:

```bash
(
    cd backend
    source ../script/load-env.sh
    bash ./mvnw clean package
)
```

For an intentional test skip:

```bash
(
    cd backend
    source ../script/load-env.sh
    bash ./mvnw clean package -DskipTests
)
```

Replace bash ./mvnw with mvn if the wrapper is absent. Maven outputs JAR files under backend/target; Gradle normally outputs under backend/build/libs.

## 6. Production (உற்பத்திச் சூழல் — Urpathi Suzhal)

### Run the existing combined JAR

```bash
./script/start-prod.sh
```

Open http://localhost:8080 (or the configured port). React and the backend are served from a single Spring Boot process. Node.js and the Vite dev server are not required to run the packaged application.

### Use a different port

```bash
./script/start-prod.sh --server.port=9090
```

Open http://localhost:9090.

### Use a Spring profile

```bash
./script/start-prod.sh --spring.profiles.active=prod
```

### Specify both profile and port

```bash
./script/start-prod.sh --spring.profiles.active=prod --server.port=9090
```

### Build and start in a single command

With tests:

```bash
./script/build-all.sh && ./script/start-prod.sh
```

Without tests:

```bash
./script/build-all.sh --skip-tests && ./script/start-prod.sh
```

The && operator ensures that startup runs only if the build succeeds.

## 7. Stop or restart

Press Ctrl+C in the terminal running the application. For separate development terminals, stop both the backend and frontend individually.

To restart an existing production build, stop the old process and run:

```bash
./script/start-prod.sh
```

## 8. Troubleshooting

| Problem | Action |
|---|---|
| Permission denied | Run chmod +x script/*.sh from the project root, or invoke the script with bash. |
| npm compilation failure | Fix the reported TypeScript or build errors and rerun build-frontend.sh. |
| Hibernate cannot determine dialect | Check backend/.env, the datasource URL, credentials, active profile and database connectivity. Review the original JDBC or HikariCP error before the dialect exception. |
| Backend context test fails | Fix the configuration, or intentionally use --skip-tests for packaging only. |
| React route refresh returns 404 | Verify the Spring Boot frontend-forwarding controller and that index.html is packaged. |
| Multiple JAR files found | The startup script refuses to choose between multiple candidates; inspect and retain the intended executable JAR. |
| Port already in use | Stop the old process or pass --server.port=9090. |
| Monitoring iframe blank under HTTPS | Use HTTPS monitoring URLs and verify that the monitoring server allows embedding. |

## 9. Operational notes

- The .env file must be trusted and shell-compatible because load-env.sh reads it using source. Quote values with shell-special characters; never commit or print secrets.
- The backend .env is loaded for backend development, backend builds and production startup. It is not deliberately loaded for a standalone React build.
- Existing backend static resources are preserved. Old hashed React assets can remain after repeated builds; clean only generated assets when appropriate.
- Production startup expects one candidate application JAR after known non-executable variants are excluded.
- Commands are based on the five scripts discussed for the sibling frontend/backend layout. They have not been executed against the full local application.
