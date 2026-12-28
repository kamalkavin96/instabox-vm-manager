# Instabox Docker container terminal: root access

Open Instabox → Docker → Containers → Terminal. It automatically opens
/bin/bash as the container default user. To switch user or shell, disconnect
first, select /bin/bash or /bin/sh and Container default or Root (UID 0),
then click Connect. Root is never automatically selected or connected.

Root Bash runs:
```sh
sudo -n docker --host unix:///var/run/docker.sock exec -it --env TERM=xterm-256color --env COLORTERM=truecolor --user 0:0 -- <full-container-id> /bin/bash
```
Root SH uses /bin/sh. Default-user modes omit --user. All interactive
shell modes share the dark SSH workspace palette (including all 16 ANSI
colors) and advertise TERM=xterm-256color/COLORTERM=truecolor for the exec
process only. Docker logs remain unchanged. A shell or tool that emits plain
text will still display plain text; its own shell profile or NO_COLOR policy
is not modified. This does not change the stored container environment. Root mode uses numeric
UID/GID 0, does not require sudo inside the image, and never adds --privileged
or changes the configured user of the container. Verify with `id -u` (expect
0). Some minimal images have no Bash; select SH in that case. A distroless
image may have neither shell. A container must be running.

The existing owner-only, origin-checked, session-authenticated WebSocket guard
remains unchanged; no API-key or unauthenticated socket access is added.
Container root is not host root, but containers with host mounts, access to the
Docker socket, or existing elevated privileges may affect the host. Use root
only when needed. No command input or credentials are added to logs.

URL modes: bash, sh, root-bash, root-sh, logs. The backend uses fixed mode
allowlisting and validates full VM and container IDs before command construction.
The UI checks the root-mode acknowledgement and displays nonzero exit statuses.

On-demand SSH mode (when installed) is preserved: lease acquisition on Connect,
release on Disconnect/close, no automatic reconnect. The installer also supports
the known pre-on-demand handler for users who have not yet installed that update;
it preserves that version's existing connection lifecycle.

Verify using --verify --build with JDK 25, Maven and frontend dependencies.
Run DockerConsoleTargetTest. In a running non-root container, connect as default
user and run id -u; disconnect; connect with root Bash and run id -u (0).
Repeat with SH, disconnect and check SSH transport cleanup. Open live logs,
verify read-only behavior and that they never use root exec. Try an invalid
container or an image without Bash to verify errors are shown without retry.
