# SSH Module - REST API Testing Guide

## 1. Overview

The SSH module is a provider-independent infrastructure component
that manages SSH connections and remote command execution across
multiple Linux servers and virtual machines.

### Supported Providers

- Instabox
- AWS
- Azure
- Google Cloud
- Oracle Cloud
- Standalone Linux servers
- On-premises servers
- Any SSH-compatible infrastructure

### Supported Features

- SSH connection registration
- Bulk connection registration
- Multiple authentication methods
- Host-key verification
- Connection lifecycle management
- Automatic reconnection
- Independent command execution
- Persistent shell execution
- Multi-VM parallel command execution
- Command timeout management
- Command output limits
- Connection status monitoring
- Connection event history
- Persistent shell lifecycle management

---

## 2. Prerequisites

- Java 25
- Spring Boot
- Maven
- SSHJ
- Running Linux server or virtual machine
- Valid SSH credentials
- Verified SSH host-key fingerprint
- Network connectivity between backend and target server

### Start the application

```bash
./mvnw clean compile
```

```bash
./mvnw spring-boot:run
```

### Base URL

```text
http://localhost:8080/api/v1/ssh
```

### VM API Base URL

```text
http://localhost:8080/api/v1/ssh/vms
```

### Environment Variables

Configure these variables to simplify API testing.

```bash
export BASE_URL="http://localhost:8080/api/v1/ssh/vms"

export VM_ID="instabox-vm-1"

export VM_ID_2="instabox-vm-2"

export SSH_HOST="ssh.instabox.sh"

export SSH_PORT="2222"

export SSH_USERNAME="YOUR_SSH_USERNAME"
```

---

## 3. Complete API Reference

| No. | Method | Endpoint | Description |
|---:|---|---|---|
| 1 | POST | /vms | Register SSH connection |
| 2 | POST | /vms/bulk | Register multiple connections |
| 3 | GET | /vms | List registered connections |
| 4 | GET | /vms/summary | Get connection summary |
| 5 | GET | /vms/{vmId} | Get connection details |
| 6 | GET | /vms/{vmId}/status | Get connection status |
| 7 | GET | /vms/{vmId}/events | Get connection event history |
| 8 | POST | /vms/{vmId}/connect | Connect to VM |
| 9 | POST | /vms/{vmId}/reconnect | Reconnect to VM |
| 10 | POST | /vms/{vmId}/disconnect | Disconnect from VM |
| 11 | DELETE | /vms/{vmId} | Remove registered connection |
| 12 | POST | /vms/{vmId}/commands | Execute command |
| 13 | POST | /vms/commands | Execute command across multiple VMs |
| 14 | POST | /vms/{vmId}/commands/text | Execute plain-text command |
| 15 | GET | /vms/{vmId}/shell | Get persistent shell status |
| 16 | POST | /vms/{vmId}/shell/restart | Restart persistent shell |
| 17 | DELETE | /vms/{vmId}/shell | Close persistent shell |

All endpoints in this table use the `/api/v1/ssh` prefix.

---

## 4. Supported Enumerations

### 4.1 SSH Authentication Types

| Value | Description |
|---|---|
| NONE | SSH authentication without explicit credentials |
| PASSWORD | Username and password authentication |
| PUBLIC_KEY | Private-key authentication |
| KEYBOARD_INTERACTIVE | Keyboard-interactive authentication |

The current keyboard-interactive implementation supports
password-based challenges. Arbitrary multi-factor authentication
workflows are not implemented.

### 4.2 Host-Key Verification Types

| Value | Description |
|---|---|
| KNOWN_HOSTS | Verify against a known_hosts file |
| FINGERPRINT | Verify against a trusted fingerprint |
| INSECURE | Disable host-key verification |

`INSECURE` must be explicitly enabled in application configuration.

### 4.3 Connection Status

| Value | Description |
|---|---|
| CONNECTED | SSH transport is connected and authenticated |
| DISCONNECTED | SSH transport is unavailable |
| DISABLED | Connection is administratively disabled |

Connection initialization is represented separately using:

```json
{
  "status": "DISCONNECTED",
  "connecting": true
}
```

CONNECTING is not a connection status enum value.

---

## 5. Register SSH Connection

### Endpoint

```http
POST /api/v1/ssh/vms
```

### Query Parameters

| Parameter | Type | Default | Description |
|---|---|---|---|
| connect | boolean | true | Attempt connection immediately after registration |

### 5.1 Instabox - NONE Authentication

```bash
curl --request POST \
  --url "${BASE_URL}" \
  --header 'Content-Type: application/json' \
  --data '{
    "vmId": "instabox-vm-1",
    "vmName": "Instabox VM 1",
    "provider": "instabox",
    "host": "ssh.instabox.sh",
    "port": 2222,
    "username": "xxxxxxxxxxxxxxxxxxxxxxxxx",
    "authType": "NONE",
    "hostKeyVerification": "KNOWN_HOSTS",
    "autoReconnect": true,
    "persistentShell": true,
    "enabled": true
  }'
```

### 5.2 Password Authentication

```bash
curl --request POST \
  --url "${BASE_URL}" \
  --header 'Content-Type: application/json' \
  --data '{
    "vmId": "linux-vm-1",
    "vmName": "Linux Server 1",
    "provider": "standalone",
    "host": "192.168.1.1",
    "port": 22,
    "username": "ubuntu",
    "authType": "PASSWORD",
    "password": "XXXXXXXXXXXXXX",
    "hostKeyVerification": "KNOWN_HOSTS",
    "autoReconnect": true,
    "persistentShell": true,
    "enabled": true
  }'
```

### 5.3 Private-Key Path Authentication

```bash
curl --request POST \
  --url "${BASE_URL}" \
  --header 'Content-Type: application/json' \
  --data '{
    "vmId": "aws-vm-1",
    "vmName": "AWS EC2 Server",
    "provider": "aws",
    "host": "YOUR_EC2_HOST",
    "port": 22,
    "username": "ec2-user",
    "authType": "PUBLIC_KEY",
    "privateKeyPath": "/opt/ssh/keys/aws-ec2.pem",
    "hostKeyVerification": "KNOWN_HOSTS",
    "knownHostsPath": "/opt/ssh/known_hosts",
    "autoReconnect": true,
    "enabled": true
  }'
```

Note: Private-key paths refer to files available on the
Spring Boot backend server, not the browser or Postman machine.

### 5.4 Private-Key Content Authentication

```bash
curl --request POST \
  --url "${BASE_URL}" \
  --header 'Content-Type: application/json' \
  --data '{
    "vmId": "linux-key-vm-1",
    "vmName": "Private Key Server",
    "provider": "standalone",
    "host": "YOUR_SERVER_HOST",
    "port": 22,
    "username": "ubuntu",
    "authType": "PUBLIC_KEY",
    "privateKeyContent": "-----BEGIN OPENSSH PRIVATE KEY-----\nYOUR_PRIVATE_KEY_CONTENT\n-----END OPENSSH PRIVATE KEY-----",
    "hostKeyVerification": "FINGERPRINT",
    "hostKeyFingerprint": "YOUR_VERIFIED_FINGERPRINT",
    "autoReconnect": true,
    "enabled": true
  }'
```

For encrypted private keys, additionally supply:

```json
{
  "passphrase": "YOUR_PRIVATE_KEY_PASSPHRASE"
}
```

Use secure secret injection for real credentials. Do not commit
passwords, private keys or passphrases to source control.

### 5.5 Keyboard-Interactive Authentication

```bash
curl --request POST \
  --url "${BASE_URL}" \
  --header 'Content-Type: application/json' \
  --data '{
    "vmId": "interactive-vm-1",
    "vmName": "Interactive SSH Server",
    "provider": "standalone",
    "host": "YOUR_SERVER_HOST",
    "port": 22,
    "username": "ubuntu",
    "authType": "KEYBOARD_INTERACTIVE",
    "password": "YOUR_PASSWORD",
    "hostKeyVerification": "FINGERPRINT",
    "hostKeyFingerprint": "YOUR_VERIFIED_FINGERPRINT",
    "enabled": true
  }'
```

### 5.6 Register Without Connecting

```bash
curl --request POST \
  --url "${BASE_URL}?connect=false" \
  --header 'Content-Type: application/json' \
  --data '{
    "vmId": "manual-vm-1",
    "vmName": "Manual Connection Server",
    "host": "YOUR_SERVER_HOST",
    "port": 22,
    "username": "ubuntu",
    "authType": "PASSWORD",
    "password": "YOUR_PASSWORD",
    "hostKeyVerification": "FINGERPRINT",
    "hostKeyFingerprint": "YOUR_VERIFIED_FINGERPRINT",
    "autoReconnect": false,
    "enabled": true
  }'
```

Set `autoReconnect` to false when testing manual connection
management. Otherwise, the reconciliation scheduler may
automatically connect the registered VM.

### 5.7 Complete Registration Request

```json
{
  "vmId": "instabox-vm-1",
  "vmName": "Instabox VM 1",
  "description": "Infrastructure management server",
  "provider": "instabox",
  "organizationId": "org_example",
  "environment": "development",
  "region": "us-east",
  "operatingSystem": "Debian",
  "privateIp": "10.0.0.10",
  "publicIp": null,
  "tags": [
    "docker",
    "postgres",
    "development"
  ],
  "metadata": {
    "purpose": "infrastructure",
    "team": "platform"
  },
  "host": "ssh.instabox.sh",
  "port": 2222,
  "username": "YOUR_SSH_USERNAME",
  "authType": "NONE",
  "password": null,
  "privateKeyPath": null,
  "privateKeyContent": null,
  "passphrase": null,
  "hostKeyVerification": "FINGERPRINT",
  "knownHostsPath": null,
  "hostKeyFingerprint": "YOUR_VERIFIED_FINGERPRINT",
  "connectTimeoutMs": 10000,
  "socketTimeoutMs": 30000,
  "commandTimeoutMs": 60000,
  "keepAliveIntervalSeconds": 30,
  "autoReconnect": true,
  "enabled": true,
  "maxRetryAttempts": -1,
  "initialRetryDelayMs": 5000,
  "maxRetryDelayMs": 60000,
  "persistentShell": true,
  "terminalType": "xterm",
  "terminalColumns": 120,
  "terminalRows": 40,
  "maxOutputBytes": 5242880
}
```

### 5.8 Registration Field Reference

| Field | Type | Default |
|---|---|---|
| vmId | String | Generated UUID |
| vmName | String | Required |
| description | String | null |
| provider | String | null |
| organizationId | String | null |
| environment | String | null |
| region | String | null |
| operatingSystem | String | null |
| privateIp | String | null |
| publicIp | String | null |
| tags | Set | Empty |
| metadata | Map | Empty |
| host | String | Required |
| port | Integer | 22 |
| username | String | Required |
| authType | Enum | PUBLIC_KEY |
| password | String | null |
| privateKeyPath | String | null |
| privateKeyContent | String | null |
| passphrase | String | null |
| hostKeyVerification | Enum | KNOWN_HOSTS |
| knownHostsPath | String | null |
| hostKeyFingerprint | String | null |
| connectTimeoutMs | Integer | 10000 |
| socketTimeoutMs | Integer | 30000 |
| commandTimeoutMs | Integer | 60000 |
| keepAliveIntervalSeconds | Integer | 30 |
| autoReconnect | Boolean | true |
| enabled | Boolean | true |
| maxRetryAttempts | Integer | -1 |
| initialRetryDelayMs | Long | 5000 |
| maxRetryDelayMs | Long | 60000 |
| persistentShell | Boolean | true |
| terminalType | String | xterm |
| terminalColumns | Integer | 120 |
| terminalRows | Integer | 40 |
| maxOutputBytes | Integer | 5242880 |

A retry limit of `-1` represents unlimited retries.

### 5.9 Expected Response

HTTP Status: `201 Created`

```json
{
  "vmId": "instabox-vm-1",
  "vmName": "Instabox VM 1",
  "host": "ssh.instabox.sh",
  "port": 2222,
  "username": "YOUR_SSH_USERNAME",
  "provider": "instabox",
  "environment": "development",
  "status": "DISCONNECTED",
  "connected": false,
  "connecting": true,
  "shellOpen": false,
  "retryAttempts": 0,
  "lastError": null,
  "lastErrorAt": null,
  "connectedAt": null,
  "lastDisconnectedAt": null,
  "nextRetryAt": null
}
```

Connection initialization is asynchronous. The response may
already show CONNECTED if the connection completes quickly.

---

## 6. Bulk Register SSH Connections

### Endpoint

```http
POST /api/v1/ssh/vms/bulk
```

### Request

```bash
curl --request POST \
  --url "${BASE_URL}/bulk" \
  --header 'Content-Type: application/json' \
  --data '[
    {
      "vmId": "instabox-vm-2",
      "vmName": "Instabox VM 2",
      "provider": "instabox",
      "host": "ssh.instabox.sh",
      "port": 2222,
      "username": "YOUR_VM_2_USERNAME",
      "authType": "NONE",
      "hostKeyVerification": "FINGERPRINT",
      "hostKeyFingerprint": "YOUR_VERIFIED_FINGERPRINT",
      "autoReconnect": true,
      "enabled": true
    },
    {
      "vmId": "instabox-vm-3",
      "vmName": "Instabox VM 3",
      "provider": "instabox",
      "host": "ssh.instabox.sh",
      "port": 2222,
      "username": "YOUR_VM_3_USERNAME",
      "authType": "NONE",
      "hostKeyVerification": "FINGERPRINT",
      "hostKeyFingerprint": "YOUR_VERIFIED_FINGERPRINT",
      "autoReconnect": true,
      "enabled": true
    }
  ]'
```

### Expected Response

HTTP Status: `201 Created`

Returns an array of SshConnectionStatusDto objects.

### Behavior

- All configurations are validated before registry insertion.
- Duplicate VM IDs are rejected.
- Registration is atomic within the registry.
- Enabled connections are scheduled for connection.
- Actual SSH connection establishment is asynchronous.
- Connection failures do not roll back registration.

---

## 7. Get All Registered Connections

### Endpoint

```http
GET /api/v1/ssh/vms
```

### Request

```bash
curl "${BASE_URL}"
```

### Filter Connected Connections

```bash
curl "${BASE_URL}?status=CONNECTED"
```

### Filter Disconnected Connections

```bash
curl "${BASE_URL}?status=DISCONNECTED"
```

### Filter Disabled Connections

```bash
curl "${BASE_URL}?status=DISABLED"
```

### Expected Response

HTTP Status: `200 OK`

Returns an array of SshConnectionStatusDto objects,
sorted by VM name.

An empty registry returns:

```json
[]
```

---

## 8. Get Connection Summary

### Endpoint

```http
GET /api/v1/ssh/vms/summary
```

### Request

```bash
curl "${BASE_URL}/summary"
```

### Example Response

```json
{
  "total": 24,
  "connected": 15,
  "connecting": 2,
  "disconnected": 5,
  "disabled": 2
}
```

### Summary Fields

| Field | Description |
|---|---|
| total | Total registered connections |
| connected | Connected SSH transports |
| connecting | Connections currently initializing |
| disconnected | Disconnected connections not currently initializing |
| disabled | Administratively disabled connections |

---

## 9. Get Connection Details

### Endpoint

```http
GET /api/v1/ssh/vms/{vmId}
```

### Request

```bash
curl "${BASE_URL}/${VM_ID}"
```

### Example Response

```json
{
  "status": {
    "vmId": "instabox-vm-1",
    "vmName": "Instabox VM 1",
    "host": "ssh.instabox.sh",
    "port": 2222,
    "username": "YOUR_SSH_USERNAME",
    "provider": "instabox",
    "environment": "development",
    "status": "CONNECTED",
    "connected": true,
    "connecting": false,
    "shellOpen": false,
    "retryAttempts": 0,
    "lastError": null,
    "lastErrorAt": null,
    "connectedAt": "2026-12-04T05:00:00Z",
    "lastDisconnectedAt": null,
    "nextRetryAt": null
  },
  "description": "Infrastructure management server",
  "region": "us-east",
  "operatingSystem": "Debian",
  "privateIp": "10.0.0.10",
  "publicIp": null,
  "tags": [
    "docker",
    "postgres"
  ],
  "metadata": {
    "team": "platform"
  },
  "settings": {
    "authType": "NONE",
    "hostKeyVerification": "FINGERPRINT",
    "connectTimeoutMs": 10000,
    "socketTimeoutMs": 30000,
    "commandTimeoutMs": 60000,
    "keepAliveIntervalSeconds": 30,
    "autoReconnect": true,
    "maxRetryAttempts": -1,
    "initialRetryDelayMs": 5000,
    "maxRetryDelayMs": 60000,
    "persistentShell": true,
    "terminalType": "xterm",
    "terminalColumns": 120,
    "terminalRows": 40,
    "maxOutputBytes": 5242880
  }
}
```

### Security

The response must not contain:

- Password
- Private-key content
- Private-key path
- Passphrase

Do not place secrets inside the metadata map because metadata
is included in the connection details response.

---

## 10. Get Connection Status

### Endpoint

```http
GET /api/v1/ssh/vms/{vmId}/status
```

### Request

```bash
curl "${BASE_URL}/${VM_ID}/status"
```

### Connected Response

```json
{
  "vmId": "instabox-vm-1",
  "vmName": "Instabox VM 1",
  "host": "ssh.instabox.sh",
  "port": 2222,
  "username": "YOUR_SSH_USERNAME",
  "provider": "instabox",
  "environment": "development",
  "status": "CONNECTED",
  "connected": true,
  "connecting": false,
  "shellOpen": false,
  "retryAttempts": 0,
  "lastError": null,
  "lastErrorAt": null,
  "connectedAt": "2026-12-04T05:00:00Z",
  "lastDisconnectedAt": null,
  "nextRetryAt": null
}
```

### Monitor Connection Status Continuously

Requires jq.

```bash
while true; do
  clear

  curl -sS "${BASE_URL}/${VM_ID}/status" | jq

  sleep 2
done
```

Stop monitoring using Ctrl+C.

---

## 11. Get Connection Event History

### Endpoint

```http
GET /api/v1/ssh/vms/{vmId}/events
```

### Request

```bash
curl "${BASE_URL}/${VM_ID}/events"
```

### Example Response

```json
[
  {
    "at": "2026-12-04T05:00:00Z",
    "type": "REGISTERED",
    "message": "Connection registered"
  },
  {
    "at": "2026-12-04T05:00:01Z",
    "type": "CONNECTING",
    "message": "Connection attempt started"
  },
  {
    "at": "2026-12-04T05:00:02Z",
    "type": "CONNECTED",
    "message": "SSH connection established"
  }
]
```

### Supported Event Types

| Event | Description |
|---|---|
| REGISTERED | Connection registered |
| CONNECTING | Connection attempt started |
| CONNECTED | SSH connection established |
| CONNECTION_FAILED | Connection attempt failed |
| DISCONNECTED | SSH transport detached |
| REMOVED | Connection removed |

The default event history capacity is 50 events per VM.

Events are stored in memory.

After a connection is removed, its event history is no longer
accessible through the REST API.

---

## 12. Connect to VM

### Endpoint

```http
POST /api/v1/ssh/vms/{vmId}/connect
```

### Request

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/connect"
```

### Behavior

- Enables the registered connection.
- Resets retry attempts.
- Schedules a connection attempt when capacity is available.
- Does not create a duplicate active connection.
- Returns the current connection status.

### Verify

```bash
curl "${BASE_URL}/${VM_ID}/status"
```

If connection capacity is exhausted, the immediate attempt
may not be scheduled. Connections with automatic reconnection
enabled can be picked up by the reconciliation scheduler.

---

## 13. Reconnect to VM

### Endpoint

```http
POST /api/v1/ssh/vms/{vmId}/reconnect
```

### Request

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/reconnect"
```

### Behavior

- Detaches the existing SSH transport.
- Closes associated SSH resources.
- Enables the connection.
- Resets retry attempts.
- Schedules a new connection attempt.

If a connection attempt is already in progress, the current
implementation returns its status without restarting it.

Persistent shell state is lost when the transport is replaced.

---

## 14. Disconnect from VM

### Endpoint

```http
POST /api/v1/ssh/vms/{vmId}/disconnect
```

### Request

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/disconnect"
```

### Expected Status Fields

```json
{
  "status": "DISABLED",
  "connected": false,
  "connecting": false,
  "shellOpen": false
}
```

The actual response contains the complete connection status DTO.

### Behavior

- Closes the SSH transport.
- Closes associated shell resources.
- Disables automatic reconnection for the connection.
- Retains the registered configuration.

To enable the connection again:

```bash
curl -X POST "${BASE_URL}/${VM_ID}/connect"
```

---

## 15. Remove Registered Connection

### Endpoint

```http
DELETE /api/v1/ssh/vms/{vmId}
```

### Request

```bash
curl --request DELETE \
  --url "${BASE_URL}/${VM_ID}"
```

### Expected Response

```http
204 No Content
```

### Behavior

- Removes the connection from the registry.
- Closes SSH resources.
- Invalidates pending connection attempts.
- Prevents automatic reconnection.
- Removes access to the connection's event history.

This operation does not delete the actual virtual machine
from its infrastructure provider.

### Verify Removal

```bash
curl -i "${BASE_URL}/${VM_ID}/status"
```

Expected HTTP Status: `404 Not Found`

---

## 16. Execute SSH Command

### Endpoint

```http
POST /api/v1/ssh/vms/{vmId}/commands
```

### Request Fields

| Field | Type | Required | Default |
|---|---|---|---|
| command | String | Yes | None |
| workingDirectory | String | No | null |
| timeoutMs | Integer | No | VM command timeout |
| persistent | Boolean | No | false |

### 16.1 Execute Basic Command

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "hostname",
    "persistent": false
  }'
```

### Example Response

```json
{
  "vmId": "instabox-vm-1",
  "vmName": "Instabox VM 1",
  "command": "hostname",
  "stdout": "instabox-vm-1\n",
  "stderr": "",
  "exitCode": 0,
  "success": true,
  "timedOut": false,
  "outputTruncated": false,
  "executionTimeMs": 125,
  "executedAt": "2026-12-04T05:10:00Z"
}
```

### 16.2 Execute Multiple Commands

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "hostname && uptime && free -m && df -h",
    "persistent": false,
    "timeoutMs": 15000
  }'
```

### 16.3 Execute in Specific Directory

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "pwd && ls -la",
    "workingDirectory": "/tmp",
    "persistent": false,
    "timeoutMs": 10000
  }'
```

### 16.4 Get Docker Containers

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "docker ps -a",
    "persistent": false,
    "timeoutMs": 15000
  }'
```

### 16.5 Get Docker Images

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "docker images",
    "persistent": false
  }'
```

### 16.6 Get System Information

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "uname -a && cat /etc/os-release",
    "persistent": false
  }'
```

### 16.7 Get CPU Information

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "lscpu",
    "persistent": false
  }'
```

### 16.8 Get Memory Information

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "free -m",
    "persistent": false
  }'
```

### 16.9 Get Disk Information

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "df -h",
    "persistent": false
  }'
```

### 16.10 Get Network Information

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "ip addr show",
    "persistent": false
  }'
```

---

## 17. Persistent Shell Command Execution

Persistent execution retains shell state between requests.

Examples of retained state:

- Current working directory
- Shell variables
- Exported environment variables
- Shell functions
- Compatible shell settings

### 17.1 Change Working Directory

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "cd /tmp",
    "persistent": true
  }'
```

### 17.2 Verify Working Directory

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "pwd",
    "persistent": true
  }'
```

Expected stdout:

```text
/tmp
```

### 17.3 Set Environment Variable

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "export APP_ENV=development",
    "persistent": true
  }'
```

### 17.4 Read Environment Variable

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "echo $APP_ENV",
    "persistent": true
  }'
```

Expected stdout:

```text
development
```

### 17.5 Verify Independent Execution Isolation

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "echo ${APP_ENV:-not-set}",
    "persistent": false
  }'
```

Expected stdout, assuming APP_ENV is not configured
in the server's normal environment:

```text
not-set
```

### 17.6 Execution Mode Comparison

| Feature | Independent | Persistent |
|---|---|---|
| Reuses SSH transport | Yes | Yes |
| Reuses command shell | No | Yes |
| Retains working directory | No | Yes |
| Retains shell variables | No | Yes |
| Parallel execution per VM | Yes, bounded | No, serialized |
| Separate stdout and stderr | Yes | Not yet complete |
| Suitable for monitoring | Yes | Optional |
| Suitable for Docker APIs | Yes | Optional |
| Suitable for stateful commands | No | Yes |
| Interactive PTY support | No | No |

The current persistent shell is intended for automation.
It is not an interactive browser terminal.

Avoid commands that wait for interactive input, replace the
shell, terminate the shell or modify the completion protocol.

---

## 18. Execute Command Across Multiple VMs

### Endpoint

```http
POST /api/v1/ssh/vms/commands
```

### 18.1 Execute on Selected VMs

```bash
curl --request POST \
  --url "${BASE_URL}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "vmIds": [
      "instabox-vm-1",
      "instabox-vm-2",
      "instabox-vm-3"
    ],
    "request": {
      "command": "hostname && uptime",
      "persistent": false,
      "timeoutMs": 10000
    }
  }'
```

### 18.2 Execute on All Registered VMs

```bash
curl --request POST \
  --url "${BASE_URL}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "request": {
      "command": "free -m",
      "persistent": false,
      "timeoutMs": 10000
    }
  }'
```

Omitting vmIds or providing an empty array selects all
registered connections.

### 18.3 Collect Docker Containers Across VMs

```bash
curl --request POST \
  --url "${BASE_URL}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "request": {
      "command": "docker ps -a",
      "persistent": false,
      "timeoutMs": 15000
    }
  }'
```

### 18.4 Example Response

```json
{
  "instabox-vm-1": {
    "vmId": "instabox-vm-1",
    "vmName": "Instabox VM 1",
    "command": "hostname",
    "stdout": "instabox-vm-1\n",
    "stderr": "",
    "exitCode": 0,
    "success": true,
    "timedOut": false,
    "outputTruncated": false,
    "executionTimeMs": 120,
    "executedAt": "2026-12-04T05:15:00Z"
  },
  "instabox-vm-2": {
    "vmId": "instabox-vm-2",
    "vmName": "Instabox VM 2",
    "command": "hostname",
    "stdout": "instabox-vm-2\n",
    "stderr": "",
    "exitCode": 0,
    "success": true,
    "timedOut": false,
    "outputTruncated": false,
    "executionTimeMs": 145,
    "executedAt": "2026-12-04T05:15:00Z"
  },
  "instabox-vm-3": {
    "vmId": "instabox-vm-3",
    "vmName": null,
    "command": "hostname",
    "stdout": "",
    "stderr": "VmUnavailableException",
    "exitCode": null,
    "success": false,
    "timedOut": false,
    "outputTruncated": false,
    "executionTimeMs": 0,
    "executedAt": "2026-12-04T05:15:00Z"
  }
}
```

### Bulk Execution Behavior

- Commands are submitted using virtual threads.
- Global concurrency limits are enforced.
- Per-VM concurrency limits are enforced.
- Duplicate target VM IDs are removed.
- Individual VM failures are returned separately.
- One unavailable VM does not invalidate successful results.
- Results are aggregated into a map keyed by VM ID.
- The API waits for the submitted command results.

The current implementation does not provide asynchronous
job IDs or a separate bulk job status endpoint.

---

## 19. Execute Plain-Text Command

### Endpoint

```http
POST /api/v1/ssh/vms/{vmId}/commands/text
```

### Content Type

```text
text/plain
```

### 19.1 Basic Request

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands/text" \
  --header 'Content-Type: text/plain' \
  --data 'hostname'
```

### 19.2 Custom Timeout

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands/text?timeoutMs=15000" \
  --header 'Content-Type: text/plain' \
  --data 'docker ps -a'
```

### 19.3 Persistent Execution

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands/text?persistent=true" \
  --header 'Content-Type: text/plain' \
  --data 'pwd'
```

### 19.4 Multiline Command

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands/text" \
  --header 'Content-Type: text/plain' \
  --data-binary 'hostname
uptime
free -m
df -h'
```

### Query Parameters

| Parameter | Type | Default |
|---|---|---|
| persistent | Boolean | false |
| timeoutMs | Integer | VM command timeout |

---

## 20. Get Persistent Shell Status

### Endpoint

```http
GET /api/v1/ssh/vms/{vmId}/shell
```

### Request

```bash
curl "${BASE_URL}/${VM_ID}/shell"
```

### Example Response

```json
{
  "vmId": "instabox-vm-1",
  "persistentShellEnabled": true,
  "open": true,
  "terminalType": "xterm",
  "columns": 120,
  "rows": 40
}
```

The shell is initialized lazily when the first persistent
command is executed or when a shell restart is requested.

Terminal dimensions are configuration values. The current
automation shell does not allocate a PTY.

---

## 21. Restart Persistent Shell

### Endpoint

```http
POST /api/v1/ssh/vms/{vmId}/shell/restart
```

### Request

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/shell/restart"
```

### Expected Response

```json
{
  "vmId": "instabox-vm-1",
  "persistentShellEnabled": true,
  "open": true,
  "terminalType": "xterm",
  "columns": 120,
  "rows": 40
}
```

### Behavior

- Closes the existing persistent shell.
- Invalidates the previous shell generation.
- Opens a new persistent shell.
- Retains the existing SSH transport.
- Resets shell variables and working directory.

Restarting the shell may interrupt an active persistent command.

---

## 22. Close Persistent Shell

### Endpoint

```http
DELETE /api/v1/ssh/vms/{vmId}/shell
```

### Request

```bash
curl --request DELETE \
  --url "${BASE_URL}/${VM_ID}/shell"
```

### Expected Response

```json
{
  "vmId": "instabox-vm-1",
  "persistentShellEnabled": true,
  "open": false,
  "terminalType": "xterm",
  "columns": 120,
  "rows": 40
}
```

Closing the persistent shell does not disconnect the
SSH transport.

The next persistent command can automatically open a new shell.

---

## 23. Command Timeout Testing

### 23.1 Independent Command Timeout

Execute a command that takes longer than its configured timeout.

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "sleep 10",
    "persistent": false,
    "timeoutMs": 2000
  }'
```

### Expected Timeout Fields

```json
{
  "stdout": "",
  "stderr": "Command execution timed out",
  "exitCode": null,
  "success": false,
  "timedOut": true,
  "outputTruncated": false
}
```

The current SSHJ join behavior and channel initialization
must be integration-tested. Some timeout paths may currently
return an HTTP 502 response instead of a timeout result.

### 23.2 Persistent Command Timeout

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "sleep 10",
    "persistent": true,
    "timeoutMs": 2000
  }'
```

Expected behavior:

- Command timeout is detected.
- Persistent shell generation is invalidated.
- Existing shell is closed.
- The next persistent command opens a new shell.

### 23.3 Verify Recovery

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "echo recovered",
    "persistent": true,
    "timeoutMs": 5000
  }'
```

Expected stdout:

```text
recovered
```

Closing an SSH channel does not guarantee that every remote
process or child process has terminated.

---

## 24. Command Failure Testing

### 24.1 Non-Zero Exit Code

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "false",
    "persistent": false
  }'
```

Expected fields:

```json
{
  "exitCode": 1,
  "success": false,
  "timedOut": false
}
```

### 24.2 Invalid Command

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "invalid_test_command_12345",
    "persistent": false
  }'
```

Expected behavior for a typical Linux shell:

```json
{
  "exitCode": 127,
  "success": false,
  "timedOut": false
}
```

### 24.3 Standard Error Output

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "echo normal-output; echo error-output >&2",
    "persistent": false
  }'
```

Expected fields:

```json
{
  "stdout": "normal-output\n",
  "stderr": "error-output\n",
  "exitCode": 0,
  "success": true
}
```

A command may write to stderr and still exit successfully.

### 24.4 Invalid Working Directory

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "pwd",
    "workingDirectory": "/nonexistent-test-directory",
    "persistent": false
  }'
```

Expected behavior:

- Directory change fails.
- The requested command is not executed.
- A non-zero exit code is returned.
- Error information is available in stderr.

---

## 25. Output Limit Testing

The default output limit is 5 MiB, or 5,242,880 bytes.

Independent execution applies this limit separately to
stdout and stderr.

### Request

```bash
curl --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "head -c 6000000 /dev/zero | tr \"\\000\" A",
    "persistent": false,
    "timeoutMs": 15000
  }' | jq '{
    stdoutLength: (.stdout | length),
    outputTruncated,
    success,
    exitCode
  }'
```

### Expected Response

```json
{
  "stdoutLength": 5242880,
  "outputTruncated": true,
  "success": true,
  "exitCode": 0
}
```

### Expected Behavior

- Captured output does not exceed the configured byte limit.
- Excess remote output continues to be drained.
- Output truncation is reported.
- Truncation does not automatically indicate command failure.

This test assumes the default output limit and a Linux
environment with head and tr installed.

---

## 26. Automatic Reconnection Testing

### Prerequisites

The registered VM must have:

```json
{
  "autoReconnect": true,
  "enabled": true,
  "maxRetryAttempts": -1,
  "initialRetryDelayMs": 5000,
  "maxRetryDelayMs": 60000
}
```

### Test Procedure

1. Register the VM.
2. Wait until the connection becomes CONNECTED.
3. Temporarily stop or suspend a disposable test VM.
4. Monitor the connection status.
5. Verify that the disconnected transport is detected.
6. Verify that reconnection attempts are scheduled.
7. Restart or resume the VM.
8. Verify that the connection becomes CONNECTED.
9. Execute a test command.
10. Inspect connection event history.

### Monitor Status

```bash
while true; do

  curl -sS "${BASE_URL}/${VM_ID}/status" |
    jq '{
      vmId,
      status,
      connected,
      connecting,
      retryAttempts,
      lastError,
      nextRetryAt
    }'

  sleep 5

done
```

### Retry Delay Reference

| Attempt | Nominal Delay | Approximate Jitter Range |
|---:|---:|---:|
| 1 | 5 seconds | 4-5 seconds |
| 2 | 10 seconds | 8-10 seconds |
| 3 | 20 seconds | 16-20 seconds |
| 4 | 40 seconds | 32-40 seconds |
| 5 | 60 seconds | 48-60 seconds |
| 6+ | 60 seconds | 48-60 seconds |

Actual scheduling may occur later because of the
reconciliation interval and connection concurrency limits.

Manual disconnect disables automatic reconnection.
Do not use the disconnect endpoint to simulate an unexpected
transport failure.

---

## 27. Concurrent Command Testing

### 27.1 Parallel Independent Commands

Execute five simultaneous requests against one VM.

```bash
for i in 1 2 3 4 5; do

  curl -sS \
    --request POST \
    --url "${BASE_URL}/${VM_ID}/commands" \
    --header 'Content-Type: application/json' \
    --data "{
      \"command\": \"sleep 2; echo task-${i}\",
      \"persistent\": false,
      \"timeoutMs\": 10000
    }" &

done

wait
```

### Expected Behavior

- Per-VM command concurrency is limited to 3 by default.
- Remaining requests wait for available permits.
- Requests exceeding the queue timeout may return HTTP 429.
- Independent command outputs must not be mixed.

### 27.2 Parallel Persistent Commands

```bash
for i in 1 2 3 4 5; do

  curl -sS \
    --request POST \
    --url "${BASE_URL}/${VM_ID}/commands" \
    --header 'Content-Type: application/json' \
    --data "{
      \"command\": \"sleep 1; echo persistent-${i}\",
      \"persistent\": true,
      \"timeoutMs\": 15000
    }" &

done

wait
```

### Expected Behavior

- Persistent commands execute serially within one shell.
- Each command has its own completion marker.
- Command outputs must not be mixed.
- Shell state remains shared across persistent commands.
- Request execution order is not guaranteed.

---

## 28. Validation Testing

### 28.1 Missing Command

```bash
curl -i \
  --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": ""
  }'
```

Expected HTTP Status: `400 Bad Request`

### 28.2 Invalid Timeout

```bash
curl -i \
  --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "hostname",
    "timeoutMs": 100
  }'
```

Expected HTTP Status: `400 Bad Request`

### 28.3 Timeout Exceeds Maximum

```bash
curl -i \
  --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "hostname",
    "timeoutMs": 999999
  }'
```

Expected HTTP Status: `400 Bad Request`

### 28.4 Unknown VM

```bash
curl -i "${BASE_URL}/unknown-vm/status"
```

Expected HTTP Status: `404 Not Found`

### 28.5 Duplicate Registration

Submit the same registration request twice using an
identical vmId.

Expected HTTP Status for the second request:

```http
400 Bad Request
```

### 28.6 Execute Command on Disabled VM

```bash
curl -X POST "${BASE_URL}/${VM_ID}/disconnect"
```

```bash
curl -i \
  --request POST \
  --url "${BASE_URL}/${VM_ID}/commands" \
  --header 'Content-Type: application/json' \
  --data '{
    "command": "hostname"
  }'
```

Expected HTTP Status: `503 Service Unavailable`

Restore the connection:

```bash
curl -X POST "${BASE_URL}/${VM_ID}/connect"
```

---

## 29. HTTP Status Codes

| HTTP Status | Description |
|---:|---|
| 200 | Successful request |
| 201 | Connection registration successful |
| 204 | Connection removed |
| 400 | Invalid request or duplicate registration |
| 404 | Registered connection not found |
| 409 | Operation conflict or registry capacity exceeded |
| 429 | Connection or command resource busy |
| 502 | Remote SSH operation failed |
| 503 | SSH connection unavailable |

### Example Error Response

```json
{
  "type": "about:blank",
  "title": "SSH connection unavailable",
  "status": 503,
  "detail": "SSH connection unavailable: instabox-vm-1"
}
```

### Important

A remote command returning a non-zero exit code does not
automatically produce an HTTP error.

For example:

```json
{
  "exitCode": 1,
  "success": false
}
```

This may be returned with HTTP 200 because the SSH operation
completed successfully even though the remote command failed.

Similarly, handled command timeouts may return HTTP 200
with `timedOut` set to true.

---

## 30. Application Configuration Reference

### application.properties

```properties
ssh.enabled=true
ssh.allow-insecure-host-key=false

ssh.max-connections=500

ssh.max-concurrent-connects=10

ssh.max-concurrent-commands=30

ssh.max-concurrent-commands-per-vm=3

ssh.event-history-limit=50

ssh.retry.enabled=true
ssh.retry.scan-interval-ms=5000

ssh.command.queue-timeout-ms=10000
ssh.command.max-timeout-ms=300000
ssh.command.max-output-bytes=5242880

ssh.shutdown.timeout-ms=10000
```

### Configuration Limits

| Configuration | Default |
|---|---:|
| Maximum registered connections | 500 |
| Maximum concurrent connection attempts | 10 |
| Maximum concurrent commands | 30 |
| Maximum concurrent commands per VM | 3 |
| Persistent commands per shell | 1 |
| Event history per VM | 50 |
| Reconciliation interval | 5 seconds |
| Command permit wait timeout | 10 seconds |
| Maximum command timeout | 300 seconds |
| Maximum captured output per stream | 5 MiB |
| Executor shutdown wait timeout | 10 seconds |

These are configured application limits, not benchmarked
production capacity guarantees.

---

## 31. Postman Collection Structure

```text
SSH Manager
|
+-- 01. Registration
|   +-- Register - NONE Authentication
|   +-- Register - Password Authentication
|   +-- Register - Public Key Path
|   +-- Register - Public Key Content
|   +-- Register - Keyboard Interactive
|   +-- Register Without Connecting
|   +-- Bulk Register
|
+-- 02. Connection Information
|   +-- Get All Connections
|   +-- Get Connected Connections
|   +-- Get Disconnected Connections
|   +-- Get Disabled Connections
|   +-- Get Summary
|   +-- Get Connection Details
|   +-- Get Connection Status
|   +-- Get Connection Events
|
+-- 03. Connection Lifecycle
|   +-- Connect
|   +-- Reconnect
|   +-- Disconnect
|   +-- Remove
|
+-- 04. Command Execution
|   +-- Execute Independent Command
|   +-- Execute Persistent Command
|   +-- Execute in Working Directory
|   +-- Execute Plain Text Command
|   +-- Execute Selected VMs
|   +-- Execute All VMs
|
+-- 05. Persistent Shell
|   +-- Get Shell Status
|   +-- Restart Shell
|   +-- Close Shell
|
+-- 06. System Information
|   +-- Hostname
|   +-- Uptime
|   +-- CPU Information
|   +-- Memory Information
|   +-- Disk Information
|   +-- Network Information
|   +-- Operating System Information
|
+-- 07. Docker
|   +-- List Containers
|   +-- List Images
|   +-- List Volumes
|   +-- List Networks
|   +-- Docker Information
|
+-- 08. Failure Testing
|   +-- Command Timeout
|   +-- Invalid Command
|   +-- Non-Zero Exit Code
|   +-- Standard Error Output
|   +-- Output Truncation
|   +-- Unknown VM
|   +-- Duplicate Registration
|   +-- Disabled VM
|   +-- Invalid Timeout
|
+-- 09. Stability Testing
    +-- Automatic Reconnection
    +-- Concurrent Independent Commands
    +-- Concurrent Persistent Commands
    +-- Application Shutdown
```

### Postman Environment Variables

| Variable | Example Value |
|---|---|
| baseUrl | http://localhost:8080/api/v1/ssh/vms |
| vmId | instabox-vm-1 |
| vmId2 | instabox-vm-2 |
| sshHost | ssh.instabox.sh |
| sshPort | 2222 |
| sshUsername | YOUR_SSH_USERNAME |
| sshFingerprint | YOUR_VERIFIED_FINGERPRINT |

Example Postman request URL:

```text
{{baseUrl}}/{{vmId}}/commands
```

Store real credentials using an appropriate secret store
rather than shared collection variables.

---

## 32. Application Shutdown Testing

### Test Procedure

1. Register multiple SSH connections.
2. Verify that all available VMs are connected.
3. Execute persistent commands.
4. Start several independent commands.
5. Stop the Spring Boot application using Ctrl+C.
6. Inspect application shutdown logs.
7. Verify that SSH resources are released.
8. Restart the application.
9. Verify provider-source initialization if configured.

### Expected Logs

```text
Shutting down SSH module
SSH module shutdown completed
```

### Expected Behavior

- Registry stops accepting new connections.
- Executor stops accepting new tasks.
- Managed SSH transports are detached.
- Persistent shells are closed.
- Pending executor tasks are given time to finish.
- Remaining tasks are interrupted after the configured wait.
- In-memory registry is cleared.

The current shutdown timeout applies to executor waiting.
It is not yet a strict deadline for all transport cleanup.

---

## 33. End-to-End Testing Checklist

### Registration

- [ ] NONE authentication works
- [ ] PASSWORD authentication works
- [ ] PUBLIC_KEY path authentication works
- [ ] PUBLIC_KEY content authentication works
- [ ] Encrypted private-key authentication works
- [ ] KEYBOARD_INTERACTIVE password authentication works
- [ ] Bulk registration works
- [ ] Duplicate registration is rejected
- [ ] Invalid configuration is rejected
- [ ] Disabled registration does not connect

### Host-Key Verification

- [ ] Trusted fingerprint is accepted
- [ ] Incorrect fingerprint is rejected
- [ ] Valid known_hosts verification works
- [ ] Unknown host key is rejected
- [ ] Insecure verification is disabled by default

### Connection Lifecycle

- [ ] Connect works
- [ ] Disconnect works
- [ ] Reconnect works
- [ ] Remove works
- [ ] Disabled connections do not automatically reconnect
- [ ] Removed connections do not automatically reconnect
- [ ] Unexpected transport failures are detected
- [ ] Automatic reconnection works
- [ ] Retry limits are respected
- [ ] Retry delay increases correctly

### Command Execution

- [ ] Independent execution works
- [ ] Persistent execution works
- [ ] Working-directory execution works
- [ ] Multiple commands execute correctly
- [ ] Standard output is captured
- [ ] Independent stderr is captured
- [ ] Exit codes are captured
- [ ] Non-zero exit codes are handled
- [ ] Command timeout is handled
- [ ] Output limits are enforced
- [ ] Bulk execution works
- [ ] Partial bulk failures are handled
- [ ] Plain-text execution works

### Persistent Shell

- [ ] Working directory is retained
- [ ] Environment variables are retained
- [ ] Independent execution remains isolated
- [ ] Persistent commands execute serially
- [ ] Shell restart works
- [ ] Shell close works
- [ ] Shell automatically reopens
- [ ] Shell recovers after command timeout
- [ ] Large stderr output does not block execution

### Concurrency

- [ ] Connection concurrency limit is respected
- [ ] Global command concurrency limit is respected
- [ ] Per-VM command concurrency limit is respected
- [ ] Persistent command output is not mixed
- [ ] Duplicate connection attempts are prevented
- [ ] Disconnect during connection is handled
- [ ] Remove during connection is handled
- [ ] Reconnect during command execution is handled
- [ ] Shell restart during command execution is handled

### Lifecycle

- [ ] Application starts without provider sources
- [ ] Provider sources load correctly
- [ ] Source initialization failures are isolated
- [ ] Application shutdown releases resources
- [ ] No unmanaged executor tasks remain
- [ ] No unexpected SSH sessions remain

### Security

- [ ] Credentials are excluded from responses
- [ ] Credentials are excluded from logs
- [ ] Host-key verification is enforced
- [ ] REST API authentication is enforced
- [ ] Resource-level authorization is enforced
- [ ] Outbound SSH destinations are restricted
- [ ] Private-key file paths are restricted
- [ ] Command execution permissions are enforced

---

## 34. Current Implementation Limitations

The following items require further implementation or
integration testing before production deployment.

### 34.1 Persistence

- Connections are stored in memory.
- Event history is stored in memory.
- Dynamically registered connections are lost on restart.
- Provider-specific database adapters are not yet implemented.

### 34.2 Security

- REST API authentication is not yet implemented.
- Resource-level authorization is not yet implemented.
- Outbound destination restrictions are not yet implemented.
- Server-side private-key path restrictions are not yet implemented.
- Credential encryption and secret-store integration are pending.
- Arbitrary remote commands must only be available to authorized users.

### 34.3 Persistent Shell

- Separate stderr draining is incomplete.
- Interactive PTY support is not implemented.
- Browser WebSocket terminal support is not implemented.
- Background processes may interfere with command output.
- Commands that terminate or replace the shell may invalidate
  the completion protocol.

### 34.4 Concurrency

- Manual lifecycle operations require additional atomic coordination.
- Strict end-to-end command deadlines require further work.
- Connection-attempt cancellation requires additional testing.
- Resource cleanup deadlines require further stabilization.

### 34.5 Monitoring

- Micrometer metrics are not yet implemented.
- Immediate transport disconnect callbacks are not yet integrated.
- Unexpected disconnections are detected through reconciliation.
- Permanent authentication failures are not yet classified
  separately from transient connection failures.

### 34.6 API Features

The following endpoints are not currently implemented:

- Update registered SSH configuration
- Asynchronous bulk command jobs
- Cancel running command
- Persistent command history
- Download command output
- Streaming command output
- WebSocket terminal
- SFTP file operations

These features are outside the current SSH REST API baseline.

---

## 35. Recommended Testing Order

| Phase | Test Area |
|---:|---|
| 1 | Maven compilation |
| 2 | Application startup |
| 3 | Single Instabox connection |
| 4 | Connection status |
| 5 | Independent command execution |
| 6 | Persistent command execution |
| 7 | Persistent shell lifecycle |
| 8 | Multiple VM registration |
| 9 | Bulk command execution |
| 10 | Command failure handling |
| 11 | Timeout and output limit testing |
| 12 | Concurrent command execution |
| 13 | Automatic reconnection |
| 14 | Application shutdown |
| 15 | Security hardening |
| 16 | Integration and load testing |

---

## 36. Production Readiness Criteria

The SSH module should be considered production-ready only after:

- All applicable functional tests pass.
- SSHJ integration tests pass.
- Concurrency and lifecycle race tests pass.
- Authentication and authorization are implemented.
- Credential handling is secured.
- Host-key verification is enforced.
- Command and connection timeouts are verified.
- Resource cleanup is verified.
- Load testing confirms acceptable resource consumption.
- Monitoring and operational alerts are configured.

---

## 37. Document Summary

| Item | Value |
|---|---|
| Module | SSH Manager |
| Base Package | com.kamalkavin96.backend.ssh |
| Architecture | Provider-independent modular architecture |
| API Prefix | /api/v1/ssh |
| Total REST Endpoints | 17 |
| Authentication Types | 4 |
| Host Verification Types | 3 |
| Command Execution Modes | 2 |
| SSH Library | SSHJ |
| Threading Model | Java Virtual Threads |
| Registry Storage | In-memory |
| Event History | Bounded in-memory |
| Automatic Reconnection | Scheduled reconciliation |
| Implementation Status | Functional baseline |
| Production Verification | Pending |

---

End of Document