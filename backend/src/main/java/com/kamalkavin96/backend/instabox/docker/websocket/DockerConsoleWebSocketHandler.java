package com.kamalkavin96.backend.instabox.docker.websocket;

import com.kamalkavin96.backend.ssh.session.SshSessionLease;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;
import com.kamalkavin96.backend.ssh.util.SshResourceUtils;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.schmizz.sshj.connection.channel.direct.Session;
import net.schmizz.sshj.connection.channel.direct.SessionChannel;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;
import tools.jackson.databind.ObjectMapper;

import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Future;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

@Component
@RequiredArgsConstructor
@Slf4j
public class DockerConsoleWebSocketHandler extends TextWebSocketHandler {
    private static final String CLI = "sudo -n docker --host unix:///var/run/docker.sock ";
    private static final Set<String> MODES = Set.of("logs", "bash", "sh");
    private static final Set<Integer> TAILS = Set.of(0, 100, 200, 500, 1000);
    private final SshSessionManager ssh;
    private final ObjectMapper mapper;
    private final Map<String, Console> consoles = new ConcurrentHashMap<>();
    private final Semaphore capacity = new Semaphore(32, true);
    private final ExecutorService workers = Executors.newVirtualThreadPerTaskExecutor();
    private final AtomicBoolean stopping = new AtomicBoolean();

    private record Target(String machine, String container, String mode, int tail, boolean timestamps) {
        boolean logs() { return mode.equals("logs"); }
        String command() {
            return logs()
                    ? CLI + "logs --follow --tail " + tail + (timestamps ? " --timestamps" : "") + " -- " + container
                    : CLI + "exec -it -- " + container + " /bin/" + mode;
        }
    }

    private static final class Console {
        final ConcurrentWebSocketSessionDecorator socket;
        final Target target;
        volatile Session.Command command;
        private Session channel;
        private SshSessionLease lease;
        private boolean stopped;
        Console(WebSocketSession socket, Target target) {
            this.socket = new ConcurrentWebSocketSessionDecorator(socket, 10000, 512 * 1024);
            this.target = target;
        }
        synchronized boolean attachLease(SshSessionLease opened) {
            if (stopped) return false;
            lease = opened;
            return true;
        }
        synchronized boolean attach(Session opened) {
            if (stopped) return false;
            channel = opened;
            return true;
        }
        synchronized boolean active() { return !stopped && socket.isOpen(); }
        void stop() {
            Session opened;
            SshSessionLease held;
            synchronized (this) {
                stopped = true;
                opened = channel;
                channel = null;
                held = lease;
                lease = null;
                command = null;
            }
            SshResourceUtils.closeQuietly(opened);
            SshResourceUtils.closeQuietly(held);
        }
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession socket) {
        socket.setTextMessageSizeLimit(65536);
        Target target;
        try {
            target = parse(socket);
        } catch (RuntimeException e) {
            reject(socket, "Invalid Docker console target.", CloseStatus.BAD_DATA);
            return;
        }
        if (stopping.get() || !capacity.tryAcquire()) {
            reject(socket, "Docker console capacity reached. Close another console and retry.", CloseStatus.POLICY_VIOLATION);
            return;
        }
        var console = new Console(socket, target);
        consoles.put(socket.getId(), console);
        try {
            workers.submit(() -> run(console));
        } catch (RuntimeException e) {
            consoles.remove(socket.getId(), console);
            capacity.release();
            reject(socket, "Docker console unavailable.", CloseStatus.SERVER_ERROR);
        }
    }

    private Target parse(WebSocketSession socket) {
        var uri = socket.getUri();
        if (uri == null) throw new IllegalArgumentException();
        String[] parts = uri.getPath().split("/");
        int n = parts.length;
        if (n < 6 || !parts[n-4].equals("docker")) throw new IllegalArgumentException();
        String machine = parts[n-3], container = parts[n-2], mode = parts[n-1];
        if (!machine.matches("m_[a-z2-7]{26}") || !container.matches("[a-f0-9]{64}") || !MODES.contains(mode)) {
            throw new IllegalArgumentException();
        }
        var query = UriComponentsBuilder.fromUri(uri).build().getQueryParams();
        int tail = query.getFirst("tail") == null ? 200 : Integer.parseInt(query.getFirst("tail"));
        if (!TAILS.contains(tail)) throw new IllegalArgumentException();
        boolean timestamps = !"false".equals(query.getFirst("timestamps"));
        return new Target(machine, container, mode, tail, timestamps);
    }

    private void run(Console c) {
        Semaphore permit = null;
        boolean acquired = false;
        Future<?> stderr = null;
        CloseStatus close = CloseStatus.NORMAL;
        try {
            if (!c.active()) return;
            var connection = ssh.requireInstabox(c.target.machine());
            permit = connection.commandPermits();
            acquired = permit.tryAcquire(2, TimeUnit.SECONDS);
            if (!acquired) {
                fail(c, "This VM is busy. Retry after another SSH operation finishes.");
                return;
            }
            if (!c.active()) return;
            var lease = ssh.acquireInstabox(connection);
            if (!c.attachLease(lease)) { lease.close(); return; }
            Session opened = lease.session().openChannel();
            if (!c.attach(opened)) {
                SshResourceUtils.closeQuietly(opened);
                return;
            }
            if (!c.target.logs()) opened.allocatePTY("xterm-256color", 120, 40, 0, 0, Map.of());
            var command = opened.exec(c.target.command());
            if (!c.active()) return;
            c.command = command;
            send(c, Map.of("type", "CONNECTED"));
            // Both streams must be drained concurrently. For a PTY stderr is normally merged,
            // but draining it also handles SSH/gateway diagnostics.
            stderr = workers.submit(() -> {
                try { pump(c, command.getErrorStream(), "stderr"); }
                catch (Exception e) {
                    if (c.active()) {
                        fail(c, "Container error stream interrupted.");
                        c.stop();
                    }
                }
            });
            pump(c, command.getInputStream(), "stdout");
            stderr.get(10, TimeUnit.SECONDS);
            command.join(5, TimeUnit.SECONDS);
            if (c.active()) {
                Integer exit = command.getExitStatus();
                send(c, Map.of("type", "EXIT", "code", exit == null ? -1 : exit));
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            if (c.active()) {
                log.debug("Docker console ended: machine={}, mode={}, reason={}",
                        c.target.machine(), c.target.mode(), e.getClass().getSimpleName());
                fail(c, "Docker console connection ended. Check the container, Docker CLI, and SSH connection.");
                close = CloseStatus.SERVER_ERROR;
            }
        } finally {
            consoles.remove(c.socket.getId(), c);
            c.stop();
            if (stderr != null) stderr.cancel(true);
            if (acquired) permit.release();
            capacity.release();
            close(c.socket, close);
        }
    }

    private void pump(Console c, InputStream stream, String source) throws Exception {
        try (var reader = new InputStreamReader(stream, StandardCharsets.UTF_8)) {
            char[] buffer = new char[4096];
            int count;
            while (c.active() && (count = reader.read(buffer)) != -1) {
                if (count > 0) send(c, Map.of("type", "OUTPUT", "stream", source, "data", new String(buffer, 0, count)));
            }
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession socket, TextMessage message) {
        Console c = consoles.get(socket.getId());
        if (c == null || !c.active()) return;
        try {
            var node = mapper.readTree(message.getPayload());
            String type = node.path("type").asText("");
            if ("PING".equals(type)) {
                send(c, Map.of("type", "PONG"));
                return;
            }
            if ("DISCONNECT".equals(type)) {
                disconnect(socket, CloseStatus.NORMAL);
                return;
            }
            // A read-only log socket must never write input to the command.
            Session.Command cmd = c.command;
            if (c.target.logs() || cmd == null) return;
            switch (type) {
                case "INPUT" -> {
                    String data = node.path("data").asText("");
                    byte[] bytes = data.getBytes(StandardCharsets.UTF_8);
                    if (bytes.length > 16384) throw new IllegalArgumentException("Input too large");
                    var out = cmd.getOutputStream();
                    synchronized (out) { out.write(bytes); out.flush(); }
                }
                case "RESIZE" -> {
                    int cols = node.path("cols").asInt(120);
                    int rows = node.path("rows").asInt(40);
                    // SSHJ 0.40 SessionChannel implements both Command and Shell APIs.
                    if (cols >= 2 && cols <= 1000 && rows >= 2 && rows <= 1000
                            && cmd instanceof SessionChannel channel) {
                        channel.changeWindowDimensions(cols, rows, 0, 0);
                    }
                }
                default -> { }
            }
        } catch (Exception e) {
            fail(c, "Console input or resize failed. Reconnect if needed.");
        }
    }

    private void send(Console c, Map<String, ?> value) throws IOException {
        if (c.active()) c.socket.sendMessage(new TextMessage(mapper.writeValueAsString(value)));
    }

    private void fail(Console c, String message) {
        try { send(c, Map.of("type", "ERROR", "data", message)); }
        catch (Exception ignored) { }
    }

    private void reject(WebSocketSession socket, String message, CloseStatus reason) {
        try { socket.sendMessage(new TextMessage(mapper.writeValueAsString(Map.of("type", "ERROR", "data", message)))); }
        catch (Exception ignored) { }
        finally { close(socket, reason); }
    }

    private static void close(WebSocketSession socket, CloseStatus reason) {
        try { if (socket.isOpen()) socket.close(reason); } catch (Exception ignored) { }
    }

    private void disconnect(WebSocketSession socket, CloseStatus reason) {
        Console c = consoles.remove(socket.getId());
        if (c != null) {
            close(c.socket, reason);
            c.stop();
        } else close(socket, reason);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession socket, CloseStatus status) {
        disconnect(socket, status);
    }

    @Override
    public void handleTransportError(WebSocketSession socket, Throwable error) {
        disconnect(socket, CloseStatus.SERVER_ERROR);
    }

    @PreDestroy
    public void shutdown() {
        stopping.set(true);
        consoles.values().forEach(c -> disconnect(c.socket, CloseStatus.GOING_AWAY));
        workers.shutdownNow();
    }
}
