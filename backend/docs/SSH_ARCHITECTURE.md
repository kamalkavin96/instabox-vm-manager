# SSH Module — Architecture and Engineering Standards

## Document Information

| Property | Value |
|---|---|
| Module | SSH Manager |
| Base Package | com.kamalkavin96.backend.ssh |
| Architecture | Provider-Agnostic Modular Architecture |
| Application Architecture | Modular Monolith |
| Language | Java 25 |
| Framework | Spring Boot |
| SSH Library | SSHJ |
| Concurrency Model | Virtual Threads with Bounded Concurrency |
| API Prefix | /api/v1/ssh |
| Deployment | Single Spring Boot Application |
| Status | Proposed Engineering Standard |

---

## 1. Purpose

The SSH module provides centralized, reusable and provider-independent
SSH connection management for Infrastructure Manager.

The module must support SSH-compatible servers regardless of their
infrastructure provider.

Supported infrastructure may include:

- Instabox
- AWS EC2
- Microsoft Azure
- Oracle Cloud Infrastructure
- Google Cloud Platform
- DigitalOcean
- Standalone Linux servers
- On-premises servers
- Local virtual machines
- Other SSH-compatible infrastructure

The SSH module must not contain provider-specific business logic,
database entities, repositories or external provider API clients.

Provider modules supply SSH connection configurations.

The SSH module owns the complete lifecycle of SSH connections,
sessions, command execution and connection recovery.

---

## 2. Architecture Objectives

The SSH module must be:

- Simple
- Stable
- Scalable
- Maintainable
- Reusable
- Provider-independent
- Thread-safe
- Secure
- Testable
- Observable
- Backward-compatible

The implementation must follow the Single Responsibility Principle.

Avoid large classes that combine unrelated responsibilities.

Avoid unnecessary abstractions, interfaces, wrappers and design
patterns that do not provide meaningful benefits.

The preferred class size is approximately 50 to 150 lines.

Classes exceeding 200 lines should be reviewed for opportunities
to separate responsibilities.

Line count is a guideline, not a mandatory restriction.

Do not split cohesive logic solely to reduce line count.

---

## 3. Technology Standards

| Category | Technology |
|---|---|
| Programming Language | Java 25 |
| Application Framework | Spring Boot |
| SSH Protocol Library | SSHJ |
| REST API | Spring MVC |
| Validation | Jakarta Validation |
| Configuration | Spring Configuration Properties |
| Concurrency | Java Virtual Threads |
| Connection Registry | ConcurrentHashMap with lifecycle coordination |
| Concurrency Control | Semaphore and explicit locks |
| Scheduling | Spring Scheduling |
| Logging | SLF4J |
| Metrics | Micrometer |
| Monitoring | Spring Boot Actuator |
| Unit Testing | JUnit and Mockito |
| Integration Testing | Testcontainers with SSH test server |
| Architecture Testing | ArchUnit |
| Build Tool | Maven |

Use the SSHJ version compatible with the application's Java
and dependency configuration.

Do not introduce a second SSH library without a demonstrated
technical requirement.

---

## 4. Application-Level Architecture

SSH is an independent top-level module.

```text
com.kamalkavin96.backend/
│
├── BackendApplication.java
│
├── common/
├── config/
├── security/
├── settings/
│
├── ssh/
│
├── instabox/
├── cloudflare/
└── huggingface/
```

Future modules may include:

```text
com.kamalkavin96.backend/
│
├── common/
├── config/
├── security/
├── settings/
│
├── ssh/
├── sftp/
├── docker/
├── terminal/
├── monitoring/
│
├── instabox/
├── cloudflare/
├── huggingface/
├── aws/
├── azure/
├── oracle/
└── kubernetes/
```

The SSH module must remain independent of these modules.

Docker, SFTP, Terminal and Monitoring may reuse the SSH module.

They must not implement duplicate SSH connection management.

---

## 5. High-Level Architecture

```text
                  Provider Modules
                         │
        ┌────────────────┼────────────────┐
        │                │                │
     Instabox           AWS             Azure
        │                │                │
        └────────────────┼────────────────┘
                         │
                  Generic SSH API
                         │
                         ▼
                 SshSessionManager
                         │
          ┌──────────────┼──────────────┐
          │              │              │
     Registration    Connection      Command
       Service        Service        Service
          │              │              │
          └──────────────┼──────────────┘
                         │
                Connection Registry
                         │
                 Managed Connection
                         │
                    SSH Session
                         │
             ┌───────────┴───────────┐
             │                       │
      Persistent Shell        Independent Channel
             │                       │
             └───────────┬───────────┘
                         │
                        SSHJ
                         │
                         ▼
                    Remote Server
```

The SSH module must treat all remote servers equally.

Provider-specific authentication requirements must be represented
through standard SSH configuration options.

---

## 6. Complete SSH Package Structure

```text
ssh/
│
├── controller/
│   ├── SshConnectionController.java
│   ├── SshCommandController.java
│   └── SshShellController.java
│
├── service/
│   ├── SshSessionManager.java
│   ├── SshRegistrationService.java
│   ├── SshConnectionService.java
│   ├── SshCommandService.java
│   ├── SshShellService.java
│   └── SshStatusService.java
│
├── connection/
│   ├── SshClientFactory.java
│   ├── SshAuthenticator.java
│   ├── SshHostKeyVerifier.java
│   ├── SshConnectionRegistry.java
│   └── ManagedSshConnection.java
│
├── session/
│   ├── SshSession.java
│   ├── PersistentShell.java
│   └── ShellChannel.java
│
├── executor/
│   ├── SshTaskExecutor.java
│   ├── SshCommandExecutor.java
│   ├── PersistentCommandExecutor.java
│   ├── IndependentCommandExecutor.java
│   └── CommandOutputReader.java
│
├── model/
│   ├── SshConnectionConfig.java
│   ├── SshConnectionSnapshot.java
│   └── SshEventHistory.java
│
├── dto/
│   ├── request/
│   │   ├── SshConnectionDto.java
│   │   └── SshCommandRequest.java
│   │
│   └── response/
│       ├── SshCommandResult.java
│       ├── SshConnectionStatusDto.java
│       ├── SshConnectionDetailsDto.java
│       ├── SshEventDto.java
│       ├── SshSummaryDto.java
│       └── ShellStatusDto.java
│
├── source/
│   ├── VmSource.java
│   └── ConfiguredVmSource.java
│
├── config/
│   └── SshManagerConfig.java
│
├── properties/
│   └── SshManagerProperties.java
│
├── scheduler/
│   └── SshReconnectScheduler.java
│
├── lifecycle/
│   └── SshApplicationLifecycle.java
│
├── retry/
│   └── SshRetryPolicy.java
│
├── mapper/
│   ├── SshConfigurationMapper.java
│   └── SshStatusMapper.java
│
├── validator/
│   └── SshConfigurationValidator.java
│
├── enums/
│   ├── SshAuthType.java
│   ├── HostKeyVerificationType.java
│   └── SshConnectionStatus.java
│
├── exception/
│   ├── SshExceptionHandler.java
│   ├── VmBusyException.java
│   └── VmUnavailableException.java
│
├── util/
│   ├── SshErrors.java
│   ├── ShellCommandUtils.java
│   └── ShellCommandProtocol.java
│
└── package-info.java
```

This structure represents the target architecture.

Create packages and classes only when their responsibilities
are required.

Do not create empty packages or unnecessary pass-through classes.

The SSH module does not require its own entity or repository
packages unless generic SSH configuration persistence becomes
an actual application requirement.

Provider-specific SSH configuration persistence must remain
inside the respective provider.

---

## 7. Package Responsibilities

| Package | Responsibility |
|---|---|
| controller | HTTP endpoints and request validation |
| service | SSH operations and business coordination |
| connection | SSH client creation and connection state |
| session | Authenticated transport and shell lifecycle |
| executor | Command execution and task concurrency |
| model | Internal immutable configuration and state snapshots |
| dto | Public API request and response contracts |
| source | Generic connection configuration sources |
| config | Spring bean configuration |
| properties | Typed application configuration |
| scheduler | Reconnection scheduling |
| lifecycle | Application startup and shutdown |
| retry | Retry policy and backoff calculation |
| mapper | Configuration and response conversion |
| validator | SSH configuration validation |
| enums | Authentication methods and connection states |
| exception | SSH-specific exceptions |
| util | Stateless SSH helper functions |

Each package must have a clear responsibility.

Avoid placing stateful connection management inside utility classes.

---

## 8. Dependency Rules

### 8.1 Module-Level Dependencies

```text
                       common
                          ▲
                          │
                         ssh
                          ▲
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
     instabox            aws              azure
```

| Dependency | Allowed |
|---|---|
| SSH to Common | Yes |
| SSH to SSHJ | Yes |
| SSH to Spring Boot | Yes |
| Instabox to SSH | Yes |
| AWS to SSH | Yes |
| Azure to SSH | Yes |
| Docker to SSH | Yes |
| SFTP to SSH | Yes |
| Terminal to SSH | Yes |
| Monitoring to SSH | Yes |
| SSH to Instabox | No |
| SSH to AWS | No |
| SSH to Azure | No |
| SSH to Provider Entity | No |
| SSH to Provider Repository | No |
| Common to SSH | No |

The SSH module must not import classes from provider modules.

### 8.2 Internal Dependencies

```text
controller
    │
    ▼
service
    │
    ├── connection
    ├── session
    ├── executor
    ├── mapper
    └── validator
```

Internal rules:

- Controllers must not create SSH clients.
- Controllers must not manage SSH sessions.
- Controllers must not access connection maps directly.
- Services must coordinate operations.
- Connection components must own transport lifecycle.
- Executors must own command execution.
- DTOs must not contain business logic.
- Utility classes must not own mutable global state.
- Schedulers must delegate operations to services.
- Avoid circular dependencies between services.

Provider modules should consume only documented SSH public
interfaces and DTOs.

---

## 9. Public SSH Facade

### 9.1 SshSessionManager

Location:

```text
ssh/service/SshSessionManager.java
```

The SshSessionManager is the primary public entry point for
other application modules.

It must act as a lightweight facade.

Responsibilities:

- Delegate registration operations.
- Delegate connection operations.
- Delegate command execution.
- Delegate shell operations.
- Delegate status operations.

It must not directly contain:

- SSH client creation.
- Authentication implementation.
- Connection registry implementation.
- Thread creation.
- Retry calculations.
- Shell output parsing.
- Command execution implementation.

### 9.2 Public Operations

The facade should preserve the existing operations.

```text
SshSessionManager
│
├── register()
├── registerAndConnect()
├── registerAll()
├── remove()
│
├── connect()
├── reconnect()
├── disconnect()
│
├── execute()
├── executeOnAll()
│
├── getShellStatus()
├── restartShell()
├── closeShell()
│
├── getStatus()
├── getDetails()
├── getEvents()
├── getAllStatuses()
└── getSummary()
```

Existing public method signatures must be preserved where possible.

If signatures must change, provide compatibility methods until
all existing consumers have been migrated.

### 9.3 Example Facade

```java
@Service
@RequiredArgsConstructor
public class SshSessionManager {

    private final SshRegistrationService registrationService;
    private final SshConnectionService connectionService;
    private final SshCommandService commandService;
    private final SshShellService shellService;
    private final SshStatusService statusService;

    public SshConnectionStatusDto register(
            SshConnectionDto config) {

        return registrationService.register(config);
    }

    public SshConnectionStatusDto connect(String vmId) {

        return connectionService.connect(vmId);
    }

    public SshCommandResult execute(
            String vmId,
            SshCommandRequest request) throws IOException {

        return commandService.execute(vmId, request);
    }

    public SshConnectionStatusDto getStatus(String vmId) {

        return statusService.getStatus(vmId);
    }
}
```

This example illustrates delegation.

The complete implementation must preserve all existing operations.

---

## 10. Service Architecture

### 10.1 SshRegistrationService

Responsibilities:

- Register a new SSH connection configuration.
- Validate connection configuration.
- Reject duplicate connection identifiers.
- Register multiple connections.
- Register and connect.
- Remove registered connections.
- Coordinate connection cleanup during removal.

Bulk registration must not leave unintended partial registrations.

Validate the complete batch before committing registry changes.

Coordinate bulk registration with concurrent single registration
and removal operations.

### 10.2 SshConnectionService

Responsibilities:

- Connect a registered connection.
- Disconnect a connection.
- Reconnect a connection.
- Schedule connection attempts.
- Prevent duplicate connection attempts.
- Handle transport disconnection.
- Coordinate automatic recovery.
- Apply connection concurrency limits.
- Perform connection reconciliation.

Network operations must not execute while holding registry locks.

### 10.3 SshCommandService

Responsibilities:

- Validate command requests.
- Resolve the registered connection.
- Verify connection availability.
- Select the execution mode.
- Apply command concurrency limits.
- Execute commands.
- Execute commands across multiple connections.
- Translate command failures into appropriate results.

### 10.4 SshShellService

Responsibilities:

- Retrieve persistent shell status.
- Create persistent shells when required.
- Restart persistent shells.
- Close persistent shells.
- Coordinate shell lifecycle with command execution.

Closing a persistent shell must not automatically disconnect
the underlying SSH transport.

### 10.5 SshStatusService

Responsibilities:

- Retrieve connection status.
- Retrieve connection details.
- Retrieve connection event history.
- Retrieve all registered connection statuses.
- Filter connections by status.
- Generate connection summaries.

Status queries must not initiate remote SSH operations.

Use locally maintained state snapshots.

---

## 11. Generic Connection Configuration

### 11.1 Public Configuration DTO

The existing SshConnectionDto must remain compatible with
existing API consumers.

Existing fields related to the following must be retained:

- VM identifier
- VM display name
- Host
- Port
- Username
- Authentication type
- Password authentication
- Private key authentication
- Private key passphrase
- Host-key verification
- Connection timeout
- Socket timeout
- Keep-alive interval
- Retry configuration
- Persistent shell configuration
- Terminal configuration

The public DTO is an API boundary object.

It must not be stored directly as mutable connection state.

### 11.2 Internal Configuration Model

Location:

```text
ssh/model/SshConnectionConfig.java
```

Use an immutable internal configuration model.

Example:

```java
public record SshConnectionConfig(

        String connectionId,

        String displayName,

        String host,

        int port,

        String username,

        SshAuthType authType,

        String credentialReference,

        HostKeyVerificationType hostKeyVerification,

        Duration connectTimeout,

        Duration socketTimeout,

        Duration keepAliveInterval,

        boolean autoReconnect

) {

    @Override
    public String toString() {

        return "SshConnectionConfig[" +
                "connectionId=" + connectionId +
                ", displayName=" + displayName +
                ", host=" + host +
                ", port=" + port +
                ", authType=" + authType +
                "]";
    }
}
```

The example is intentionally abbreviated.

The complete model must retain existing authentication, retry,
shell and terminal configuration options.

Credential references require an appropriate credential resolver.

If credential references are not yet implemented, use protected
internal credential handling without exposing secret values.

### 11.3 Configuration Mapping

```text
SshConnectionDto
        │
        ▼
SshConfigurationValidator
        │
        ▼
SshConfigurationMapper
        │
        ▼
Immutable SshConnectionConfig
```

Validate and normalize configuration before registration.

Configuration updates must not mutate active connection settings
without lifecycle coordination.

If connection-critical configuration changes, replace or reconnect
the affected transport safely.

### 11.4 Validation Rules

Validate:

- Non-empty connection identifier.
- Non-empty hostname.
- Valid port between 1 and 65535.
- Non-empty username.
- Supported authentication method.
- Required authentication credentials.
- Positive timeout values.
- Valid retry configuration.
- Maximum retry delay greater than or equal to initial delay.
- Valid terminal dimensions.
- Valid host-key verification configuration.

Reject invalid configuration before initiating network operations.

---

## 12. Provider-Independent Connection Identifiers

Connection identifiers must be globally unique within the SSH
connection registry.

The SSH module must treat identifiers as opaque strings.

Suggested provider namespacing:

```text
instabox:m_example123

aws:account-region-instance-id

azure:subscription-resource-group-vm

oracle:tenancy-instance-id

standalone:local-server-01
```

The identifier format is defined by the consuming provider.

The SSH module must not parse provider prefixes to determine
connection behavior.

For backward compatibility, existing Instabox machine identifiers
must continue to work during migration.

Do not silently replace existing identifiers with namespaced
identifiers.

Introduce explicit migration or compatibility mapping when required.

The internal numeric database ID and external provider machine ID
must not be confused.

---

## 13. Provider Integration Architecture

### 13.1 Generic Configuration Source

Location:

```text
ssh/source/VmSource.java
```

```java
public interface VmSource {

    List<SshConnectionDto> load();
}
```

The interface provides SSH connection configurations.

It must not expose provider entities or repositories.

### 13.2 Configuration Sources

```text
VmSource
│
├── ConfiguredVmSource
├── InstaboxVmSource
├── AwsVmSource
├── AzureVmSource
└── OracleVmSource
```

ConfiguredVmSource belongs inside the SSH module.

Provider-specific implementations belong inside their respective
provider modules.

### 13.3 Instabox Integration

```text
instabox/
│
├── controller/
│   └── ssh/
│       └── InstaboxSshConfigController.java
│
├── service/
│   └── ssh/
│       └── InstaboxSshConfigService.java
│
├── entity/
│   └── ssh/
│       └── InstaBoxSshConfig.java
│
├── repository/
│   └── ssh/
│       └── InstaBoxSshConfigRepository.java
│
├── dto/
│   └── ssh/
│
├── mapper/
│   └── ssh/
│       └── InstaboxSshConfigMapper.java
│
└── source/
    └── ssh/
        └── InstaboxVmSource.java
```

### 13.4 Provider Responsibility

Instabox owns:

- Machine discovery.
- Machine database records.
- Provider-specific SSH configuration persistence.
- Provider-specific credentials.
- Provider-specific defaults.
- Machine lifecycle integration.
- Mapping machine configuration to generic SSH configuration.

SSH owns:

- SSH connection creation.
- SSH authentication.
- Host-key verification.
- Connection registration.
- Connection recovery.
- Command execution.
- Shell lifecycle.
- Connection status.
- Resource cleanup.

### 13.5 InstaboxVmSource

The existing database-backed StaticVmSource should be migrated
into the Instabox provider and renamed appropriately.

Conceptual implementation:

```java
@Component
@RequiredArgsConstructor
public class InstaboxVmSource implements VmSource {

    private final InstaboxSshConfigService configService;

    private final InstaboxSshConfigMapper configMapper;

    @Override
    public List<SshConnectionDto> load() {

        return configService.findAllEnabledConfigurations()
                .stream()
                .map(configMapper::toSshConnectionDto)
                .toList();
    }
}
```

This example assumes the corresponding provider service and
mapper methods are implemented.

The provider must read the actual stored host, port, username
and authentication configuration.

Provider defaults may be applied only when required.

Do not hardcode Instabox hostnames or ports inside the generic
SSH module.

### 13.6 Multiple Source Initialization

The startup lifecycle may inject:

```java
private final List<VmSource> vmSources;
```

Initialization must:

1. Discover enabled configuration sources.
2. Load configurations from each source.
3. Isolate source-specific failures.
4. Validate loaded configurations.
5. Detect duplicate connection identifiers.
6. Register valid configurations.
7. Connect enabled connections using bounded concurrency.
8. Record initialization results.

One unavailable provider must not prevent unrelated providers
from initializing.

Preserve existing configuration source selection behavior
during migration.

---

## 14. SSH Authentication Architecture

### 14.1 Authentication Types

The SSH module should support standard authentication methods
already required by the application.

| Authentication Type | Purpose |
|---|---|
| NONE | Servers that explicitly accept SSH none authentication |
| PASSWORD | Username and password |
| PUBLIC_KEY | Private key authentication |
| KEYBOARD_INTERACTIVE | Interactive authentication when supported |

Preserve existing enum names and serialized values.

Do not introduce new authentication types unless implemented
and tested.

### 14.2 SshAuthenticator

Location:

```text
ssh/connection/SshAuthenticator.java
```

Responsibilities:

- Select the configured authentication method.
- Validate required credentials.
- Load private keys securely.
- Apply private key passphrases.
- Authenticate the SSH client.
- Translate authentication failures.
- Avoid exposing credentials in logs.

Authentication behavior must be determined by the configuration,
not the infrastructure provider.

### 14.3 Host-Key Verification

Location:

```text
ssh/connection/SshHostKeyVerifier.java
```

Supported verification strategies may include:

- Known hosts verification.
- Explicit trusted host-key fingerprint.
- Explicitly configured insecure verification for development.

Secure host-key verification must be the default.

Do not use PromiscuousVerifier as a production default.

If an existing environment requires insecure verification,
it must be explicitly configured and documented.

Host-key verification failures must not automatically fall back
to insecure verification.

---

## 15. SSH Client Factory

Location:

```text
ssh/connection/SshClientFactory.java
```

Responsibilities:

- Create SSHJ SSHClient instances.
- Apply connection timeout.
- Apply socket timeout.
- Configure host-key verification.
- Establish the SSH transport.
- Authenticate the configured user.
- Configure keep-alive behavior.
- Close partially initialized clients on failure.

The factory must not own:

- Registered connection maps.
- Retry scheduling.
- Command execution.
- Persistent shell state.
- Application-wide connection status.

Conceptual flow:

```text
SshConnectionConfig
        │
        ▼
Create SSHClient
        │
        ▼
Configure Host-Key Verification
        │
        ▼
Configure Timeouts
        │
        ▼
Connect
        │
        ▼
Authenticate
        │
        ▼
Configure Keep-Alive
        │
        ▼
Return Authenticated SSHClient
```

If any initialization step fails, close the partially created
SSH client before propagating the failure.

---

## 16. Connection Registry

Location:

```text
ssh/connection/SshConnectionRegistry.java
```

The registry owns all registered managed SSH connections.

Conceptual storage:

```java
private final Map<String, ManagedSshConnection> connections =
        new ConcurrentHashMap<>();
```

Responsibilities:

- Register connections.
- Register batches of connections.
- Retrieve registered connections.
- Remove connections.
- Return connection snapshots.
- Detect duplicate identifiers.
- Coordinate registration during shutdown.

### 16.1 Registry Rules

- Use atomic registration operations.
- Do not use check-then-put registration without coordination.
- Do not expose the mutable internal map.
- Return immutable snapshots of registry membership.
- Do not perform network operations inside map computation.
- Do not hold registry locks during SSH connection creation.
- Coordinate batch registration with single registration.
- Reject new registrations after shutdown begins.

ConcurrentHashMap alone does not make multi-step lifecycle
operations atomic.

Explicit coordination is required for compound operations.

### 16.2 Managed Connection Ownership

Each registered identifier must own exactly one managed
connection state object.

```text
SshConnectionRegistry
│
├── connection-1 -> ManagedSshConnection
├── connection-2 -> ManagedSshConnection
├── connection-3 -> ManagedSshConnection
└── connection-N -> ManagedSshConnection
```

A managed connection may temporarily have no authenticated
SSH transport.

Registration and connection establishment are separate operations.

---

## 17. Managed Connection State

Location:

```text
ssh/connection/ManagedSshConnection.java
```

Responsibilities:

- Own immutable connection configuration.
- Own the current authenticated SSH session.
- Track connection lifecycle state.
- Track active connection attempt identifiers.
- Track enabled and removed states.
- Track retry attempts.
- Track connection timestamps.
- Track connection failures.
- Coordinate atomic state transitions.

Do not include:

- HTTP request handling.
- DTO serialization logic.
- SSH authentication implementation.
- Retry delay calculations.
- Command output parsing.
- Scheduler implementation.

### 17.1 State Model

The internal state should track:

```text
ManagedSshConnection
│
├── Configuration
├── Current Session
├── Enabled State
├── Removed State
├── Connecting State
├── Connection Status
├── Attempt Identifier
├── Retry Attempts
├── Next Retry Time
├── Last Connected Time
├── Last Disconnected Time
├── Last Error
└── Event History
```

Preserve existing externally visible status values.

Internal lifecycle states may be improved without changing
the existing frontend response contract.

### 17.2 Connection State Transitions

```text
REGISTERED
    │
    ▼
DISCONNECTED
    │
    ▼
CONNECTING
    │
    ├───────────────┐
    │               │
    ▼               ▼
CONNECTED         FAILED
    │               │
    │               ▼
    │           RETRY WAIT
    │               │
    │               ▼
    │           CONNECTING
    │
    ▼
TRANSPORT LOST
    │
    ▼
DISCONNECTED
```

Manual disconnect:

```text
CONNECTED
    │
    ▼
DISABLED
    │
    │ Explicit Connect
    ▼
CONNECTING
```

Removal:

```text
ANY STATE
    │
    ▼
REMOVED
    │
    ▼
RESOURCE CLEANUP
```

Removed connections must never reconnect automatically.

### 17.3 State Safety Rules

- State transitions must be atomic.
- Only one active connection attempt per registered connection.
- Manual disconnect must invalidate pending connection attempts.
- Removal must invalidate pending connection attempts.
- Outdated connection attempts must not publish sessions.
- Old disconnect callbacks must not affect newer sessions.
- Connection readiness must be verified before publishing CONNECTED.
- Do not hold state locks during network operations.
- Resource cleanup must be idempotent.

### 17.4 Attempt Identifier

Retain the existing attempt-sequence mechanism.

Example lifecycle:

```text
Attempt 1 starts
        │
        ▼
Connection removed
        │
        ▼
Attempt 1 completes
        │
        ▼
Attempt identifier no longer valid
        │
        ▼
Close newly created transport
```

Every connection attempt must validate that it is still current
before publishing a successful connection.

---

## 18. SSH Session Architecture

Location:

```text
ssh/session/SshSession.java
```

An SSH session wrapper owns an authenticated SSH transport.

The wrapper must distinguish between:

- SSH transport connection.
- SSHJ session/channel.
- Persistent interactive shell.
- Independent command channel.

One authenticated SSH transport may support multiple channels.

### 18.1 Session Ownership

```text
ManagedSshConnection
        │
        ▼
SshSession
        │
        ├── SSHClient
        │
        ├── PersistentShell
        │
        ├── Independent Command Channel
        │
        └── Independent Command Channel
```

### 18.2 Session Responsibilities

- Own the authenticated SSHClient.
- Expose controlled channel creation.
- Verify transport availability.
- Coordinate persistent shell ownership.
- Track active channels where required.
- Close all owned resources.
- Prevent channel creation after closing begins.

Do not expose unrestricted SSHClient ownership to unrelated
provider modules.

Future SFTP and terminal modules should use controlled channel
access with explicit ownership and cleanup contracts.

### 18.3 Session Lifecycle

```text
CREATED
    │
    ▼
AUTHENTICATED
    │
    ▼
ACTIVE
    │
    ▼
CLOSING
    │
    ▼
CLOSED
```

Closing must be safe when called multiple times.

Closing an old session must not close a newly connected session.

---

## 19. Command Execution Architecture

The SSH module must support two execution modes.

### 19.1 Execution Modes

| Mode | Description |
|---|---|
| Persistent | Reuses a long-lived shell |
| Independent | Opens a new command channel |

Preserve the existing command request contract and default
execution behavior.

### 19.2 Command Execution Flow

```text
SshCommandRequest
        │
        ▼
SshCommandService
        │
        ▼
Validate Request
        │
        ▼
Resolve Managed Connection
        │
        ▼
Acquire Concurrency Permit
        │
        ▼
Select Execution Mode
        │
        ├────────────────────────┐
        │                        │
        ▼                        ▼
PersistentCommandExecutor   IndependentCommandExecutor
        │                        │
        └────────────┬───────────┘
                     │
                     ▼
              SshCommandResult
```

### 19.3 Command Executor Interface

Location:

```text
ssh/executor/SshCommandExecutor.java
```

Conceptual contract:

```java
public interface SshCommandExecutor {

    SshCommandResult execute(
            SshSession session,
            SshCommandRequest request
    ) throws IOException;
}
```

Implementations:

```text
SshCommandExecutor
│
├── PersistentCommandExecutor
└── IndependentCommandExecutor
```

The exact internal signature may be adjusted to preserve the
existing public API.

### 19.4 Command Request Responsibilities

Retain existing command options such as:

- Command text.
- Command timeout.
- Working directory.
- Persistent or independent execution.
- Maximum output size.
- Other existing execution options.

Reject blank commands.

Apply configured maximum timeout and output limits.

Do not allow clients to request unlimited execution time or
unlimited output buffering.

### 19.5 Command Result Responsibilities

Preserve existing result fields and semantics, including
supported information such as:

- Connection identifier.
- Standard output.
- Standard error.
- Exit code.
- Execution duration.
- Timeout status.
- Truncation status.
- Failure information.

A non-zero remote exit code is a command result, not necessarily
an SSH transport failure.

---

## 20. Persistent Shell Architecture

### 20.1 PersistentShell

Location:

```text
ssh/session/PersistentShell.java
```

Responsibilities:

- Lazily create a persistent shell.
- Maintain shell channel ownership.
- Restart the shell.
- Close the shell.
- Track shell availability.
- Coordinate shell replacement.
- Prevent concurrent shell initialization.

Persistent shells preserve shell state between commands.

Examples:

```bash
cd /data
```

A later command:

```bash
pwd
```

May return:

```text
/data
```

This behavior must be preserved where supported by the
existing implementation.

### 20.2 ShellChannel

Location:

```text
ssh/session/ShellChannel.java
```

Responsibilities:

- Own the SSHJ shell channel.
- Own input and output streams.
- Track channel identity.
- Close channel resources.
- Provide controlled stream access.

The shell channel must not own retry logic or application-wide
connection state.

### 20.3 PersistentCommandExecutor

Location:

```text
ssh/executor/PersistentCommandExecutor.java
```

Responsibilities:

- Acquire exclusive shell execution ownership.
- Obtain or initialize the persistent shell.
- Construct the command protocol.
- Write the command.
- Read command output.
- Detect the completion marker.
- Parse the exit code.
- Apply command timeout.
- Apply output limits.
- Reset the affected shell when required.

Only one command may execute on a persistent shell at a time.

Concurrent persistent commands must be serialized or rejected
according to the existing API behavior.

### 20.4 Shell Command Protocol

Location:

```text
ssh/util/ShellCommandProtocol.java
```

Responsibilities:

- Generate unique command completion markers.
- Construct command wrappers.
- Capture remote exit codes.
- Detect command completion.
- Parse protocol markers.
- Remove protocol data from returned command output.

Use unique, unpredictable completion markers.

Marker detection must work across output buffer boundaries.

Do not assume all output is line-oriented.

Persistent shell execution must document limitations for
commands that:

- Exit the shell.
- Replace the shell process.
- Change shell output behavior.
- Redirect the shell's own output.
- Start interactive applications.
- Produce binary output.

Interactive applications should use a dedicated terminal channel
rather than the persistent command execution protocol.

### 20.5 PTY Configuration

PTY allocation must be intentional.

If persistent execution requires a PTY, apply configured:

- Terminal type.
- Terminal columns.
- Terminal rows.
- Terminal modes.

Do not expose terminal configuration that has no effect.

PTY mode may merge stdout and stderr and modify output behavior.

Independent command channels should be used when separate
stdout and stderr are required.

---

## 21. Independent Command Execution

Location:

```text
ssh/executor/IndependentCommandExecutor.java
```

Independent execution creates a separate SSH command channel
for each command.

Responsibilities:

- Open a command channel.
- Apply working directory when requested.
- Execute the command.
- Read stdout and stderr concurrently.
- Capture remote exit status.
- Enforce command timeout.
- Enforce output limits.
- Close the command channel.

Independent commands do not preserve shell state between
executions.

Recommended use cases:

- Docker API operations.
- Docker synchronization.
- Machine monitoring.
- CPU and memory collection.
- Disk usage collection.
- System health checks.
- Automated infrastructure operations.

Independent execution must not close the shared SSH transport
when only the affected command channel fails.

### 21.1 Execution Mode Comparison

| Capability | Persistent | Independent |
|---|---|---|
| Reuses shell state | Yes | No |
| Preserves working directory | Yes | No |
| Parallel execution | No, per shell | Yes, within limits |
| Completion detection | Protocol marker | SSH command completion |
| Exit code | Protocol parsing | SSH exit status |
| Timeout recovery | Reset affected shell | Close affected channel |
| Separate stdout/stderr | Depends on shell mode | Supported |
| Infrastructure automation | Supported | Preferred |

---

## 22. Command Output Management

Location:

```text
ssh/executor/CommandOutputReader.java
```

Responsibilities:

- Read output using bounded buffers.
- Enforce byte-based output limits.
- Detect output truncation.
- Continue draining output when required.
- Prevent excessive memory allocation.
- Support completion detection.
- Handle character decoding safely.

### 22.1 Output Safety

Do not use unbounded StringBuilder accumulation.

Do not rely on readLine() for arbitrary remote command output.

A remote command may produce a very large single-line response.

Use fixed-size byte buffers.

Apply output limits in bytes, not Java character count.

Use a defined character encoding, preferably UTF-8 where
appropriate.

Handle incomplete multibyte characters correctly.

### 22.2 Output Truncation

When the configured output limit is reached:

1. Stop retaining additional output.
2. Mark the result as truncated.
3. Continue draining the channel when safe and necessary.
4. Continue detecting command completion.
5. Return the retained output and result metadata.

Do not stop reading stdout while the remote process is blocked
writing additional output.

The same rule applies to stderr.

### 22.3 Output Limits

Suggested starting limit:

```text
Maximum stdout retained: 5 MiB
Maximum stderr retained: 5 MiB
```

The total memory budget must account for concurrent commands.

Output limits must be configurable.

For large file transfers, use SFTP or streaming APIs instead
of command result buffering.

---

## 23. Timeout Management

Timeouts must be applied independently.

| Timeout | Purpose |
|---|---|
| Connect Timeout | Establish network connection |
| Socket Timeout | Bound blocking transport reads |
| Command Timeout | Bound complete command execution |
| Shell Initialization Timeout | Bound persistent shell creation |
| Queue Timeout | Bound waiting for concurrency admission |
| Shutdown Timeout | Bound application cleanup |

### 23.1 Persistent Timeout Recovery

The existing persistent shell timeout race must be eliminated.

A command may time out while its shell is still being created.

The implementation must:

- Track command execution ownership before shell creation.
- Track the exact shell generation used by the command.
- Mark timed-out operations as cancelled.
- Close shells created by outdated or cancelled operations.
- Prevent late shell publication after timeout.
- Reset only the affected shell generation.
- Avoid closing a newer replacement shell.

Conceptual flow:

```text
Command Starts
      │
      ▼
Shell Initialization
      │
      ├── Timeout Occurs
      │         │
      │         ▼
      │    Mark Cancelled
      │
      ▼
Shell Initialization Completes
      │
      ▼
Validate Execution Ownership
      │
      ├── Valid -> Continue
      │
      └── Cancelled -> Close Created Shell
```

### 23.2 Independent Timeout Recovery

When an independent command times out:

- Cancel the local execution task.
- Close the affected command channel.
- Release concurrency permits after cleanup.
- Preserve the underlying SSH transport when healthy.
- Return or propagate the appropriate timeout result.

Closing an SSH channel does not guarantee that the remote
process has terminated.

Do not claim remote process termination unless explicitly
implemented and verified.

### 23.3 Cancellation

Java Future cancellation alone may not interrupt blocking
network operations.

Use explicit channel and transport cleanup where necessary.

---

## 24. Concurrency Architecture

### 24.1 Virtual Threads

Use Java virtual threads for blocking SSH operations.

Suitable operations include:

- Connection establishment.
- Authentication.
- Independent command execution.
- Persistent command execution.
- Output reading.
- Connection cleanup.
- Bulk command execution.

Use a managed executor.

Conceptual configuration:

```java
Executors.newVirtualThreadPerTaskExecutor();
```

The executor must have explicit application lifecycle ownership.

Virtual threads do not provide concurrency limits automatically.

### 24.2 SshTaskExecutor

Location:

```text
ssh/executor/SshTaskExecutor.java
```

Responsibilities:

- Own or use the managed task executor.
- Apply connection concurrency limits.
- Apply command concurrency limits.
- Track submitted operations.
- Support cancellation.
- Reject operations during shutdown.
- Coordinate executor shutdown.

Do not create unrelated unmanaged executors throughout
the SSH module.

### 24.3 Concurrency Limits

Recommended starting values:

| Operation | Suggested Limit |
|---|---|
| Concurrent connection attempts | 10 |
| Concurrent commands globally | 30 |
| Independent commands per connection | 3 |
| Persistent commands per shell | 1 |
| Event history per connection | 50 |
| Maximum retained output per stream | 5 MiB |

These are initial tuning recommendations.

Preserve existing configuration property compatibility.

Adjust limits based on:

- Number of registered machines.
- Available CPU.
- Available memory.
- SSH server channel limits.
- Provider rate limits.
- Command execution duration.
- Actual production workload.

### 24.4 Semaphore Rules

Use separate concurrency controls for:

- Connection establishment.
- Global command execution.
- Per-connection independent commands.
- Persistent shell execution.

Acquire permits in a consistent order.

Release permits in finally blocks after successful acquisition.

Do not release a permit that was never acquired.

Avoid nested task submission patterns that can deadlock when
parent tasks hold all available permits.

Output reader tasks must not compete for command permits held
by their parent command.

### 24.5 Locking Rules

- Use per-connection state coordination.
- Use separate persistent shell execution coordination.
- Do not use String.intern() as a locking mechanism.
- Do not hold global registry locks during network operations.
- Do not hold state locks while waiting for remote commands.
- Avoid inconsistent lock acquisition order.
- Do not expose internal lock objects.

---

## 25. Bulk Command Execution

The SSH module must support executing a command across multiple
registered connections.

Example:

```text
executeOnAll(request, connectionIds)
```

### 25.1 Execution Flow

```text
Bulk Command Request
        │
        ▼
Resolve Requested Connections
        │
        ▼
Validate and Deduplicate
        │
        ▼
Bounded Concurrent Execution
        │
        ├── VM-1 -> Success
        ├── VM-2 -> Failure
        ├── VM-3 -> Timeout
        └── VM-4 -> Success
        │
        ▼
Aggregate Individual Results
```

### 25.2 Bulk Execution Rules

- Validate authorization for every target connection.
- Do not create unbounded parallel remote operations.
- Preserve individual connection results.
- One failed connection must not discard successful results.
- Apply command timeout to every connection.
- Apply an overall bulk deadline when configured.
- Preserve the existing response structure.
- Return deterministic connection identifiers.
- Deduplicate repeated identifiers.

Bulk execution must not hold a global command permit while
waiting for child operations that require the same permit.

---

## 26. Automatic Reconnection

### 26.1 Reconnection Scheduler

Location:

```text
ssh/scheduler/SshReconnectScheduler.java
```

The scheduler must only trigger connection reconciliation.

Example:

```java
@Component
@RequiredArgsConstructor
public class SshReconnectScheduler {

    private final SshConnectionService connectionService;

    @Scheduled(
        fixedDelayString =
            "${ssh.retry.scan-interval-ms:5000}",
        initialDelayString =
            "${ssh.retry.scan-interval-ms:5000}"
    )
    public void reconcile() {

        connectionService.reconcile();
    }
}
```

The existing disabled scheduler must be reviewed and enabled
after lifecycle and concurrency safeguards are implemented.

Spring scheduling must be enabled.

### 26.2 Reconnection Eligibility

A connection is eligible for automatic reconnection when:

- It remains registered.
- It is enabled.
- It has not been removed.
- Automatic reconnection is enabled.
- It does not have a healthy active transport.
- It is not already connecting.
- Its retry delay has elapsed.
- The application is not shutting down.

### 26.3 Retry Policy

Location:

```text
ssh/retry/SshRetryPolicy.java
```

Use exponential backoff with bounded jitter.

Example:

```text
Attempt 1 -> 1 second
Attempt 2 -> 2 seconds
Attempt 3 -> 4 seconds
Attempt 4 -> 8 seconds
Attempt 5 -> 16 seconds
Attempt 6 -> 30 seconds
Attempt 7 -> 30 seconds
```

Actual delays depend on configured values and jitter.

The retry policy must:

- Respect initial retry delay.
- Respect maximum retry delay.
- Prevent arithmetic overflow.
- Add bounded jitter.
- Reset retry attempts after successful connection.
- Avoid retry storms.

### 26.4 Retry Classification

Transient failures may be retried automatically.

Examples:

- Temporary network failure.
- Connection timeout.
- Remote server temporarily unavailable.
- Unexpected transport disconnection.

Permanent or configuration-related failures require a
different recovery policy.

Examples:

- Invalid authentication credentials.
- Invalid hostname configuration.
- Unsupported authentication method.
- Host-key verification failure.

Do not continuously retry invalid credentials at high frequency.

Do not bypass host-key verification to recover a connection.

### 26.5 Manual Reconnection

Manual reconnection must:

1. Validate the registered connection.
2. Coordinate with any active connection attempt.
3. Invalidate outdated attempts when necessary.
4. Close the previous transport safely.
5. Enable the connection when appropriate.
6. Initiate a new connection attempt.
7. Publish the result only if the attempt remains current.

Concurrent manual reconnection requests must not create
unnecessary overlapping SSH transports.

---

## 27. Connection Status and Event History

### 27.1 Connection Snapshot

Location:

```text
ssh/model/SshConnectionSnapshot.java
```

Use immutable snapshots for status responses.

The snapshot should contain relevant state such as:

- Connection identifier.
- Display name.
- Host.
- Port.
- Connection status.
- Enabled state.
- Connecting state.
- Retry attempt count.
- Last connection timestamp.
- Last disconnection timestamp.
- Next retry timestamp.
- Last sanitized error.
- Persistent shell status.

Do not include credentials.

Status snapshots must be internally consistent.

### 27.2 Event History

Location:

```text
ssh/model/SshEventHistory.java
```

Responsibilities:

- Record connection lifecycle events.
- Record retry events.
- Record connection failures.
- Record manual connection operations.
- Maintain bounded event history.
- Return immutable event snapshots.

Suggested event categories:

```text
REGISTERED
CONNECTING
CONNECTED
CONNECTION_FAILED
DISCONNECTED
RETRY_SCHEDULED
RECONNECTING
SHELL_CREATED
SHELL_CLOSED
SHELL_RESTARTED
REMOVED
```

Preserve existing event contracts where applicable.

Event history must not grow indefinitely.

Suggested default:

```text
50 events per connection
```

### 27.3 Status Mapper

Location:

```text
ssh/mapper/SshStatusMapper.java
```

Responsibilities:

- Convert internal snapshots into public status DTOs.
- Convert internal snapshots into detail DTOs.
- Convert event history into public event DTOs.
- Preserve existing JSON field names.
- Exclude sensitive information.

---

## 28. Application Lifecycle

Location:

```text
ssh/lifecycle/SshApplicationLifecycle.java
```

### 28.1 Startup

```text
Spring Boot Startup
        │
        ▼
Initialize SSH Configuration
        │
        ▼
Discover Configuration Sources
        │
        ▼
Load Provider Configurations
        │
        ▼
Validate and Register
        │
        ▼
Submit Initial Connection Attempts
        │
        ▼
Start Connection Reconciliation
```

Startup must not fail solely because one remote machine
is unavailable.

Do not block the application indefinitely while connecting
to all remote machines.

Initialization must respect configured connection limits.

Prevent the scheduler from racing with incomplete initial
registration.

### 28.2 Graceful Shutdown

```text
Application Shutdown
        │
        ▼
Reject New Operations
        │
        ▼
Stop Reconnection Scheduling
        │
        ▼
Invalidate Pending Connection Attempts
        │
        ▼
Cancel or Drain Active Operations
        │
        ▼
Close Persistent Shells
        │
        ▼
Close Independent Channels
        │
        ▼
Close SSH Transports
        │
        ▼
Shutdown Managed Executor
        │
        ▼
Clear Registry
```

Shutdown must:

- Be idempotent.
- Respect a bounded shutdown timeout.
- Prevent new connection attempts.
- Prevent late session publication.
- Close partially initialized clients.
- Track cleanup operations.
- Release concurrency permits.
- Avoid unmanaged background cleanup tasks.

---

## 29. REST API Architecture

### 29.1 API Prefix

```text
/api/v1/ssh
```

The SSH API is independent of provider APIs.

Do not place generic SSH endpoints under:

```text
/api/v1/instabox/ssh
```

Provider-specific SSH configuration endpoints may remain
inside their respective provider APIs.

### 29.2 Existing Endpoint Compatibility

Preserve the existing endpoint mappings.

| Method | Endpoint |
|---|---|
| POST | /api/v1/ssh/vms |
| POST | /api/v1/ssh/vms/bulk |
| GET | /api/v1/ssh/vms |
| GET | /api/v1/ssh/vms/summary |
| GET | /api/v1/ssh/vms/{vmId} |
| GET | /api/v1/ssh/vms/{vmId}/status |
| GET | /api/v1/ssh/vms/{vmId}/events |
| DELETE | /api/v1/ssh/vms/{vmId} |
| POST | /api/v1/ssh/vms/{vmId}/connect |
| POST | /api/v1/ssh/vms/{vmId}/reconnect |
| POST | /api/v1/ssh/vms/{vmId}/disconnect |
| POST | /api/v1/ssh/vms/{vmId}/commands |
| POST | /api/v1/ssh/vms/commands |
| POST | /api/v1/ssh/vms/{vmId}/commands/text |
| GET | /api/v1/ssh/vms/{vmId}/shell |
| POST | /api/v1/ssh/vms/{vmId}/shell/restart |
| DELETE | /api/v1/ssh/vms/{vmId}/shell |

Verify exact request parameters, HTTP status codes and response
contracts against the existing implementation before migration.

### 29.3 Controller Separation

```text
controller/
│
├── SshConnectionController.java
├── SshCommandController.java
└── SshShellController.java
```

SshConnectionController owns:

- Registration.
- Bulk registration.
- Connection listing.
- Connection summary.
- Connection details.
- Connection status.
- Event history.
- Connect.
- Reconnect.
- Disconnect.
- Remove.

SshCommandController owns:

- Single command execution.
- Bulk command execution.
- Text command execution.

SshShellController owns:

- Shell status.
- Shell restart.
- Shell close.

All controllers must delegate to services.

Splitting controllers must not introduce duplicate Spring
request mappings.

---

## 30. Configuration Properties

Location:

```text
ssh/properties/SshManagerProperties.java
```

Use:

```java
@ConfigurationProperties(prefix = "ssh")
@Validated
```

Prefer typed configuration properties.

Validate configuration at application startup.

### 30.1 Recommended Configuration

```yaml
ssh:

  enabled: true

  vm-source: static

  max-concurrent-connects: 10

  max-concurrent-commands: 30

  max-concurrent-commands-per-vm: 3

  event-history-limit: 50

  retry:

    enabled: true

    scan-interval-ms: 5000

    initial-delay-ms: 1000

    max-delay-ms: 30000

  connection:

    connect-timeout-ms: 10000

    socket-timeout-ms: 30000

    keep-alive-interval-seconds: 30

  command:

    default-timeout-ms: 60000

    max-timeout-ms: 300000

    max-output-bytes: 5242880

    queue-timeout-ms: 10000

  shell:

    persistent-enabled: true

    initialization-timeout-ms: 10000

    terminal-type: xterm

    terminal-columns: 120

    terminal-rows: 40

  shutdown:

    timeout-ms: 10000
```

These are proposed target properties.

Do not assume every property is already supported.

Existing configuration property names and per-machine
overrides must be preserved or migrated explicitly.

### 30.2 Configuration Rules

- Global defaults must be configurable.
- Per-connection overrides must be supported where applicable.
- Do not hardcode provider hostnames.
- Do not hardcode provider ports.
- Do not hardcode credentials.
- Validate positive timeout values.
- Validate concurrency limits.
- Validate retry delay ranges.
- Document newly introduced properties.
- Ensure enabled flags actually control module behavior.

---

## 31. Security Architecture

The SSH module provides privileged remote command execution.

It must be treated as a sensitive administrative component.

### 31.1 Authentication and Authorization

All SSH management APIs must require appropriate authentication.

Authorization must be checked for:

- Connection registration.
- Connection listing.
- Connection details.
- Connection lifecycle operations.
- Command execution.
- Bulk command execution.
- Persistent shell management.

A registered connection identifier must not automatically
grant access to that connection.

Provider-level resource authorization must be enforced.

Bulk operations must authorize every requested connection.

### 31.2 Network Access

Generic SSH registration can initiate outbound connections.

Restrict connection targets according to application security
requirements.

Prevent unauthorized access to internal infrastructure.

Apply hostname, address and port policies where required.

Do not allow arbitrary users to register connections to
unrestricted network destinations.

### 31.3 Credential Protection

Never expose:

- SSH passwords.
- Private keys.
- Private key passphrases.
- Provider API tokens.
- Credential resolver secrets.

Do not include credentials in:

- DTO responses.
- Application logs.
- Exception messages.
- Event history.
- Metrics labels.
- toString() output.

Provider-specific credentials should be stored securely by
their owning provider.

Use encryption at rest when storing credentials.

### 31.4 Command Security

The generic SSH command API intentionally supports remote
command execution for authorized administrators.

Other application services must not construct shell commands
using untrusted string concatenation.

Use safe argument quoting for:

- File paths.
- Working directories.
- Docker API arguments.
- User-provided resource names.

Avoid command injection in infrastructure automation.

Do not automatically retry mutating commands after an
uncertain transport failure.

A remote command may already have executed before the
connection was lost.

### 31.5 Audit Logging

Record sensitive administrative operations with:

- Authenticated user identifier.
- Connection identifier.
- Operation type.
- Request timestamp.
- Result status.
- Correlation identifier.

Avoid logging raw commands or command output when they
may contain sensitive information.

---

## 32. Exception Handling

Location:

```text
ssh/exception/
```

Existing exception types should be preserved where applicable.

Examples:

```text
VmBusyException
VmUnavailableException
```

Use centralized Spring exception handling.

### 32.1 Failure Categories

| Failure | Meaning |
|---|---|
| Invalid Configuration | Configuration validation failed |
| Connection Not Found | Identifier is not registered |
| Connection Conflict | Duplicate registration or conflicting operation |
| Connection Unavailable | No usable SSH transport |
| Connection Busy | Execution admission limit reached |
| Authentication Failure | SSH authentication failed |
| Host Verification Failure | Remote host identity is not trusted |
| Command Timeout | Execution deadline exceeded |
| Transport Failure | SSH transport became unavailable |
| Remote Command Failure | Command completed with a non-zero exit code |

### 32.2 Error Response Rules

- Preserve existing API error contracts.
- Return meaningful sanitized error messages.
- Do not expose stack traces to frontend consumers.
- Do not expose credentials.
- Distinguish transport failures from command failures.
- Preserve interruption status when handling interrupted operations.

Spring ProblemDetail may be introduced when compatible
with existing frontend consumers.

---

## 33. Logging and Observability

### 33.1 Logging Standards

Use SLF4J.

Recommended logging levels:

| Level | Usage |
|---|---|
| DEBUG | Internal lifecycle and execution diagnostics |
| INFO | Important connection lifecycle changes |
| WARN | Recoverable failures and retry conditions |
| ERROR | Unexpected internal failures |

Avoid repeated error logging during normal retry cycles.

Include relevant correlation information.

Do not log sensitive credentials or unrestricted command output.

### 33.2 Metrics

Recommended metrics:

```text
ssh.connections.registered

ssh.connections.connected

ssh.connections.disconnected

ssh.connections.connecting

ssh.connections.retrying

ssh.connection.attempts

ssh.connection.failures

ssh.connection.duration

ssh.commands.active

ssh.commands.completed

ssh.commands.failed

ssh.commands.timeout

ssh.commands.duration

ssh.commands.rejected

ssh.commands.output.truncated

ssh.shells.active

ssh.retry.attempts

ssh.executor.active
```

Use appropriate Micrometer metric types.

Counters:

- Connection attempts.
- Connection failures.
- Command completions.
- Command failures.
- Timeouts.

Gauges:

- Registered connections.
- Active connections.
- Active commands.
- Active shells.

Timers:

- Connection duration.
- Command duration.
- Queue waiting duration.

Avoid high-cardinality metric labels such as raw machine IDs,
hostnames, usernames and command strings.

### 33.3 Health Monitoring

The SSH module should expose aggregate operational health.

A single unavailable remote machine should not automatically
make the entire Spring Boot application unhealthy.

Separate application readiness from individual remote machine
availability.

---

## 34. Integration with Other Modules

### 34.1 Docker Integration

```text
Instabox Docker Service
          │
          ▼
SshSessionManager
          │
          ▼
Independent Command Execution
          │
          ▼
Remote Docker Engine
```

Docker services must not create their own SSH connection
registry.

Use the shared SSH module.

Prefer independent execution for Docker synchronization.

### 34.2 Monitoring Integration

```text
Monitoring Service
        │
        ▼
SshSessionManager
        │
        ▼
Independent Command Execution
        │
        ▼
Remote System Metrics
```

Monitoring must respect global and per-connection command
limits.

Avoid excessive command execution frequency.

### 34.3 SFTP Integration

A future independent SFTP module may reuse authenticated
SSH transports through a controlled channel-access contract.

SFTP owns:

- File operations.
- Directory operations.
- Uploads.
- Downloads.
- File transfer authorization.
- File transfer lifecycle.

SSH owns:

- Authenticated transport.
- Connection lifecycle.
- Channel admission.
- Transport cleanup.

SFTP must close its own channels without closing unrelated
SSH sessions.

### 34.4 Terminal Integration

A future terminal module may reuse the SSH transport.

```text
React xterm.js
        │
        ▼
Terminal WebSocket
        │
        ▼
Terminal Service
        │
        ▼
SSH Channel Access
        │
        ▼
Remote Interactive Shell
```

Terminal sessions must use dedicated interactive channels.

Do not share the persistent automation shell with browser
terminal sessions.

### 34.5 Provider Lifecycle Integration

When a provider machine becomes unavailable, suspended,
stopped or deleted, the provider may notify the SSH module.

The provider determines the infrastructure lifecycle state.

The SSH module determines the SSH transport state.

Do not implement provider-specific machine lifecycle rules
inside the SSH module.

---

## 35. Testing Architecture

### 35.1 Test Package Structure

```text
src/test/java/com/kamalkavin96/backend/ssh/
│
├── controller/
│   ├── SshConnectionControllerTest.java
│   ├── SshCommandControllerTest.java
│   └── SshShellControllerTest.java
│
├── service/
│   ├── SshRegistrationServiceTest.java
│   ├── SshConnectionServiceTest.java
│   ├── SshCommandServiceTest.java
│   ├── SshShellServiceTest.java
│   └── SshStatusServiceTest.java
│
├── connection/
│   ├── SshConnectionRegistryTest.java
│   ├── ManagedSshConnectionTest.java
│   └── SshClientFactoryTest.java
│
├── session/
│   ├── SshSessionTest.java
│   └── PersistentShellTest.java
│
├── executor/
│   ├── SshTaskExecutorTest.java
│   ├── PersistentCommandExecutorTest.java
│   ├── IndependentCommandExecutorTest.java
│   └── CommandOutputReaderTest.java
│
├── retry/
│   └── SshRetryPolicyTest.java
│
├── util/
│   └── ShellCommandProtocolTest.java
│
├── lifecycle/
│   └── SshApplicationLifecycleTest.java
│
├── architecture/
│   └── SshArchitectureTest.java
│
└── integration/
    ├── SshConnectionIntegrationTest.java
    ├── SshAuthenticationIntegrationTest.java
    ├── SshCommandIntegrationTest.java
    ├── SshReconnectionIntegrationTest.java
    └── SshConcurrencyIntegrationTest.java
```

### 35.2 Required Test Scenarios

| Scenario | Expected Result |
|---|---|
| Duplicate registration | Duplicate rejected |
| Concurrent duplicate registration | Only one registration succeeds |
| Invalid bulk registration | No unintended partial registration |
| Valid connection | Connected status published |
| Invalid credentials | Sanitized authentication failure |
| Invalid host key | Connection rejected |
| Connection timeout | Partial transport closed |
| Unavailable machine during startup | Other machines unaffected |
| Unexpected disconnect | Automatic retry scheduled |
| Manual disconnect | Automatic retry disabled |
| Removed connection | Never automatically reconnects |
| Remove during connection attempt | Late transport closed |
| Concurrent reconnect requests | No overlapping active attempts |
| Old disconnect callback | New session remains unaffected |
| Persistent command execution | Shell state preserved |
| Independent command execution | Separate channel used |
| Persistent command timeout | Affected shell safely reset |
| Timeout during shell creation | Late shell closed |
| Large single-line output | Bounded memory usage |
| Large stdout and stderr | No output deadlock |
| Output limit reached | Truncation reported |
| Non-zero exit code | Correct command result |
| Bulk command partial failure | Successful results retained |
| Concurrency limit reached | Controlled rejection or waiting |
| Shutdown during connection | No late session publication |
| Shutdown during command | Resources cleaned up |
| Provider source failure | Other sources unaffected |

### 35.3 Architecture Tests

Use ArchUnit to enforce:

- SSH must not depend on Instabox.
- SSH must not depend on AWS.
- SSH must not depend on Azure.
- SSH must not depend on Cloudflare.
- SSH must not depend on Hugging Face.
- Controllers must not access SSHJ directly.
- Controllers must not access the connection registry directly.
- Provider modules must not access internal SSH state.
- No circular package dependencies.

Conceptual ArchUnit rule:

```java
noClasses()
    .that()
    .resideInAPackage("..ssh..")
    .and()
    .resideOutsideOfPackage("..instabox..")
    .should()
    .dependOnClassesThat()
    .resideInAPackage("..instabox..");
```

The actual rule should target the exact generic SSH base
package to avoid matching provider-specific SSH subpackages.

### 35.4 Integration Tests

Use an isolated SSH test server.

Test real:

- Authentication.
- Host-key verification.
- Command execution.
- Exit status.
- Persistent shell behavior.
- Channel cleanup.
- Transport interruption.
- Automatic reconnection.

Do not rely exclusively on mocked SSH clients for concurrency
and lifecycle verification.

### 35.5 Build Verification

```bash
./mvnw clean verify
```

All SSH refactoring changes must pass build verification.

---

## 36. Existing Implementation Stabilization

The existing SSH implementation must be refactored without
removing supported functionality.

### 36.1 Existing Responsibilities to Preserve

- Connection registration.
- Bulk registration.
- Connection removal.
- Manual connection.
- Manual disconnection.
- Manual reconnection.
- Automatic retry.
- Persistent command execution.
- Independent command execution.
- Bulk command execution.
- Shell restart.
- Shell close.
- Shell status.
- Connection status.
- Connection details.
- Event history.
- Connection summary.
- Authentication options.
- Host-key verification options.
- Startup initialization.
- Graceful shutdown.

### 36.2 Known Stability Areas

Review and address the following areas identified during
the existing SSH source review:

| Area | Required Improvement |
|---|---|
| Reconnect scheduler | Restore controlled automatic reconciliation |
| Persistent shell timeout | Eliminate late shell creation race |
| Connection registry | Make compound registration operations atomic |
| Manual reconnect | Prevent unnecessary concurrent attempts |
| Connection cleanup | Track all asynchronous cleanup |
| Output buffering | Enforce byte-based limits |
| Large output lines | Replace unbounded line-based reading |
| PTY configuration | Ensure terminal options have defined behavior |
| Configuration state | Use immutable internal configuration |
| Provider source | Move Instabox database access outside SSH |
| Host and port | Use configuration rather than hardcoded values |
| Host verification | Secure by default |
| Retry logic | Separate policy from connection state |
| Event history | Keep bounded and independently managed |
| Configuration validation | Validate typed properties |
| Concurrency | Apply realistic bounded limits |

### 36.3 Existing Large Classes

The following responsibilities should be separated from
the existing large classes.

SshSessionManager:

```text
SshSessionManager
│
├── SshRegistrationService
├── SshConnectionService
├── SshCommandService
├── SshShellService
├── SshStatusService
├── SshConnectionRegistry
└── SshReconnectScheduler
```

VmShell:

```text
VmShell
│
├── SshSession
├── PersistentShell
├── ShellChannel
├── PersistentCommandExecutor
├── IndependentCommandExecutor
├── CommandOutputReader
└── ShellCommandProtocol
```

ManagedSshConnection:

```text
ManagedSshConnection
│
├── SshConnectionConfig
├── SshConnectionSnapshot
├── SshEventHistory
├── SshRetryPolicy
└── SshStatusMapper
```

StaticVmSource:

```text
StaticVmSource
│
├── ssh/source/VmSource
├── ssh/source/ConfiguredVmSource
└── instabox/source/ssh/InstaboxVmSource
```

Preserve useful existing mechanisms such as connection
attempt identifiers, transport disconnect listeners,
bounded event history and authentication handling.

Do not replace working mechanisms without a clear reason.

---

## 37. Refactoring and Migration Plan

### Phase 1: Establish Baseline

- Inventory all existing SSH classes.
- Inventory all public SSH methods.
- Inventory existing REST endpoints.
- Inventory existing configuration properties.
- Identify all consuming modules.
- Identify existing provider dependencies.
- Record existing command execution behavior.
- Establish regression tests.

### Phase 2: Provider Independence

- Retain the top-level ssh package.
- Remove direct Instabox entity imports.
- Remove direct Instabox repository imports.
- Move database-backed Instabox configuration loading
  into the Instabox module.
- Introduce or retain the generic VmSource contract.
- Preserve existing connection identifiers.

### Phase 3: Connection Registry

- Extract connection registry ownership.
- Implement atomic registration.
- Implement coordinated bulk registration.
- Implement safe removal.
- Add shutdown admission control.

### Phase 4: Connection State

- Introduce immutable internal configuration.
- Extract status snapshot mapping.
- Extract event history.
- Extract retry calculations.
- Preserve connection attempt identifiers.
- Make lifecycle transitions atomic.

### Phase 5: Service Separation

Extract:

- SshRegistrationService.
- SshConnectionService.
- SshCommandService.
- SshShellService.
- SshStatusService.

Keep SshSessionManager as the public facade.

### Phase 6: Session and Shell Separation

- Extract authenticated transport ownership.
- Extract persistent shell ownership.
- Extract shell channel ownership.
- Implement generation-safe shell replacement.
- Implement idempotent cleanup.

### Phase 7: Command Execution

- Extract persistent command execution.
- Extract independent command execution.
- Extract command output reading.
- Extract shell command protocol.
- Preserve existing command request and result contracts.
- Fix timeout and output handling.

### Phase 8: Concurrency Management

- Introduce managed virtual-thread execution.
- Apply global connection limits.
- Apply global command limits.
- Apply per-connection command limits.
- Serialize persistent shell execution.
- Track cancellation and cleanup.

### Phase 9: Reconnection

- Introduce dedicated retry policy.
- Introduce dedicated reconnect scheduler.
- Prevent overlapping connection attempts.
- Prevent reconnection after manual disconnect.
- Prevent reconnection after removal.
- Enable automatic reconciliation.

### Phase 10: Controller Separation

- Extract SshConnectionController.
- Extract SshCommandController.
- Extract SshShellController.
- Preserve all existing REST mappings.
- Preserve request and response contracts.

### Phase 11: Security and Observability

- Enable secure host-key verification defaults.
- Protect credentials.
- Verify resource authorization.
- Add sanitized audit events.
- Add operational metrics.
- Add structured logging.

### Phase 12: Verification and Cleanup

- Run unit tests.
- Run integration tests.
- Run concurrency tests.
- Run architecture tests.
- Verify Docker integration.
- Verify monitoring integration.
- Verify provider configuration loading.
- Verify frontend API compatibility.
- Remove obsolete classes only after migration succeeds.

Do not perform the entire refactoring in a single unverified
change.

Each phase must leave the application in a buildable state.

---

## 38. Scalability Strategy

### 38.1 Initial Deployment

The SSH module initially operates inside the same Spring Boot
application as other modules.

```text
Spring Boot Application
│
├── SSH Module
├── Instabox Module
├── Cloudflare Module
└── Hugging Face Module
```

This is sufficient for the initial architecture.

### 38.2 Vertical Scaling

Increase capacity through measured tuning of:

- Virtual-thread workload.
- Connection concurrency.
- Command concurrency.
- SSH channel limits.
- Memory usage.
- Output limits.
- CPU capacity.

Do not increase concurrency limits without monitoring
resource consumption.

### 38.3 Horizontal Scaling

The in-memory SSH connection registry belongs to one
application instance.

SSH transports cannot be shared directly between JVMs.

If multiple backend replicas are introduced, define connection
ownership explicitly.

Possible approaches:

- Dedicated SSH worker instance.
- Connection ownership partitioning.
- Distributed leases.
- Connection-aware request routing.
- Dedicated SSH execution service.

Do not allow every backend replica to automatically establish
duplicate connections to every machine unless intentional.

Distributed locking alone does not transfer an active SSH
transport between application instances.

### 38.4 Future Service Extraction

The provider-independent architecture should allow the SSH
module to become an independent service if required.

Potential future structure:

```text
infrastructure-manager/
│
├── infrastructure-app/
├── infrastructure-common/
├── infrastructure-ssh/
├── infrastructure-instabox/
├── infrastructure-cloudflare/
└── infrastructure-huggingface/
```

Initially, Maven modules may still produce a single executable
Spring Boot application.

Independent SSH deployment should be introduced only when
required by:

- Connection scale.
- Workload isolation.
- Independent deployment.
- Resource isolation.
- Security boundaries.
- Operational requirements.

Do not introduce distributed infrastructure prematurely.

---

## 39. Development Standards

### 39.1 General Rules

- Prefer simple implementations.
- Use constructor-based dependency injection.
- Use immutable internal configuration.
- Use meaningful class and method names.
- Keep public API contracts stable.
- Avoid unnecessary inheritance.
- Prefer composition.
- Avoid duplicate connection management.
- Avoid unmanaged background tasks.
- Avoid mutable static state.
- Avoid unnecessary global synchronization.
- Use explicit resource ownership.
- Use try-with-resources where ownership permits.
- Close resources deterministically.

### 39.2 Class Size Guidelines

| Class Type | Preferred Size |
|---|---|
| Controller | 50–150 lines |
| Service | 50–150 lines |
| Connection Component | 50–150 lines |
| Session Component | 50–150 lines |
| Executor | 80–150 lines |
| Mapper | 20–100 lines |
| Utility | 20–80 lines |
| DTO | Based on required fields |

Classes exceeding approximately 200 lines should be reviewed.

Do not introduce additional classes solely to meet line
count targets.

### 39.3 Naming Conventions

| Component | Naming Pattern |
|---|---|
| Controller | SshResourceController |
| Service | SshResourceService |
| Registry | SshResourceRegistry |
| Factory | SshResourceFactory |
| Executor | ResourceExecutor |
| Configuration | SshResourceConfig |
| Properties | SshResourceProperties |
| Mapper | SshResourceMapper |
| Validator | SshResourceValidator |
| Scheduler | SshResourceScheduler |
| Exception | ResourceException |

Use lowercase package names.

### 39.4 Interface Guidelines

Introduce interfaces when:

- Multiple implementations exist.
- Provider integration requires an extension point.
- A stable public module contract is required.
- A meaningful substitution boundary exists.

Do not create an interface and implementation class for every
service by default.

For example, a simple SshStatusService does not require
SshStatusServiceImpl unless there is a real abstraction need.

---

## 40. Definition of Done

Every SSH feature or refactoring change must satisfy the
following checklist.

### Architecture

- [ ] SSH remains a top-level independent module.
- [ ] No provider-specific imports exist inside generic SSH.
- [ ] Provider-specific persistence remains inside providers.
- [ ] Responsibilities are separated appropriately.
- [ ] No unnecessary abstractions are introduced.
- [ ] Existing public methods remain compatible.

### Connection Management

- [ ] Connection registration is thread-safe.
- [ ] Duplicate connections are prevented.
- [ ] Connection state transitions are atomic.
- [ ] Outdated connection attempts are rejected.
- [ ] Removed connections cannot reconnect.
- [ ] Disabled connections cannot automatically reconnect.
- [ ] Partial connection resources are cleaned up.

### Command Execution

- [ ] Persistent execution remains supported.
- [ ] Independent execution remains supported.
- [ ] Bulk execution remains supported.
- [ ] Working directory behavior is preserved.
- [ ] Exit codes are preserved.
- [ ] Timeouts are enforced.
- [ ] Output limits are enforced in bytes.
- [ ] Large output cannot cause unbounded buffering.
- [ ] Failed commands do not unnecessarily close transports.

### Concurrency

- [ ] Virtual-thread execution is managed.
- [ ] Connection concurrency is bounded.
- [ ] Command concurrency is bounded.
- [ ] Per-connection limits are enforced.
- [ ] Persistent shell commands are serialized.
- [ ] Permits are released correctly.
- [ ] No unmanaged background cleanup exists.
- [ ] Shutdown prevents new operations.

### Security

- [ ] Authentication is enforced.
- [ ] Resource authorization is enforced.
- [ ] Host-key verification is secure by default.
- [ ] Credentials are protected.
- [ ] Sensitive information is excluded from logs.
- [ ] Error responses are sanitized.
- [ ] Remote command construction is safe.

### API Compatibility

- [ ] Existing endpoint mappings are preserved.
- [ ] Existing request DTO contracts are preserved.
- [ ] Existing response DTO contracts are preserved.
- [ ] Existing status values are preserved.
- [ ] Existing configuration properties remain compatible.
- [ ] Existing frontend integrations work.

### Testing

- [ ] Unit tests pass.
- [ ] Integration tests pass.
- [ ] Concurrency tests pass.
- [ ] Timeout tests pass.
- [ ] Reconnection tests pass.
- [ ] Shutdown tests pass.
- [ ] Architecture tests pass.
- [ ] Maven build verification passes.

### Documentation

- [ ] Public APIs are documented.
- [ ] Configuration properties are documented.
- [ ] Provider integration is documented.
- [ ] Lifecycle behavior is documented.
- [ ] Architecture changes are documented.

---

## 41. Final Architecture Decisions

| Category | Decision |
|---|---|
| Module Location | com.kamalkavin96.backend.ssh |
| Architecture | Provider-Agnostic Modular Architecture |
| Provider Dependencies | None |
| Public Entry Point | SshSessionManager |
| Provider Integration | VmSource and generic SSH facade |
| Configuration Persistence | Respective provider |
| Internal Configuration | Immutable model |
| Connection Registry | Thread-safe in-memory registry |
| Connection State | Atomic per-connection lifecycle |
| SSH Library | SSHJ |
| Authentication | Standard SSH authentication methods |
| Host Verification | Secure by default |
| Connection Recovery | Exponential backoff with jitter |
| Scheduling | Dedicated reconnect scheduler |
| Concurrency | Bounded virtual threads |
| Persistent Execution | Serialized per shell |
| Independent Execution | Separate SSH channels |
| Output Management | Bounded byte-based buffers |
| Timeout Recovery | Generation-safe resource cleanup |
| Resource Ownership | Explicit and idempotent |
| REST API | /api/v1/ssh |
| API Compatibility | Preserve existing contracts |
| Class Design | Single Responsibility Principle |
| Preferred Class Size | 50–150 lines |
| Deployment | Same Spring Boot application initially |
| Future Scalability | Dedicated SSH module or service |

---

## 42. Implementation Instructions for Developers and AI Agents

When modifying the SSH module, follow this document as the
primary architecture reference.

Before making changes:

1. Inspect the existing implementation.
2. Identify the functionality being changed.
3. Identify all existing consumers.
4. Identify the appropriate package and class.
5. Preserve existing behavior unless explicitly changing it.
6. Determine the required regression tests.

During implementation:

1. Keep SSH provider-independent.
2. Do not introduce provider-specific imports.
3. Do not place all logic in SshSessionManager.
4. Do not recreate large VmShell-style classes.
5. Separate connection, session and command responsibilities.
6. Preserve existing public APIs.
7. Preserve existing DTO contracts.
8. Preserve existing configuration compatibility.
9. Implement thread-safe lifecycle transitions.
10. Implement deterministic resource cleanup.
11. Keep concurrency bounded.
12. Avoid unnecessary design patterns.
13. Do not create empty packages.
14. Do not remove supported functionality to simplify code.
15. Do not introduce unverified external API behavior.

After implementation:

1. Compile the application.
2. Run relevant unit tests.
3. Run integration tests.
4. Run concurrency tests.
5. Verify API compatibility.
6. Verify provider integrations.
7. Verify resource cleanup.
8. Verify configuration compatibility.
9. Update documentation.
10. Report remaining limitations.

The implementation must prioritize correctness and stability
over reducing the number of source files or lines of code.

---

## 43. Scope and Assumptions

This document defines the target SSH architecture.

It does not represent a completed implementation.

The proposed architecture is based on the existing SSH module
review and the requirement to make SSH reusable across providers.

The following are architectural recommendations:

- Proposed class names.
- Proposed package structure.
- Internal configuration model.
- Suggested concurrency limits.
- Suggested timeout values.
- Suggested retry intervals.
- Future provider integration mechanisms.
- Future horizontal scaling strategy.

Existing public method signatures, DTO fields, authentication
enum values, configuration properties and REST contracts must
be verified against the current source code.

Code snippets are illustrative and may require additional
imports, dependencies and implementation details.

The complete implementation must be compiled and tested against
the actual Maven project and all existing backend consumers.

---

## 44. Core Architecture Principle

The SSH module manages SSH connections, authentication,
sessions, command execution and transport lifecycle.

Provider modules manage infrastructure-specific resources,
configuration persistence and provider-specific behavior.

SSH must never become dependent on a particular infrastructure
provider.

The same SSH module must be reusable by Instabox, AWS, Azure,
Oracle Cloud, standalone Linux servers and future providers
without duplicating SSH infrastructure.

This document must be maintained as the primary engineering
standard for all future SSH development and refactoring.

---

# End of SSH Architecture Document