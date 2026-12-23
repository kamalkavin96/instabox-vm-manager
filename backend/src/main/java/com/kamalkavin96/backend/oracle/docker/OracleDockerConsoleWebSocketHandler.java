package com.kamalkavin96.backend.oracle.docker;

import com.kamalkavin96.backend.oracle.workspace.OracleSshService;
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
public class OracleDockerConsoleWebSocketHandler extends TextWebSocketHandler {
    private static final String CLI = OracleDockerCommands.DOCKER;
    private static final Set<String> MODES = Set.of("logs", "auto", "bash", "sh");
    private static final Set<Integer> TAILS = Set.of(0, 100, 200, 500, 1000);
    private final OracleSshService ssh;
    private final ObjectMapper mapper;
    private final Map<String, Console> consoles = new ConcurrentHashMap<>();
    private final Semaphore capacity = new Semaphore(4, true);
    private final ExecutorService workers = Executors.newVirtualThreadPerTaskExecutor();
    private final java.util.concurrent.ScheduledExecutorService timer=Executors.newSingleThreadScheduledExecutor();
    private final AtomicBoolean stopping = new AtomicBoolean();

    private record Target(OracleDockerTarget machine, String container, String mode, int tail, boolean timestamps) {
        boolean logs() { return mode.equals("logs"); }
        String command(String shell) {
            return logs()
                    ? CLI + "logs --follow --tail " + tail + (timestamps ? " --timestamps" : "") + " -- " + container
                    : CLI + "exec -it -- " + container + " /bin/" + shell;
        }
    }

    private static final class Console {
        final ConcurrentWebSocketSessionDecorator socket;
        final Target target;
        volatile Session.Command command;
        private OracleSshService.Lease lease;
        private Session channel;
        private boolean stopped;
        Console(WebSocketSession socket, Target target) {
            this.socket = new ConcurrentWebSocketSessionDecorator(socket, 10000, 512 * 1024);
            this.target = target;
        }
        synchronized boolean attach(OracleSshService.Lease opened) {
            if (stopped) return false;
            lease = opened;
            return true;
        }
        synchronized boolean active() { return !stopped && socket.isOpen(); }
        synchronized boolean attachChannel(Session opened) {
            if (stopped) return false;
            channel=opened;return true;
        }
        void stop() {
            Session opened;
            OracleSshService.Lease connection;
            synchronized (this) {
                stopped=true;opened=channel;connection=lease;
                channel=null;lease=null;command=null;
            }
            // Close the dedicated transport to unblock pending reads and writes.
            if(connection!=null)connection.close();
            if(opened!=null)try{opened.close();}catch(IOException ignored){}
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
        var attrs=socket.getAttributes();
        String tenancy=(String)attrs.get("tenancy"),instance=(String)attrs.get("instance");
        String container=(String)attrs.get("container"),mode=(String)attrs.get("mode");
        if(tenancy==null||instance==null||container==null||!container.matches("[a-f0-9]{64}")||mode==null||!MODES.contains(mode))throw new IllegalArgumentException();
        int tail=attrs.get("tail")==null?200:Integer.parseInt((String)attrs.get("tail"));
        if(!TAILS.contains(tail))throw new IllegalArgumentException();
        return new Target(new OracleDockerTarget(tenancy,instance),container,mode,tail,!"false".equals(attrs.get("timestamps")));
    }

    private void run(Console c) {
        Future<?> stderr = null;
        CloseStatus close = CloseStatus.NORMAL;
        java.util.concurrent.ScheduledFuture<?> expiry=null;
        try {
            expiry=timer.schedule(()->disconnect(c.socket,CloseStatus.NORMAL),1,TimeUnit.HOURS);
            if (!c.active()) return;
            var lease=ssh.connect(c.target.machine().tenancyId(),c.target.machine().instanceId());
            if(!c.attach(lease)){lease.close();return;}
            String shell=c.target.mode();
            if ("auto".equals(shell)) {
                // Use the same verified SSH connection; resolve the shell before
                // reporting CONNECTED or accepting any interactive input.
                try (Session probe=lease.ssh().startSession()) {
                    var check=probe.exec(OracleDockerCommands.shellProbe(c.target.container()));
                    check.join(20, TimeUnit.SECONDS);
                    if(!c.active())return;
                    Integer code=check.getExitStatus();
                    if(Integer.valueOf(0).equals(code))shell="bash";
                    else if(Integer.valueOf(10).equals(code))shell="sh";
                    else {
                        fail(c,code==null?"Shell detection timed out. Reconnect or select a shell manually."
                            :"Neither /bin/bash nor /bin/sh could be started. Check that the container is running, has a shell, and Docker exec is permitted.");
                        return;
                    }
                }
            }
            if(!c.active())return;
            lease.ssh().setTimeout(0);
            Session opened=lease.ssh().startSession();
            if(!c.attachChannel(opened)){opened.close();return;}
            if (!c.target.logs()) opened.allocatePTY("xterm-256color", 120, 40, 0, 0, Map.of());
            var command = opened.exec(c.target.command(shell));
            if (!c.active()) return;
            c.command = command;
            send(c, c.target.logs()?Map.of("type", "CONNECTED"):Map.of("type", "CONNECTED", "shell", shell));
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
            if(expiry!=null)expiry.cancel(false);
            consoles.remove(c.socket.getId(), c);
            c.stop();
            if (stderr != null) stderr.cancel(true);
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
        timer.shutdownNow();workers.shutdownNow();
    }
}
