# Cloud Manager — Cross-platform command reference

One set of Bash scripts for Windows (Git Bash), macOS, Linux, WSL and other environments with Bash and the required Java/Node toolchain.

## 1. Install these files

Extract the archive into the project root that contains the sibling frontend and backend directories. Replace the old five scripts and command guide. Keep the new common.sh helper in the same script folder.

```text
instabox-vm-manager/
├── .gitattributes
├── frontend/
│   ├── package.json
│   └── package-lock.json
├── backend/
│   ├── .env
│   ├── pom.xml
│   ├── mvnw
│   └── mvnw.cmd
└── script/
    ├── common.sh
    ├── load-env.sh
    ├── start-dev.sh
    ├── build-frontend.sh
    ├── build-all.sh
    ├── start-prod.sh
    └── CLOUD_MANAGER_COMMANDS.md
```

If the root .gitattributes already exists, merge the supplied rules into it instead of replacing unrelated rules. All shell scripts in this archive have LF endings. Keep the native Windows and Unix Maven/Gradle wrappers in source control.

| Platform | Shell | Maven wrapper | Gradle wrapper |
|---|---|---|---|
| Windows | Git Bash | mvnw.cmd | gradlew.bat |
| macOS | Terminal / Bash | mvnw | gradlew |
| Linux | Bash | mvnw | gradlew |
| WSL | Bash inside Linux | mvnw | gradlew |
| Other Bash environments | Bash | Unix wrapper if supported | Unix wrapper if supported |

The scripts require Bash; they are not native CMD or PowerShell scripts. Windows uses CMD internally for native build wrappers and PowerShell for desktop terminal launching. On headless servers or unsupported desktop environments, use separate shells for the backend and frontend modes.

## 2. One-time setup

On Windows, install Git for Windows (Git Bash), Node.js/npm, and JDK 25. On macOS/Linux use your preferred installation methods. Install the build tools system-wide only if you do not use wrappers.

Check the toolchain:

```bash
java -version
javac -version
node -v
npm -v
```

From the project root:

```bash
chmod +x script/*.sh
```

You may also invoke the scripts using bash directly, so executable permission is not essential in Git Bash.

Windows Git Bash example:

```bash
cd /d/development/instabox-vm-manager
```

Linux or macOS: use cd with your local project path.

For use from Windows CMD, open Git Bash first, or invoke it explicitly (adjust the path to your Git installation):

```cmd
"C:\Program Files\Git\bin\bash.exe" script/build-all.sh --skip-tests
```

### Backend environment

Keep the real backend settings in backend/.env. The loader handles LF and CRLF without editing the file. Use trusted Bash-compatible assignments only. Quote values containing spaces or shell-special characters; use forward slashes for Windows file paths. Do not put confidential values in VITE_* variables. Do not commit .env files containing secrets.

Examples (use your actual application property names):

```dotenv
SERVER_PORT=8080
SSH_KNOWN_HOSTS='C:/Users/Kavin/.ssh/known_hosts'
SSH_PRIVATE_KEY_PATH='C:/Users/Kavin/.ssh/instabox_ed25519'
```

On Linux/macOS, replace the SSH paths with the correct absolute home-directory paths. The SSH files must exist and be readable by the application user.

Manage JAVA_HOME at the operating-system level rather than putting a platform-specific path in backend/.env. If JAVA_HOME is missing, the scripts attempt to derive it from the installed Java runtime. If it is incorrect, they report an error rather than silently selecting another Java installation. Use the JDK 25 required by your project.

## 3. Quick reference

| Requirement | Command (from project root) |
|---|---|
| Start both development servers | `bash script/start-dev.sh` |
| Start backend only | `bash script/start-dev.sh backend` |
| Start frontend only | `bash script/start-dev.sh frontend` |
| Build and copy React | `bash script/build-frontend.sh` |
| Build both with tests | `bash script/build-all.sh` |
| Build both without tests | `bash script/build-all.sh --skip-tests` |
| Repackage backend with tests | `bash script/build-all.sh --backend-only` |
| Repackage backend without tests | `bash script/build-all.sh --backend-only --skip-tests` |
| Run existing combined JAR | `bash script/start-prod.sh` |
| Run on port 9090 | `bash script/start-prod.sh --server.port=9090` |
| Activate prod profile | `bash script/start-prod.sh --spring.profiles.active=prod` |
| Run with custom port and profile | `bash script/start-prod.sh --server.port=9090 --spring.profiles.active=prod` |
| Build and run with tests | `bash script/build-all.sh && bash script/start-prod.sh` |
| Build and run without tests | `bash script/build-all.sh --skip-tests && bash script/start-prod.sh` |
| Build and run without tests on port 9090 | `bash script/build-all.sh --skip-tests && bash script/start-prod.sh --server.port=9090` |
| Repackage backend and run with tests | `bash script/build-all.sh --backend-only && bash script/start-prod.sh` |
| Repackage backend and run without tests | `bash script/build-all.sh --backend-only --skip-tests && bash script/start-prod.sh` |
| Repackage backend and run on port 9090 without tests | `bash script/build-all.sh --backend-only --skip-tests && bash script/start-prod.sh --server.port=9090` |
| Run a specific JAR | `bash script/start-prod.sh --jar backend/target/backend-0.0.1-SNAPSHOT.jar` |
| Display build options | `bash script/build-all.sh --help` |
| Display production startup options | `bash script/start-prod.sh --help` |
| Display development startup options | `bash script/start-dev.sh --help` |

## 4. Development (மேம்பாடு — Mempadu)

```bash
bash script/start-dev.sh
```

Starts React and Spring Boot in independent terminal windows where a supported desktop launcher is available. If desktop launching is unavailable, run these commands in two terminals:

```bash
bash script/start-dev.sh backend
```

```bash
bash script/start-dev.sh frontend
```

The frontend launcher installs missing dependencies when node_modules is absent. Typical development URLs are http://localhost:5173/app/ (if the /app router basename has been configured) and http://localhost:8080. Adjust them for your actual ports and routes. Vite should proxy /api and /ws to the backend.

## 5. Frontend and complete builds (உருவாக்கம் — Uruvakkam)

```bash
bash script/build-frontend.sh
```

Uses npm ci when a lock file exists, otherwise npm install. Runs npm run build, verifies dist/index.html, then copies frontend/dist contents into backend/src/main/resources/static/. Existing backend static resources are preserved, so obsolete React assets can accumulate across builds.

Build both applications:

```bash
bash script/build-all.sh
```

Intentionally skip tests only when appropriate:

```bash
bash script/build-all.sh --skip-tests
```

If the frontend already built successfully (for example, Maven download failed), reuse the copied build:

```bash
bash script/build-all.sh --backend-only --skip-tests
```

The backend-only mode requires static/index.html to exist and does not run npm. It is the caller's responsibility to ensure that the copied UI is up to date.

Maven packaging uses clean package; Gradle uses clean test bootJar (or clean bootJar -x test). Output directories: backend/target or backend/build/libs.

## 6. Production (உற்பத்திச் சூழல் — Urpathi Suzhal)

```bash
bash script/start-prod.sh --server.port=9090
```

Run with a Spring profile and custom port:

```bash
bash script/start-prod.sh --spring.profiles.active=prod --server.port=9090
```

The default startup selects a single candidate JAR, ignoring known plain, sources, javadoc and test JAR variants. If several remain, select the intended executable explicitly:

```bash
bash script/start-prod.sh --jar backend/target/backend-0.0.1-SNAPSHOT.jar --server.port=9090
```

Replace the example filename with the actual JAR. The --jar option must come before Spring Boot arguments.

Build and run in one command:

```bash
bash script/build-all.sh --skip-tests && bash script/start-prod.sh --server.port=9090
```

For a JAR-only VM deployment without the project checkout, place the JAR and trusted .env together and run in Bash:

```bash
set -a
source .env
set +a
java -jar backend-0.0.1-SNAPSHOT.jar --server.port=9090
```

Use LF and shell-compatible syntax in that standalone .env.

## 7. Verification and stopping

Open http://localhost:9090/app/ (if the /app prefix is configured), or the URL appropriate to your app. Test page refresh, API requests, WebSocket terminal and file transfer. Press Ctrl+C in each server terminal to stop it.

## 8. Troubleshooting

| Symptom | Action |
|---|---|
| Unix wget failure on Windows | Confirm mvnw.cmd exists; the revised scripts select it first. |
| Native wrapper also fails to download | Check repository URL, Windows proxy and network; do not disable certificate verification. |
| JAVA_HOME incorrect | Set it to the JDK directory, not bin. Reopen the terminal. |
| Shell file contains CRLF | Use the supplied LF files and .gitattributes rules. |
| Hibernate cannot determine dialect | Check backend/.env, datasource URL and database connectivity; review the preceding JDBC error. |
| Only backend packaging failed | Use --backend-only after a successful frontend copy. |
| React refresh returns 404 | Check the Spring Boot SPA forwarding mapping and React Router basename. |
| Multiple candidate JARs | Use --jar PATH to select the actual executable. |
| No desktop terminal found | Use backend and frontend modes in separate Bash sessions. |
| SSH known_hosts missing | Check the configured host-key path, file permissions and verified host entries. |

## 9. Implementation and validation notes

- common.sh centralizes project paths, OS detection, Java resolution and native Maven/Gradle command selection.
- load-env.sh loads the trusted backend environment in the current shell; it is not meant to be executed as a standalone process. It normalizes CRLF in memory.
- Backend environment loading happens after the frontend build and separately from the frontend dev command. Secrets already exported by a parent shell can still be inherited; avoid exporting backend secrets globally.
- The archive contains no project credentials.
- The scripts preserve static files rather than deleting the entire static directory.
- Bash syntax checks and mock-based integration checks passed for Unix and Windows command selection, CRLF environment loading, paths with spaces, test-skipping, backend-only builds, Gradle, failure propagation and explicit JAR selection.
- Actual Windows/macOS desktop terminal and native build processes were not available for live testing. No full application build against your database or cloud accounts was performed.
