# Oracle workspace upgrade — installation and operations

This upgrade is scoped to the Oracle module. No Instabox classes, hooks, APIs or
assets are imported or modified. Existing Oracle CRUD, lifecycle operations,
synchronization and object storage APIs are retained.

## Prerequisites

- Java 21+ (Java 25 is fine), Spring Boot, JPA, PostgreSQL, OCI SDK core, SSHJ,
  Spring WebSocket. The uploaded source does not include the build manifest:
  confirm existing dependencies; if absent add
  `com.hierynomus:sshj` (a maintained version, 0.41.1 API used),
  `org.springframework.boot:spring-boot-starter-websocket`.
- React, existing Tailwind/shadcn, RTK Query, `@xterm/xterm`, `@xterm/addon-fit`.
  If the latter dependencies are missing, install them in the frontend root:
  `npm install @xterm/xterm @xterm/addon-fit`.
- Standard Spring login integration providing HttpServletRequest principal and
  the administrator role. These new endpoints deliberately FAIL CLOSED by default.
  They are intended for an administrator who can manage all registered Oracle
  tenancies, not a multi-user delegated tenant authorization model.
- Use HTTPS/WSS in production. Configure the existing security filter chain to
  authenticate and authorize the REST paths /api/v1/oracle/workspace/**,
  /api/v1/oracle/network/**, /api/v1/oracle/volume-files/** and /ws/oracle/terminal.
  Preserve CSRF protections. Do not use permitAll or anonymous admin access.
  Use same-origin serving/proxying; WebSocket origin checks are left enabled.
  This installer does not edit unrelated application-wide security configuration.
- Set `ORACLE_WORKSPACE_ENABLED=true` after authentication is verified.
  `ORACLE_WORKSPACE_ADMIN_ROLE=ADMIN` is the default; use the application's actual
  administrator role. Spring will map these to oracle.workspace.enabled and
  oracle.workspace.admin-role. A custom application without servlet principal/roles
  must implement that integration first. Do not weaken or remove the guard.
- Run the accompanying oracle_workspace.sql through your existing migration process
  *before* starting the application to establish the foreign key. The installer
  does not execute SQL or set Hibernate ddl-auto. If a table already exists without
  its foreign key, review it and add the constraint separately.
- Keep the existing Oracle AES encryption property configured. The SSH password
  is encrypted with that service. Back up the encryption key securely.
- Linux VM must permit password authentication for the configured user; do not
  enable root/password login on public hosts merely for this feature. Use a
  low-privilege dedicated Linux account and a private network whenever possible.
  Get the SSH public host-key fingerprint from a trusted OCI console/VM session:
  `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub -E sha256`
  (select the host key algorithm negotiated with SSHJ). Pin that SHA256 value,
  not the user's key fingerprint or the OCI API fingerprint.
- Backend must reach the selected public/private VM IPv4 on the selected SSH port.
  This does not establish VCN routing or bastion connectivity automatically.
- Configure app-wide multipart limits appropriately for up to 100 MiB SFTP uploads;
  backend accepts only exclusive new files, never silently overwrites.
- OCI credentials need network-family read/inspect permissions at relevant scopes.
  Live network access may fail if OCI IAM prohibits VNIC, subnet, VCN, NSG or route reads.

## Functionality

Compute: overview/hardware/access/network/tags/raw, Terminal, Files, Ports, Metrics.
Terminal uses a password and pinned SHA256 server key, binary input/output, PTY
resize, reconnect, disconnect and fullscreen. It auto-connects when configured.
Sessions close on tab change, connection close, shutdown or 30 minutes without input.
The application has a fixed 12-connection budget and 8 terminal slots. No SSH pooling;
each SFTP operation uses a new bounded connection. Existing open terminal sessions
must be closed if credentials are removed/changed.

Files: list/grid, hidden files, text preview (1 MiB), new empty file/folder,
rename, move, copy regular files up to 100 MiB, octal permission changes, delete file or empty folder, multi-file uploads, streaming downloads.
The VM file explorer follows the Linux account's permissions.
No recursive delete, in-place text editing, archive extraction or automatic remote sudo.
An interrupted upload can leave an incomplete newly created remote file; remove it
before retrying. Uploads are not automatically overwritten.

Volume Files: select connected VM, confirm live OCI attachment in the VM's
compartment, verify consistent /dev/oracleoci/... device through lsblk/findmnt,
choose a verified mount, then browse/download read-only. Boot volume uses the
standard OCI boot-device alias where available. Unsupported devices (including
custom paths and complex mappings that cannot be proved) are rejected. No disk
formatting, mount/umount, or destructive volume operation is automated.
SFTP canonical paths and live findmnt block traversal outside the matched mount;
the account and VM administrator remain trusted (not a chroot or race-proof
filesystem sandbox).

Object storage: existing paginated native explorer (upload, download, rename,
delete, restore, virtual folders), now with list/grid, drag/drop, batch deletion,
metadata, batch progress. Original public access/bucket settings preserved.
No automatic public access, PAR creation or multipart transfer engine added.

Network: tenancy / compartment grouped host topology from synchronized primary
subnet inventory, plus live selected-host interfaces, VCN and CIDR, route targets,
security-list and NSG rules, direction/protocol/source and port ranges.
MySQL endpoints shown from inventory. Not a full discovery of empty VCNs,
all secondary IPs, every gateway resource, or an actual reachability trace.
Network graph nodes/edges represent grouping; rules do not guarantee
connectivity. Permissions are fetched on demand, not on periodic polling.
Ports: SSH ss listener output + applicable OCI rules; public exposure is
a potential indicator only. HTTP/HTTPS links are suggestions/manual selection.
No arbitrary remote port scanning is performed.
Metrics: SSH snapshot of uptime/load, memory and mounted filesystem capacity.
Monitoring: synchronized inventory instead of the hard-coded HTTP iframe;
VITE_ORACLE_MONITORING_URL can point to an optional external monitoring page.

## Test checklist before production deployment

1. Run the installer with --dry-run; verify paths. Commit current source first.
2. Apply the migration to a staging database. Start secured backend with workspace
   disabled, confirm 403 for unauthenticated and non-admin calls. Enable for admin.
3. Compile backend, run existing unit/integration tests, npm run build.
4. Check all Oracle navigation sections, lifecycle controls and object operations.
5. Verify wrong host key, wrong password, no SSH configuration, stopped instance,
   unavailable private IP, session auto-close, resize and reconnect.
6. Validate SFTP upload/download, rename and delete, same-name conflict, symlinks,
   failed upload, 100 MiB limit, path errors and parallel sessions.
7. Verify volume attachment to wrong VM is rejected, unmounted volume shows no mounts,
   nested foreign mounts cannot be browsed, and write operations are unavailable.
8. Compare OCI networking against console VNICs, security lists, NSGs and routing;
   verify host firewall and service reachability independently.
9. Verify credential encryption in DB, no password response/log, and DB FK cleanup.

## Verification status

Installer and source-layout consistency can be tested against the provided source
archives. The full manifests, security setup and OCI account/VM are not present.
A full Java/TypeScript build and live integration tests are required on your project.
No production-readiness certification is claimed.
