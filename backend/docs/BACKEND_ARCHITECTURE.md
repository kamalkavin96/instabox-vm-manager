# Infrastructure Manager — Backend Architecture

**Status:** Proposed engineering standard  
**Base package:** `com.kamalkavin96.backend`  
**Architecture:** Provider-Based Modular Monolith  
**Runtime:** Java 25, Spring Boot, Maven, PostgreSQL

---

## 1. Purpose

Build a scalable, maintainable backend organized by provider first,
technical layer second, and resource third.

Each provider must independently own its:

- Controllers
- Services
- Repositories
- Entities
- DTOs
- External API clients
- Configurations
- Properties
- Utilities
- Mappers
- Scheduled tasks
- Events
- Exceptions
- Validators

The primary providers are:

- Instabox
- Cloudflare
- Hugging Face

The application should initially operate as a single Spring Boot
application with a single executable JAR.

Additional providers must be introduced without restructuring
existing provider modules.

Independent deployments should be introduced only when justified
by actual scalability or operational requirements.

---

## 2. Technology Standards

| Category | Technology |
|---|---|
| Programming language | Java 25 |
| Backend framework | Spring Boot |
| Build tool | Maven |
| REST API | Spring MVC |
| Validation | Jakarta Validation |
| Database | PostgreSQL |
| ORM | Spring Data JPA |
| Optimized SQL queries | JdbcClient |
| Database migration | Flyway |
| External HTTP clients | RestClient |
| Reactive HTTP client | WebClient when required |
| SSH and SFTP | SSHJ |
| Terminal | Spring WebSocket |
| Security | Spring Security |
| Concurrency | Virtual Threads |
| Monitoring | Spring Boot Actuator |
| Metrics | Micrometer |
| Distributed tracing | OpenTelemetry |
| Unit testing | JUnit and Mockito |
| Integration testing | Testcontainers |
| Architecture testing | ArchUnit |
| Module validation | Spring Modulith (optional) |
| Containerization | Docker |
| Orchestration | Kubernetes when required |

All dependency versions must be compatible with the selected
Spring Boot release.

---

## 3. Overall Project Structure

```text
infrastructure-manager/
│
├── pom.xml
├── mvnw
├── mvnw.cmd
├── .mvn/
├── Dockerfile
├── compose.yaml
├── .env.example
├── .gitignore
├── README.md
│
├── docs/
│   └── BACKEND_ARCHITECTURE.md
│
├── scripts/
│
└── src/
    ├── main/
    │   ├── java/
    │   │   └── com/kamalkavin96/backend/
    │   │       │
    │   │       ├── BackendApplication.java
    │   │       │
    │   │       ├── common/
    │   │       ├── config/
    │   │       ├── security/
    │   │       ├── settings/
    │   │       │
    │   │       ├── instabox/
    │   │       ├── cloudflare/
    │   │       └── huggingface/
    │   │
    │   └── resources/
    │       ├── application.yml
    │       ├── application-local.yml
    │       ├── application-dev.yml
    │       ├── application-prod.yml
    │       ├── logback-spring.xml
    │       └── db/
    │           └── migration/
    │
    └── test/
        ├── java/
        │   └── com/kamalkavin96/backend/
        └── resources/
```

---

## 4. Provider Package Standard

Every provider must follow a consistent package structure.

```text
provider/
│
├── controller/
├── service/
├── repository/
├── entity/
├── dto/
├── client/
├── config/
├── properties/
├── mapper/
├── constants/
├── enums/
├── exception/
├── util/
├── scheduler/
├── event/
├── listener/
├── validator/
└── package-info.java
```

Packages must only be created when required.

For large providers, subdivide each technical layer by resource.

Examples:

```text
instabox.controller.machine
instabox.controller.docker
instabox.service.machine
instabox.service.docker
instabox.repository.docker
instabox.entity.docker
cloudflare.service.worker
huggingface.service.bucket
```

Do not create global controller, service, repository or entity
packages containing classes from every provider.

### 4.1 Package Responsibilities

| Package | Responsibility |
|---|---|
| controller | HTTP requests, validation and status codes |
| service | Business logic, authorization and transactions |
| repository | Database operations and optimized queries |
| entity | Database entity mappings |
| dto | Request, response and external API contracts |
| client | External provider API communication |
| config | Provider-specific Spring configurations |
| properties | Typed configuration properties |
| mapper | Entity, DTO and external model conversions |
| constants | Fixed values and API paths |
| enums | Resource states, types and actions |
| exception | Provider-specific exceptions |
| util | Stateless provider-specific helpers |
| scheduler | Background job triggers |
| event | Application events |
| listener | Event processing |
| validator | Business-specific validation |

---

## 5. Instabox Module

The Instabox module owns all Instabox-related functionality.

### Responsibilities

- Organization management
- Machine management
- Machine lifecycle management
- Port management
- Docker management
- SSH configuration and connections
- SFTP configuration and file operations
- WebSocket terminal
- Machine monitoring
- Webhook processing
- Background synchronization
- Credential management

### 5.1 Complete Package Structure

```text
instabox/
│
├── controller/
│   ├── machine/
│   │   ├── MachineController.java
│   │   ├── MachineLifecycleController.java
│   │   └── MachineSyncController.java
│   │
│   ├── organization/
│   │   └── OrganizationController.java
│   │
│   ├── port/
│   │   └── PortController.java
│   │
│   ├── docker/
│   │   ├── DockerFleetController.java
│   │   ├── DockerContainerController.java
│   │   ├── DockerImageController.java
│   │   ├── DockerVolumeController.java
│   │   ├── DockerNetworkController.java
│   │   └── DockerSyncController.java
│   │
│   ├── ssh/
│   │   └── SshController.java
│   │
│   ├── sftp/
│   │   └── SftpController.java
│   │
│   ├── monitoring/
│   │   └── MonitoringController.java
│   │
│   └── webhook/
│       └── InstaboxWebhookController.java
│
├── service/
│   ├── machine/
│   │   ├── MachineQueryService.java
│   │   ├── MachineCommandService.java
│   │   ├── MachineLifecycleService.java
│   │   └── MachineSyncService.java
│   │
│   ├── organization/
│   │   ├── OrganizationService.java
│   │   └── OrganizationSyncService.java
│   │
│   ├── port/
│   │   ├── PortService.java
│   │   └── PortSyncService.java
│   │
│   ├── docker/
│   │   ├── DockerFleetService.java
│   │   ├── DockerContainerService.java
│   │   ├── DockerImageService.java
│   │   ├── DockerVolumeService.java
│   │   ├── DockerNetworkService.java
│   │   ├── DockerActionService.java
│   │   └── DockerSyncService.java
│   │
│   ├── ssh/
│   │   ├── SshConnectionService.java
│   │   ├── SshCommandService.java
│   │   └── SshConfigurationService.java
│   │
│   ├── sftp/
│   │   ├── SftpFileService.java
│   │   ├── SftpTransferService.java
│   │   └── SftpConfigurationService.java
│   │
│   ├── terminal/
│   │   └── TerminalService.java
│   │
│   ├── monitoring/
│   │   ├── MetricsCollectionService.java
│   │   └── MetricsQueryService.java
│   │
│   ├── webhook/
│   │   ├── WebhookVerificationService.java
│   │   └── WebhookHandlerService.java
│   │
│   └── credential/
│       └── InstaboxCredentialService.java
│
├── entity/
│   ├── machine/
│   │   └── InstaboxMachine.java
│   │
│   ├── organization/
│   │   └── InstaboxOrganization.java
│   │
│   ├── port/
│   │   └── MachinePort.java
│   │
│   ├── docker/
│   │   ├── DockerContainer.java
│   │   ├── DockerContainerPort.java
│   │   ├── DockerContainerMount.java
│   │   ├── DockerContainerNetwork.java
│   │   ├── DockerImageDescription.java
│   │   ├── DockerImage.java
│   │   ├── DockerVolume.java
│   │   └── DockerNetwork.java
│   │
│   ├── ssh/
│   │   └── SshConfiguration.java
│   │
│   ├── sftp/
│   │   └── SftpConfiguration.java
│   │
│   └── monitoring/
│       └── MachineMetric.java
│
├── repository/
│   ├── machine/
│   │   └── MachineRepository.java
│   │
│   ├── organization/
│   │   └── OrganizationRepository.java
│   │
│   ├── port/
│   │   └── MachinePortRepository.java
│   │
│   ├── docker/
│   │   ├── DockerContainerRepository.java
│   │   ├── DockerContainerPortRepository.java
│   │   ├── DockerContainerMountRepository.java
│   │   ├── DockerContainerNetworkRepository.java
│   │   ├── DockerImageDescriptionRepository.java
│   │   ├── DockerImageRepository.java
│   │   ├── DockerVolumeRepository.java
│   │   └── DockerNetworkRepository.java
│   │
│   ├── ssh/
│   │   └── SshConfigurationRepository.java
│   │
│   ├── sftp/
│   │   └── SftpConfigurationRepository.java
│   │
│   └── monitoring/
│       └── MachineMetricRepository.java
│
├── dto/
│   ├── machine/
│   ├── organization/
│   ├── port/
│   ├── docker/
│   │   ├── request/
│   │   ├── response/
│   │   ├── projection/
│   │   └── external/
│   ├── ssh/
│   ├── sftp/
│   ├── terminal/
│   ├── monitoring/
│   └── webhook/
│
├── client/
│   ├── InstaboxMachineClient.java
│   ├── InstaboxLifecycleClient.java
│   ├── InstaboxOrganizationClient.java
│   ├── InstaboxPortClient.java
│   ├── InstaboxOperationClient.java
│   │
│   └── docker/
│       ├── DockerEngineClient.java
│       ├── DockerContainerClient.java
│       ├── DockerImageClient.java
│       ├── DockerVolumeClient.java
│       └── DockerNetworkClient.java
│
├── config/
│   ├── InstaboxRestClientConfig.java
│   ├── InstaboxSshConfig.java
│   └── InstaboxWebSocketConfig.java
│
├── properties/
│   ├── InstaboxProperties.java
│   ├── DockerProperties.java
│   ├── SshProperties.java
│   └── MonitoringProperties.java
│
├── mapper/
│   └── Resource-specific mappers
│
├── scheduler/
│   ├── MachineSyncScheduler.java
│   ├── PortSyncScheduler.java
│   ├── DockerSyncScheduler.java
│   ├── SshHealthScheduler.java
│   └── MetricsCollectionScheduler.java
│
├── websocket/
│   ├── TerminalWebSocketHandler.java
│   └── TerminalHandshakeInterceptor.java
│
├── session/
│   ├── SshSessionManager.java
│   ├── SshSessionRegistry.java
│   ├── ManagedSshSession.java
│   └── TerminalSessionRegistry.java
│
├── constants/
│   ├── InstaboxApiPaths.java
│   ├── DockerApiPaths.java
│   └── InstaboxConstants.java
│
├── enums/
│   ├── MachineState.java
│   ├── MachineAction.java
│   ├── DockerAction.java
│   └── SshConnectionStatus.java
│
├── exception/
├── event/
├── listener/
├── validator/
├── util/
└── package-info.java
```

---

## 6. Cloudflare Module

The Cloudflare module independently owns all Cloudflare-related
functionality.

### Responsibilities

- Account management
- Worker management
- Worker deployment
- Secret management
- DNS management
- Tunnel management
- Credential management
- Background synchronization

### 6.1 Complete Package Structure

```text
cloudflare/
│
├── controller/
│   ├── CloudflareAccountController.java
│   ├── CloudflareWorkerController.java
│   ├── CloudflareSecretController.java
│   ├── CloudflareDnsController.java
│   └── CloudflareTunnelController.java
│
├── service/
│   ├── account/
│   │   ├── CloudflareAccountService.java
│   │   └── CloudflareAccountSyncService.java
│   │
│   ├── worker/
│   │   ├── CloudflareWorkerService.java
│   │   ├── CloudflareWorkerDeploymentService.java
│   │   └── CloudflareWorkerSyncService.java
│   │
│   ├── secret/
│   │   └── CloudflareSecretService.java
│   │
│   ├── dns/
│   │   └── CloudflareDnsService.java
│   │
│   ├── tunnel/
│   │   └── CloudflareTunnelService.java
│   │
│   └── credential/
│       └── CloudflareCredentialService.java
│
├── entity/
│   ├── CloudflareAccount.java
│   ├── CloudflareWorker.java
│   ├── CloudflareDnsRecord.java
│   └── CloudflareTunnel.java
│
├── repository/
│   ├── CloudflareAccountRepository.java
│   ├── CloudflareWorkerRepository.java
│   ├── CloudflareDnsRepository.java
│   └── CloudflareTunnelRepository.java
│
├── dto/
│   ├── account/
│   ├── worker/
│   ├── secret/
│   ├── dns/
│   └── tunnel/
│
├── client/
│   ├── CloudflareAccountClient.java
│   ├── CloudflareWorkerClient.java
│   ├── CloudflareSecretClient.java
│   ├── CloudflareDnsClient.java
│   └── CloudflareTunnelClient.java
│
├── config/
│   └── CloudflareRestClientConfig.java
│
├── properties/
│   └── CloudflareProperties.java
│
├── mapper/
├── scheduler/
│
├── constants/
│   └── CloudflareApiPaths.java
│
├── enums/
├── exception/
├── validator/
├── event/
├── listener/
├── util/
└── package-info.java
```

---

## 7. Hugging Face Module

The Hugging Face module independently owns all Hugging Face-related
functionality.

### Responsibilities

- Account management
- Bucket management
- File management
- File uploads and downloads
- File transfers
- Credential management
- Background synchronization

### 7.1 Complete Package Structure

```text
huggingface/
│
├── controller/
│   ├── HuggingFaceAccountController.java
│   ├── HuggingFaceBucketController.java
│   └── HuggingFaceFileController.java
│
├── service/
│   ├── account/
│   │   └── HuggingFaceAccountService.java
│   │
│   ├── bucket/
│   │   ├── HuggingFaceBucketService.java
│   │   └── HuggingFaceBucketSyncService.java
│   │
│   ├── file/
│   │   ├── HuggingFaceFileService.java
│   │   └── HuggingFaceTransferService.java
│   │
│   └── credential/
│       └── HuggingFaceCredentialService.java
│
├── entity/
│   ├── HuggingFaceAccount.java
│   └── HuggingFaceBucket.java
│
├── repository/
│   ├── HuggingFaceAccountRepository.java
│   └── HuggingFaceBucketRepository.java
│
├── dto/
│   ├── account/
│   ├── bucket/
│   └── file/
│
├── client/
│   ├── HuggingFaceAccountClient.java
│   ├── HuggingFaceBucketClient.java
│   └── HuggingFaceFileClient.java
│
├── config/
│   └── HuggingFaceRestClientConfig.java
│
├── properties/
│   └── HuggingFaceProperties.java
│
├── mapper/
├── scheduler/
├── constants/
├── enums/
├── exception/
├── event/
├── listener/
├── validator/
├── util/
└── package-info.java
```

---

## 8. Shared Infrastructure

The common package contains only genuinely reusable functionality
that is independent of individual providers.

### 8.1 Common Package

```text
common/
│
├── exception/
│   ├── GlobalExceptionHandler.java
│   ├── ResourceNotFoundException.java
│   ├── ConflictException.java
│   └── ExternalApiException.java
│
├── dto/
│   ├── PageResponse.java
│   └── OperationResponse.java
│
├── entity/
│   ├── BaseEntity.java
│   └── AuditableEntity.java
│
├── client/
│   └── RestClientFactory.java
│
├── crypto/
│   ├── EncryptionService.java
│   └── SecretMaskingService.java
│
├── ssh/
│   ├── SshClientFactory.java
│   └── SshAuthenticationStrategy.java
│
├── concurrency/
│   └── BoundedTaskExecutor.java
│
├── constants/
│   └── ApiConstants.java
│
├── enums/
│   └── ProviderType.java
│
├── validation/
│   ├── ValidPort.java
│   └── PortValidator.java
│
└── util/
    ├── DateTimeUtils.java
    ├── JsonUtils.java
    └── NetworkUtils.java
```

### 8.2 Global Configuration

```text
config/
├── JacksonConfig.java
├── WebMvcConfig.java
├── OpenApiConfig.java
├── AsyncConfig.java
├── SchedulingConfig.java
└── CacheConfig.java
```

Only application-wide configurations belong in this package.

Provider-specific configurations must remain inside their
respective provider packages.

### 8.3 Security

```text
security/
├── config/
│   └── SecurityConfig.java
├── controller/
│   └── AuthController.java
├── service/
├── entity/
├── repository/
├── dto/
└── exception/
```

The security module provides centralized authentication and
authorization for all providers.

### 8.4 Settings

```text
settings/
├── controller/
├── service/
├── repository/
├── entity/
└── dto/
```

### 8.5 Shared Infrastructure Rules

- Common must not depend on any provider.
- Provider-specific business logic must not exist in common.
- Instabox-specific SSH sessions must remain inside Instabox.
- Generic SSH client creation may be shared.
- Avoid unnecessary wrappers around Spring Boot functionality.
- Do not create configuration classes when Spring Boot defaults
  are sufficient.

---

## 9. Dependency and Coding Rules

### 9.1 Standard Request Flow

```text
React Frontend
       |
       v
Provider Controller
       |
       v
Provider Service
       |
       +---------------------+
       |                     |
       v                     v
Provider Repository     Provider Client
       |                     |
       v                     v
   PostgreSQL           External API
```

### 9.2 Module Dependencies

```text
                  common
                    ^
                    |
       +------------+------------+
       |            |            |
    instabox    cloudflare   huggingface
```

| Dependency | Allowed |
|---|---|
| Instabox to Common | Yes |
| Cloudflare to Common | Yes |
| Hugging Face to Common | Yes |
| Common to Instabox | No |
| Common to Cloudflare | No |
| Common to Hugging Face | No |
| Controller to own Service | Yes |
| Service to own Repository | Yes |
| Service to own Client | Yes |
| Controller directly to Repository | No |
| Cross-provider internal Repository access | No |
| Circular provider dependencies | No |

Cross-provider communication must use public service interfaces,
orchestration services or application events.

### 9.3 General Coding Standards

- Use constructor-based dependency injection.
- Prefer immutable DTO records where practical.
- Use explicit entity-to-DTO mapping.
- Never return persistence entities directly from controllers.
- Never expose raw credentials in API responses.
- Keep controllers lightweight.
- Keep business logic inside services.
- Keep database operations inside repositories.
- Keep external HTTP communication inside clients.
- Avoid circular dependencies.
- Use meaningful class and method names.
- Avoid unnecessary abstractions.
- Avoid duplicate business logic.
- Use UTC Instant for timestamps.
- Format timestamps for display in the frontend.

### 9.4 Service Design

For complex resources, separate query, command and synchronization
responsibilities.

Example:

```text
instabox/service/machine/
├── MachineQueryService.java
├── MachineCommandService.java
├── MachineLifecycleService.java
└── MachineSyncService.java
```

| Service | Responsibility |
|---|---|
| QueryService | Read operations |
| CommandService | Create, update and delete |
| LifecycleService | Resource lifecycle operations |
| SyncService | External resource synchronization |

Simple CRUD resources may use a single service.

Do not introduce separate service classes without a meaningful
responsibility.

### 9.5 Transaction Management

- Use `@Transactional(readOnly = true)` for database read services.
- Use short write transactions for database persistence.
- Avoid holding database transactions open during SSH operations.
- Avoid holding transactions open during external HTTP requests.
- Perform remote operations outside database transactions where
  possible.
- Persist validated results using appropriate transaction boundaries.

### 9.6 Exception Handling

Use centralized exception handling through:

```java
@RestControllerAdvice
```

Use typed exceptions for:

- Resource not found
- Invalid requests
- Resource conflicts
- External API failures
- Authorization failures

Prefer Spring ProblemDetail for standardized API errors.

Preserve existing frontend error contracts during migration.

### 9.7 External API Communication

External API clients must own:

- HTTP request construction
- HTTP response handling
- Authentication
- Request headers
- Connection timeouts
- Read timeouts
- Error translation
- Provider-specific API behavior

Use bounded retries with jitter for transient failures.

Use idempotency for retryable mutation requests.

---

## 10. API and DTO Conventions

### 10.1 API Versioning

New endpoints should follow:

```text
/api/v1/{provider}/{resource}
```

Examples:

```text
/api/v1/instabox/machines
/api/v1/instabox/organizations
/api/v1/instabox/docker/fleet
/api/v1/cloudflare/workers
/api/v1/huggingface/buckets
```

Existing API contracts must remain compatible during refactoring.

Do not silently change internal numeric machine IDs into external
Instabox machine IDs or vice versa.

### 10.2 API Constants

File:

```text
common/constants/ApiConstants.java
```

```java
package com.kamalkavin96.backend.common.constants;

public final class ApiConstants {

    private ApiConstants() {
    }

    public static final String API_V1 = "/api/v1";

    public static final String INSTABOX =
            API_V1 + "/instabox";

    public static final String CLOUDFLARE =
            API_V1 + "/cloudflare";

    public static final String HUGGINGFACE =
            API_V1 + "/huggingface";
}
```

### 10.3 DTO Organization

DTOs must be organized by resource and responsibility.

```text
dto/
└── machine/
    ├── request/
    ├── response/
    ├── external/
    └── projection/
```

Example:

```text
instabox/dto/docker/
│
├── request/
│   ├── DockerActionRequest.java
│   ├── CreateContainerRequest.java
│   ├── PullImageRequest.java
│   └── DockerExecRequest.java
│
├── response/
│   ├── DockerFleetResponse.java
│   ├── DockerContainerResponse.java
│   ├── DockerImageResponse.java
│   ├── DockerVolumeResponse.java
│   ├── DockerNetworkResponse.java
│   └── DockerPortResponse.java
│
├── external/
│   ├── DockerEngineContainerResponse.java
│   ├── DockerEngineImageResponse.java
│   └── DockerEngineVolumeResponse.java
│
└── projection/
    └── DockerFleetSummaryProjection.java
```

| DTO Type | Responsibility |
|---|---|
| request | Incoming frontend requests |
| response | Outgoing frontend responses |
| external | External provider API contracts |
| projection | Optimized database query results |

Use Jakarta Validation and `@Valid` for incoming request DTOs.

Avoid introducing universal response envelopes if they break
existing Redux Toolkit Query consumers.

### 10.4 Docker Fleet API

The same Docker Fleet endpoint must serve both the global Docker
page and the machine-specific Docker tab.

```http
GET /api/v1/instabox/docker/fleet
```

```http
GET /api/v1/instabox/docker/fleet?machineId=m_xxxxx
```

Controller example:

```java
@RestController
@RequiredArgsConstructor
@RequestMapping(ApiConstants.INSTABOX + "/docker")
public class DockerFleetController {

    private final DockerFleetService dockerFleetService;

    @GetMapping("/fleet")
    public DockerFleetResponse getFleet(
            @RequestParam(required = false)
            String machineId) {

        return dockerFleetService.getFleet(machineId);
    }
}
```

### 10.5 Docker Fleet Response Contract

```json
{
    "containers": [
        {
            "container": {},
            "ports": [],
            "mounts": [],
            "networks": [],
            "imageDescription": {}
        }
    ],
    "images": [],
    "volumes": [],
    "networks": [],
    "ports": []
}
```

The response must preserve:

- Containers
- Container ports
- Container mounts
- Container networks
- Image descriptions
- Images
- Volumes
- Networks
- Published Docker ports

Return empty arrays for empty collections.

When machineId is provided, apply filtering and authorization to
every collection, including nested resources.

### 10.6 Docker Fleet Query Architecture

```text
DockerFleetController
          |
          v
DockerFleetService
          |
          +-- DockerContainerRepository
          |
          +-- DockerContainerPortRepository
          |
          +-- DockerContainerMountRepository
          |
          +-- DockerContainerNetworkRepository
          |
          +-- DockerImageDescriptionRepository
          |
          +-- DockerImageRepository
          |
          +-- DockerVolumeRepository
          |
          +-- DockerNetworkRepository
          |
          v
      PostgreSQL
```

Important rules:

- Fleet queries must read synchronized data from PostgreSQL.
- Fleet GET requests must not establish SSH connections.
- Avoid separate API calls for each Docker resource tab.
- Use bulk queries to assemble nested resources.
- Avoid N+1 database queries.
- Use machine ID and container ID together when associating
  container-related resources.
- Preserve existing live Docker operation endpoints.

---

## 11. Synchronization and Remote Operations

### 11.1 Synchronization Architecture

```text
Scheduler / Manual Sync Request
                |
                v
       Sync Coordinator
                |
                v
    Bounded Concurrent Operations
                |
       +--------+--------+
       |        |        |
      VM-1     VM-2     VM-N
       |        |        |
       +--------+--------+
                |
                v
     Validate and Normalize
                |
                v
     Short Database Transaction
                |
                v
      Publish Completion Event
```

### 11.2 Synchronization Rules

- Separate synchronization from frontend query APIs.
- Prevent overlapping synchronization for the same machine.
- Use bounded concurrency.
- Use connection and request timeouts.
- Preserve the last successful snapshot when a VM is unavailable.
- Never interpret a failed remote fetch as an empty inventory.
- Reconcile deleted resources only after a successful authoritative
  fetch.
- Expose synchronization timestamps.
- Record synchronization failures.
- Use distributed locking or a dedicated worker when deploying
  multiple backend replicas.

### 11.3 Suggested Synchronization Intervals

| Background Job | Default Interval |
|---|---|
| Machine synchronization | 60 seconds |
| Docker synchronization | 120 seconds |
| Port synchronization | 120 seconds |
| SSH connection health | 30 seconds |
| Metrics collection | 15 seconds |
| Cloudflare synchronization | 300 seconds |
| Hugging Face synchronization | 300 seconds |

All intervals must be configurable.

Tune these intervals according to actual infrastructure resource
usage and external provider rate limits.

### 11.4 Virtual Threads

Use Java virtual threads for suitable blocking I/O workloads.

Examples:

- External API requests
- SSH operations
- Docker synchronization
- SFTP operations
- Machine monitoring

Virtual threads do not eliminate the need for:

- Connection limits
- Database connection pool limits
- SSH session limits
- Rate limiting
- Timeouts
- Bounded concurrency

### 11.5 SSH Management

- Use centralized SSH connection management.
- Verify remote host keys.
- Use separate SSH channels for concurrent operations.
- Enforce connection timeouts.
- Enforce session limits.
- Close resources correctly.
- Track connection failures.
- Do not share a single interactive shell across unrelated
  concurrent operations.

### 11.6 Docker Operations

Separate live Docker operations from cached Docker inventory.

Live operations include:

- Container start and stop
- Container restart
- Container pause and resume
- Container creation and deletion
- Image pull and deletion
- Volume creation and deletion
- Network creation and deletion
- Container logs
- Container inspect
- Container exec

Validate Docker API methods and paths.

Safely encode shell arguments when executing Docker API requests
through SSH.

Never expose an unauthenticated Docker daemon TCP endpoint.

### 11.7 Terminal Management

```text
React xterm.js
       |
       v
WebSocket Handler
       |
       v
Terminal Service
       |
       v
SSH Session Manager
       |
       v
Linux Machine
```

Terminal WebSockets must support:

- Authenticated handshakes
- Per-machine authorization
- Input and output limits
- Session cleanup
- Connection lifecycle management

### 11.8 SFTP Management

- Authorize access to the requested machine.
- Authorize access to requested file paths.
- Stream large uploads and downloads.
- Close file handles and SSH channels correctly.
- Avoid loading large files entirely into memory.

---

## 12. Application Configuration

### 12.1 Configuration Files

```text
src/main/resources/
├── application.yml
├── application-local.yml
├── application-dev.yml
├── application-prod.yml
└── logback-spring.xml
```

### 12.2 application.yml

```yaml
spring:
  application:
    name: infrastructure-manager

  threads:
    virtual:
      enabled: true

  jpa:
    open-in-view: false
    hibernate:
      ddl-auto: validate

  flyway:
    enabled: true
    locations: classpath:db/migration

providers:

  instabox:
    enabled: true
    base-url: https://api.instabox.sh/v1

    docker:
      sync-enabled: true
      sync-interval: 120s
      max-concurrency: 10

    ssh:
      connect-timeout: 10s
      socket-timeout: 30s
      keep-alive-interval: 30s

    monitoring:
      enabled: true
      collection-interval: 15s

  cloudflare:
    enabled: true
    base-url: https://api.cloudflare.com/client/v4
    sync-interval: 300s

  huggingface:
    enabled: true
    base-url: https://huggingface.co
    sync-interval: 300s
```

### 12.3 Configuration Standards

- Use `@ConfigurationPropertiesScan` on the application class.
- Use provider-specific `@ConfigurationProperties` records.
- Validate configuration properties.
- Use qualified RestClient beans for each provider.
- Configure external API base URLs through properties.
- Avoid hardcoded environment-specific values.
- Select active Spring profiles externally.
- Explicitly connect enabled flags to conditional beans or
  scheduler guards.

Configuration flags alone do not disable modules automatically.

### 12.4 Secret Management

Never commit:

- Database passwords
- Instabox API keys
- Cloudflare API tokens
- Hugging Face access tokens
- SSH private keys
- Webhook signing secrets

Use:

- Environment variables
- Encrypted database storage
- Secret management systems

---

## 13. Database Architecture

### 13.1 Database Strategy

Initially use a single PostgreSQL database.

Separate major providers using logical PostgreSQL schemas.

```text
infrastructure_db/
│
├── instabox/
│   ├── organizations
│   ├── machines
│   ├── machine_ports
│   ├── docker_containers
│   ├── docker_container_ports
│   ├── docker_container_mounts
│   ├── docker_container_networks
│   ├── docker_image_descriptions
│   ├── docker_images
│   ├── docker_volumes
│   ├── docker_networks
│   ├── ssh_configurations
│   ├── sftp_configurations
│   └── machine_metrics
│
├── cloudflare/
│   ├── accounts
│   ├── workers
│   ├── dns_records
│   └── tunnels
│
├── huggingface/
│   ├── accounts
│   └── buckets
│
├── security/
│   ├── users
│   ├── roles
│   └── permissions
│
└── settings/
    └── application_settings
```

These schemas are the proposed target architecture.

Existing database tables and mappings must be preserved during
initial package refactoring.

### 13.2 Entity Mapping

Example:

```java
@Entity
@Table(
    name = "machines",
    schema = "instabox"
)
public class InstaboxMachine {

    // Entity fields
}
```

Only introduce schema-specific entity mappings after applying the
corresponding database migrations.

### 13.3 Database Constraints

| Resource | Recommended Unique Constraint |
|---|---|
| Docker containers | machine_id, container_id |
| Docker volumes | machine_id, volume_name |
| Docker networks | machine_id, network_id |
| Docker images | Based on image and repository/tag storage semantics |

Resource identifiers must be scoped appropriately to the machine
that owns them.

### 13.4 Database Performance

- Index machine IDs.
- Index external resource identifiers.
- Index commonly filtered columns.
- Avoid N+1 queries.
- Use projections for optimized read operations.
- Use JdbcClient for complex SQL queries when appropriate.
- Use pagination for growing collections.
- Introduce retention policies for historical metrics.
- Keep database transactions short.

### 13.5 Flyway Migration Structure

```text
src/main/resources/db/migration/
│
├── common/
│   └── V001__create_schemas.sql
│
├── instabox/
│   ├── V002__create_organizations.sql
│   ├── V003__create_machines.sql
│   ├── V004__create_ports.sql
│   └── V005__create_docker_tables.sql
│
├── cloudflare/
│   ├── V006__create_accounts.sql
│   └── V007__create_workers.sql
│
├── huggingface/
│   ├── V008__create_accounts.sql
│   └── V009__create_buckets.sql
│
└── security/
    └── V010__create_users.sql
```

### 13.6 Migration Rules

- Use globally unique migration versions when using one Flyway
  instance.
- Never modify previously applied migrations.
- Never delete previously applied migrations without an approved
  migration strategy.
- Back up the existing database before schema migration.
- Establish an appropriate baseline for existing databases.
- Do not enable automatic baseline blindly.
- Do not perform destructive schema changes without review.
- Use Hibernate ddl-auto validate when Flyway owns the schema.

The migration versions shown above are illustrative for a new
database. Existing databases must continue their established
migration history.

---

## 14. Security and Observability

### 14.1 Security Standards

All administrative APIs must require authentication and
appropriate authorization.

Authorization must consider:

- User identity
- User permissions
- Provider account
- Organization
- Machine
- Requested operation

Security requirements:

- Encrypt API keys at rest.
- Encrypt SSH private keys at rest.
- Never return secrets in API responses.
- Mask sensitive values in logs.
- Verify webhook signatures.
- Validate webhook timestamps.
- Prevent webhook replay attacks.
- Restrict CORS origins.
- Restrict WebSocket origins.
- Authorize WebSocket sessions.
- Protect administrative Actuator endpoints.

### 14.2 Audit Logging

Record administrative operations such as:

- Machine creation and deletion
- Machine lifecycle operations
- Docker management operations
- SSH operations
- SFTP file management
- Cloudflare resource changes
- Credential configuration changes

Do not include secrets or sensitive command output in audit logs.

### 14.3 Observability

Use:

- Spring Boot Actuator
- Micrometer
- OpenTelemetry
- Structured application logging
- Trace correlation

Monitor:

| Metric | Purpose |
|---|---|
| HTTP request latency | API performance |
| External API failures | Provider availability |
| Synchronization duration | Background job performance |
| Queue depth | Background workload |
| SSH connection count | Connection resource usage |
| Last successful synchronization | Data freshness |
| Database connection usage | Persistence health |

---

## 15. Testing and Architecture Enforcement

### 15.1 Test Structure

Mirror the production package structure.

```text
src/test/java/com/kamalkavin96/backend/
│
├── architecture/
│   └── ModuleArchitectureTest.java
│
├── common/
├── security/
├── settings/
│
├── instabox/
│   ├── controller/
│   ├── service/
│   ├── repository/
│   ├── client/
│   └── integration/
│
├── cloudflare/
│   ├── controller/
│   ├── service/
│   ├── repository/
│   ├── client/
│   └── integration/
│
└── huggingface/
    ├── controller/
    ├── service/
    ├── repository/
    ├── client/
    └── integration/
```

### 15.2 Testing Standards

| Component | Testing Approach |
|---|---|
| Service | Unit tests |
| Mapper | Unit tests |
| Controller | Spring MVC tests |
| Repository | PostgreSQL Testcontainers |
| External API client | Mocked HTTP integration tests |
| Flyway | Database migration tests |
| Security | Authentication and authorization tests |
| Architecture | ArchUnit |
| Frontend contracts | API contract tests |

Important scenarios:

- Partial synchronization failure
- Duplicate synchronization
- Unavailable machines
- Machine-specific Docker filtering
- Cross-machine resource isolation
- Webhook replay prevention
- SSH connection cleanup
- Database migration compatibility

### 15.3 Architecture Validation

Use ArchUnit to enforce:

- Common must not depend on provider modules.
- Controllers must not access repositories directly.
- Providers must not access another provider's internal repository.
- Providers must not have circular dependencies.

Spring Modulith may optionally be introduced for stronger
module-boundary verification.

When using Spring Modulith, explicitly configure public module
interfaces or named interfaces.

Do not assume all nested provider packages are publicly accessible.

Example:

```java
class ModuleArchitectureTest {

    @Test
    void verifyModules() {

        ApplicationModules
                .of(BackendApplication.class)
                .verify();
    }
}
```

This example requires the appropriate Spring Modulith dependency
and module configuration.

### 15.4 Build Verification

```bash
./mvnw clean verify
```

All architecture changes must pass build verification before
merging.

---

## 16. Naming Conventions

### 16.1 Java Class Naming

| Component | Naming Convention | Example |
|---|---|---|
| Controller | ResourceController | MachineController |
| Service | ResourceService | DockerFleetService |
| Query Service | ResourceQueryService | MachineQueryService |
| Command Service | ResourceCommandService | MachineCommandService |
| Repository | ResourceRepository | MachineRepository |
| Entity | Resource | InstaboxMachine |
| Request DTO | ActionResourceRequest | CreateMachineRequest |
| Response DTO | ResourceResponse | MachineResponse |
| External Client | ProviderResourceClient | InstaboxMachineClient |
| Mapper | ResourceMapper | MachineMapper |
| Scheduler | ResourceSyncScheduler | DockerSyncScheduler |
| Properties | ProviderProperties | InstaboxProperties |
| Event | ResourceActionEvent | MachineStateChangedEvent |

### 16.2 Package Naming

Use lowercase Java package names.

Correct:

```text
instabox.service.machine
instabox.service.docker
cloudflare.service.worker
huggingface.service.bucket
```

Use singular resource subpackages consistently.

Use:

```text
repository
```

Instead of mixing:

```text
repo
repositories
dao
```

Maintain consistent naming across all provider modules.

---

## 17. Backend Migration Plan

The existing backend must be migrated incrementally.

Do not rewrite the entire application in a single change.

### Phase 1: Existing Application Inventory

- Identify existing controllers.
- Identify existing API endpoints.
- Identify existing services.
- Identify existing repositories.
- Identify existing entities.
- Identify existing database tables.
- Identify existing scheduled jobs.
- Identify existing Spring bean names.
- Identify frontend API dependencies.
- Establish baseline tests.

### Phase 2: Foundation

Create the following root packages:

```text
common/
config/
security/
settings/
instabox/
cloudflare/
huggingface/
```

Move reusable infrastructure into the appropriate packages.

### Phase 3: Instabox Core

Refactor:

- Organizations
- Machines
- Machine lifecycle
- Machine ports

Preserve existing behavior and API contracts.

### Phase 4: Instabox Infrastructure

Refactor:

- Docker
- SSH
- SFTP
- Terminal
- Monitoring
- Webhooks

Remove duplicate implementations only after their consumers
have been migrated.

### Phase 5: Additional Providers

Refactor:

- Cloudflare
- Hugging Face

Ensure each provider owns its complete implementation.

### Phase 6: Application Integration

Verify:

- Java imports
- Spring component scanning
- Entity scanning
- Repository scanning
- Configuration property scanning
- Bean qualifiers
- Duplicate Spring bean names
- Duplicate controller mappings

### Phase 7: Frontend Compatibility

Verify existing React integrations.

Important endpoints and integrations include:

- Machine listing
- Machine details
- Organization management
- Docker Fleet
- Machine-specific Docker Fleet
- Port management
- SSH configuration
- SFTP configuration
- Terminal WebSocket
- Server-Sent Events

### Phase 8: Architecture Improvements

Introduce:

- Architecture validation tests
- Security improvements
- Synchronization limits
- Improved error handling
- Observability
- Integration tests

### Phase 9: Database Improvements

Introduce PostgreSQL schema separation and database improvements
through independently reviewed Flyway migrations.

### Phase 10: Cleanup

Remove legacy packages only after:

- All consumers have been migrated.
- Existing API contracts have been verified.
- Integration tests pass.
- Build verification passes.

---

## 18. Definition of Done for New Features

Every new backend feature must satisfy the following requirements.

### Architecture

- [ ] Feature belongs to the correct provider.
- [ ] Classes belong to the correct technical layer.
- [ ] Resource subpackages follow existing conventions.
- [ ] No unnecessary shared dependencies.
- [ ] No circular dependencies.
- [ ] No duplicate business logic.

### API

- [ ] Request DTO is defined where required.
- [ ] Request validation is implemented.
- [ ] Response DTO is defined.
- [ ] HTTP status codes are appropriate.
- [ ] Existing API contracts remain compatible.
- [ ] Error handling is implemented.

### Business Logic

- [ ] Business logic is implemented in services.
- [ ] Transaction boundaries are appropriate.
- [ ] External calls have timeouts.
- [ ] Resource usage is bounded.
- [ ] Synchronization failures are handled correctly.

### Database

- [ ] Database migrations are provided when required.
- [ ] Appropriate indexes are defined.
- [ ] Unique constraints are defined where required.
- [ ] Database queries avoid unnecessary operations.
- [ ] Existing database compatibility is maintained.

### Security

- [ ] Authentication is enforced.
- [ ] Authorization is enforced.
- [ ] Credentials are protected.
- [ ] Sensitive values are excluded from responses.
- [ ] Sensitive values are excluded from logs.

### Testing

- [ ] Unit tests are provided.
- [ ] Integration tests are provided where required.
- [ ] API contract compatibility is verified.
- [ ] Architecture validation passes.
- [ ] Maven build verification passes.

### Documentation

- [ ] API documentation is updated.
- [ ] Configuration properties are documented.
- [ ] Architecture documentation is updated when required.

---

## 19. Future Scalability

### 19.1 Additional Providers

New providers should be introduced as independent top-level
packages.

```text
com.kamalkavin96.backend/
│
├── common/
├── config/
├── security/
├── settings/
│
├── instabox/
├── cloudflare/
├── huggingface/
│
├── aws/
├── azure/
├── oracle/
├── digitalocean/
└── kubernetes/
```

Each new provider must follow the same package standard.

### 19.2 Shared Infrastructure Extraction

Generic SSH, Docker transport or other infrastructure components
may be extracted into shared packages when multiple providers
actually require the same functionality.

Avoid premature abstractions.

Provider-specific behavior must remain inside its provider.

### 19.3 Maven Multi-Module Architecture

The initial application should remain a single Maven project.

When stronger compile-time boundaries are required, consider:

```text
infrastructure-manager/
│
├── pom.xml
│
├── infrastructure-app/
│   └── pom.xml
│
├── infrastructure-common/
│   └── pom.xml
│
├── infrastructure-security/
│   └── pom.xml
│
├── infrastructure-instabox/
│   └── pom.xml
│
├── infrastructure-cloudflare/
│   └── pom.xml
│
└── infrastructure-huggingface/
    └── pom.xml
```

The application may continue producing a single executable
Spring Boot JAR.

### 19.4 Microservices

Independent microservices should only be introduced when there
is a demonstrated requirement for:

- Independent scaling
- Independent deployment
- Failure isolation
- Resource isolation
- Operational separation

Do not introduce microservices, database sharding, messaging
infrastructure or distributed transactions prematurely.

### 19.5 Architecture Summary

| Decision | Standard |
|---|---|
| Application architecture | Provider-based modular monolith |
| Package organization | Provider first, layer second, resource third |
| Build structure | Single Maven project initially |
| Deployment | Single executable Spring Boot JAR |
| Database | PostgreSQL |
| Database organization | Provider-specific schemas |
| Database migration | Flyway |
| Persistence | Spring Data JPA and JdbcClient |
| External API communication | RestClient |
| Concurrency | Bounded virtual threads |
| Authentication | Spring Security |
| Architecture validation | ArchUnit |
| Module validation | Spring Modulith when required |
| API version | /api/v1 |
| Frontend integration | React and Redux Toolkit Query |
| Future expansion | Independent provider packages |

---

## 20. Scope and Assumptions

This document defines the proposed backend engineering standard
for Infrastructure Manager.

It is not an audit of the existing backend repository.

The following are architectural recommendations:

- Package names
- Class names
- Database schema names
- Configuration property prefixes
- Synchronization intervals
- Future provider modules
- Future extension points

Some listed components may not exist in the current application.

Code examples are illustrative and do not represent a complete
standalone compilable application.

During implementation:

1. Preserve existing API contracts.
2. Preserve existing database mappings.
3. Refactor packages before changing database schemas.
4. Verify Spring Boot dependency compatibility.
5. Verify existing Flyway migration history.
6. Preserve existing application functionality.
7. Introduce improvements incrementally.
8. Verify every change through automated tests.

This document should be maintained as the primary backend
architecture reference for all future development and refactoring.