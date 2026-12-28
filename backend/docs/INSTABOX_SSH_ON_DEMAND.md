# Instabox SSH: operation-scoped connections

Instabox database configuration remains authoritative. The application registers
metadata only at startup, automatically resolves current configuration for one VM
on demand, and refreshes the fleet registry on explicit SSH list/bulk requests.
Committed SSH credential changes or revocations invalidate any managed transport immediately;
queued operations cannot reuse retired connection metadata. No scheduled Instabox SSH
reconciliation, reconnection, health probes or Docker
inventory sync remains. Legacy instabox.ssh.reconcile-interval-ms and
instabox.docker.sync.* settings are ignored. Other SSH providers retain their
existing lifecycle. The global scheduler enumerates only persistent providers;
the legacy SFTP reaper is local memory maintenance.

## Lifecycle

A request acquires a reference to an authenticated SSH transport. Concurrent
operations against the same VM can share it using independent channels; the
final lease closes the transport immediately. A compound Docker inventory sync
or mutation keeps one lease across all calls. There is no automatic retry of
mutations on connection failure. Per-VM command limits and global command/
handshake limits remain in force; ssh.max-active-on-demand-sessions defaults
to 30 and bounds concurrently active managed Instabox transports. Independently
configured SFTP connections use their own existing channel/transfer capacity;
all Instabox SFTP channels and dedicated transports close at last use.
Known-host verification and credential handling are unchanged. Existing
ssh.max-connections (500 by default) still bounds the metadata registry; set it
to cover the number of configured VMs if your fleet is larger.

Native VM terminal panes already create one OpenSSH PTY only when opened;
closing/disconnecting a pane terminates that process. Docker console and log
WebSockets own a lease for the lifetime of the stream. Resource usage while
a terminal, log stream, transfer or explicit live metrics collection is active
is intentional. Docker live metrics now start paused; Refresh samples once
and Start live opts into periodic sampling until stopped/unmounted.

## HTTP behavior

GET /api/v1/ssh/vms/{vmId}/status is metadata only and never tests the
network. onDemand=true indicates operation-scoped connection management.
availableForRequest=true means configured and enabled, **not proof of VM
reachability**. connected=true indicates a currently live transport. Idle
Instabox VMs are DISCONNECTED (normal). POST .../connect or .../reconnect
authenticates on request and releases the lease, so connected may be false
in the successful response; connectedAt records the last successful handshake.
POST .../disconnect disables managed SSH operations until explicitly enabled
again (in-memory state, as before); it closes any active managed transport.
Distinct SFTP credentials and native OpenSSH terminals are separate connection
paths, retaining their existing permissions. Deleted DB configuration is not
reused for new requests. Persistent-shell execution remains disabled for
Instabox; interactive terminals and Docker exec use their existing channels.

Docker fleet inventory, counts and sync status are cached database snapshots.
Click Sync to actually open SSH and update inventory, or perform a mutation
(which also syncs afterwards). Refresh only reloads the stored snapshot.
OFFLINE reflects an attempted connection failure, BUSY reflects capacity,
FAILED reflects a sync error. A failed sync retains the last successful inventory.

## Verification on the deployment machine (JDK 25 + Maven)

1. Run the installer with --verify --build and restart Spring Boot.
2. Leave the application idle for at least 2 minutes. No Instabox SSH
   connections, repeated authentication errors, or Docker syncs should occur.
3. Request a single sync, then fleet sync. Check results and confirm SSH
   transport is closed when each operation finishes.
4. Inspect/start/stop/restart a container; test images, networks, volumes,
   binary workspace upload/download/editor, and SFTP CRUD/upload/download.
5. Open live container logs and a Docker shell, use both, then close each;
   the connection closes only after the last active operation. Test the
   native terminal and multi-terminal workspace as well.
6. Start live dashboard sampling, stop it, wait longer than the selected
   interval; no new metric request should be made. Refresh once.
7. Test an unreachable VM, invalid host key, interrupted download, browser
   disconnect, disabled connection, and reconnect on demand. No retry loop.
8. Update a VM SSH configuration and sync without restarting. New requests
   use the current configuration. Delete it and verify subsequent requests fail.
9. Run from a cold application restart and check previously saved inventory.
10. Use a thread dump or server TCP connection inspection at idle to confirm
    zero Instabox SSH transport/keepalive threads and no PTY child processes
    when all user terminals are closed.

No database migration, authentication, API-key scope, or public hosting
configuration change is included.
