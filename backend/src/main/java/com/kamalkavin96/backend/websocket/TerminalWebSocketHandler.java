package com.kamalkavin96.backend.websocket;

import com.kamalkavin96.backend.instabox.entity.InstaBoxSshConfigEntity;
import com.kamalkavin96.backend.instabox.repository.InstaBoxSshConfigRepository;
import com.kamalkavin96.backend.instabox.terminal.PtyOutputExecutor;
import com.pty4j.PtyProcess;
import com.pty4j.PtyProcessBuilder;
import com.pty4j.WinSize;

import jakarta.annotation.PreDestroy;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.nio.file.attribute.PosixFilePermissions;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
@Slf4j
@RequiredArgsConstructor
public class TerminalWebSocketHandler extends TextWebSocketHandler {
    private static final int DEFAULT_COLS = 120;
    private static final int DEFAULT_ROWS = 40;
    private static final int DEFAULT_SSH_PORT = 2222;
    private static final int BUFFER_SIZE = 4096;
    private static final int MAX_TERMINAL_SIZE = 1000;
    private static final String TERMINAL_TYPE = "xterm-256color";

    private record SessionProcess(

            PtyProcess process,
            Path tempKey
        ) {}

    private final InstaBoxSshConfigRepository sshConfigRepository;
    private final ObjectMapper objectMapper;
    private final Map<String, SessionProcess> sessions = new ConcurrentHashMap<>();
    private final PtyOutputExecutor ioPool;

    // =========================================================
    // CONNECTION ESTABLISHED
    // =========================================================
    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String machineId = extractMachineId(session.getUri());
        if (!StringUtils.hasText(machineId)) {
            sendError(session, "Invalid machine ID");
            session.close(CloseStatus.BAD_DATA);
            return;
        }
        InstaBoxSshConfigEntity cfg = sshConfigRepository.findByMachineId(machineId).orElse(null);
        if (cfg == null || !StringUtils.hasText(cfg.getHost()) || !StringUtils.hasText(cfg.getUsername())) {
            sendError(session, "InstaBox SSH config not found for machine.");
            session.close(CloseStatus.BAD_DATA);
            return;
        }
        Path tempKey = null;
        PtyProcess process = null;
        try {
            List<String> command = new ArrayList<>();
            command.add("ssh");
            // Force remote pseudo-terminal allocation
            command.add("-tt");
            command.add("-p");
            command.add(String.valueOf(cfg.getPort() != null ? cfg.getPort() : DEFAULT_SSH_PORT));
            addSshOption(command, "StrictHostKeyChecking=accept-new");
            addSshOption(command, "ConnectTimeout=15");
            addSshOption(command, "ControlMaster=no");
            addSshOption(command, "ControlPath=none");
            addSshOption(command, "ServerAliveInterval=30");
            addSshOption(command, "ServerAliveCountMax=3");
            // SSH private key
            if (StringUtils.hasText(cfg.getSecretKeyCiphertext())) {
                tempKey = createTemporaryKey(cfg.getSecretKeyCiphertext());
                command.add("-i");
                command.add(tempKey.toAbsolutePath().toString());
                addSshOption(command, "IdentitiesOnly=yes");
            }
            // End SSH command options
            command.add("--");
            command.add(cfg.getUsername().trim() + "@" + cfg.getHost().trim());
            // Terminal environment
            Map<String, String> environment = new HashMap<>(System.getenv());
            environment.put("TERM", TERMINAL_TYPE);
            environment.put("COLORTERM", "truecolor");
            // Start a real pseudo-terminal
            process =
                    new PtyProcessBuilder()
                            .setCommand(command.toArray(new String[0]))
                            .setEnvironment(environment)
                            .setInitialColumns(DEFAULT_COLS)
                            .setInitialRows(DEFAULT_ROWS)
                            .setRedirectErrorStream(true)
                            .start();
            // Initialize terminal dimensions
            process.setWinSize(new WinSize(DEFAULT_COLS, DEFAULT_ROWS));
            SessionProcess sessionProcess = new SessionProcess(process, tempKey);
            sessions.put(session.getId(), sessionProcess);
            if (!session.isOpen()) {
                cleanupSession(session.getId());
                return;
            }
            InputStream inputStream = process.getInputStream();
            // Do not acknowledge the terminal until its dedicated reader actually runs.
            ioPool.submit(() -> startOutputReader(session, machineId, inputStream));
        } catch (Exception e) {
            log.error("Failed to start terminal session. machineId={}", machineId, e);
            if (!cleanupSession(session.getId())) closePty(process);
            deleteTemporaryKey(tempKey);
            boolean readersBusy = e instanceof java.util.concurrent.RejectedExecutionException;
            try {
                sendError(session, readersBusy
                        ? "SSH output reader capacity reached. Close unused terminals or increase APP_MAX_WEBSOCKETS."
                        : "Failed to start SSH terminal");
            } finally {
                closeSession(session, readersBusy
                        ? new CloseStatus(1013, "SSH output reader capacity reached")
                        : CloseStatus.SERVER_ERROR);
            }
        }
    }

    // =========================================================
    // HANDLE WEBSOCKET MESSAGES
    // =========================================================
    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        SessionProcess sp = sessions.get(session.getId());
        if (sp == null || !sp.process().isAlive()) {
            return;
        }
        try {
            JsonNode node = objectMapper.readTree(message.getPayload());
            String type = node.path("type").asText("");
            switch (type) {
                case "INPUT" -> handleInput(sp, node);
                case "RESIZE" -> handleResize(sp, node);
                case "PING" -> sendMessage(session, Map.of("type", "PONG"));
                case "DISCONNECT" -> {
                    cleanupSession(session.getId());
                    closeSession(session, CloseStatus.NORMAL);
                }
                default -> log.debug("Unsupported terminal message type: {}", type);
            }
        } catch (Exception e) {
            log.warn("Terminal message processing failed. sessionId={}", session.getId(), e);
            sendError(session, "Terminal operation failed");
        }
    }

    // =========================================================
    // TERMINAL INPUT
    // =========================================================
    private void handleInput(SessionProcess sp, JsonNode node) throws Exception {
        String data = node.path("data").asText("");
        if (data.isEmpty()) {
            return;
        }
        OutputStream outputStream = sp.process().getOutputStream();
        synchronized (outputStream) {
            outputStream.write(data.getBytes(StandardCharsets.UTF_8));
            outputStream.flush();
        }
    }

    // =========================================================
    // TERMINAL RESIZE
    // =========================================================
    private void handleResize(SessionProcess sp, JsonNode node) {
        int cols = node.path("cols").asInt(DEFAULT_COLS);
        int rows = node.path("rows").asInt(DEFAULT_ROWS);
        if (cols < 1 || rows < 1 || cols > MAX_TERMINAL_SIZE || rows > MAX_TERMINAL_SIZE) {
            return;
        }
        sp.process().setWinSize(new WinSize(cols, rows));
        log.debug("Terminal resized. cols={}, rows={}", cols, rows);
    }

    // =========================================================
    // STREAM TERMINAL OUTPUT
    // =========================================================
    /** Invoked on a dedicated platform thread, never a virtual carrier. */
    private void startOutputReader(WebSocketSession session, String machineId, InputStream inputStream) {
        if (!session.isOpen() || !sessions.containsKey(session.getId())) {
            cleanupSession(session.getId());
            return;
        }
        try {
            sendMessage(session, Map.of(
                    "type", "CONNECTED",
                    "machineId", machineId,
                    "cols", DEFAULT_COLS,
                    "rows", DEFAULT_ROWS));
            log.info("Terminal output reader started. sessionId={}, machineId={}, reader={}, activeReaders={}",
                    session.getId(), machineId, Thread.currentThread().getName(), ioPool.activeReaders());
        } catch (Exception e) {
            log.warn("Terminal output acknowledgement failed. sessionId={}", session.getId());
            cleanupSession(session.getId());
            closeSession(session, CloseStatus.SERVER_ERROR);
            return;
        }
        streamOutput(session, inputStream);
    }

    private void streamOutput(WebSocketSession session, InputStream inputStream) {
        char[] buffer = new char[BUFFER_SIZE];
        try (InputStreamReader reader = new InputStreamReader(inputStream, StandardCharsets.UTF_8)) {
            int read;
            while ((read = reader.read(buffer)) != -1) {
                if (!session.isOpen()) {
                    break;
                }
                String chunk = new String(buffer, 0, read);
                sendMessage(session, Map.of("type", "OUTPUT", "data", chunk));
            }
        } catch (Exception e) {
            if (session.isOpen()) {
                log.debug("Terminal output stream ended. sessionId={}", session.getId(), e);
            }
        } finally {
            CloseStatus exitStatus = terminalExitStatus(session);
            cleanupSession(session.getId());
            closeSession(session, exitStatus);
        }
    }

    /** Preserve SSH exit diagnostics instead of reporting an unsuccessful
     * process as a normal terminal disconnect. Do not wait indefinitely. */
    private CloseStatus terminalExitStatus(WebSocketSession session) {
        SessionProcess current = sessions.get(session.getId());
        if (current == null || !session.isOpen()) return CloseStatus.NORMAL;
        try {
            if (current.process().waitFor(500, java.util.concurrent.TimeUnit.MILLISECONDS)) {
                int exit = current.process().exitValue();
                if (exit != 0) {
                    return new CloseStatus(1011, "SSH process exited with status " + exit);
                }
            }
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            return CloseStatus.SERVER_ERROR;
        } catch (RuntimeException ignored) {
            return CloseStatus.SERVER_ERROR;
        }
        return CloseStatus.NORMAL;
    }

    // =========================================================
    // SEND WEBSOCKET MESSAGE
    // =========================================================
    private void sendMessage(WebSocketSession session, Map<String, ?> message) throws Exception {
        String payload = objectMapper.writeValueAsString(message);
        synchronized (session) {
            if (session.isOpen()) {
                session.sendMessage(new TextMessage(payload));
            }
        }
    }

    private void sendError(WebSocketSession session, String error) throws Exception {
        sendMessage(session, Map.of("type", "ERROR", "data", error));
    }

    // =========================================================
    // SSH OPTIONS
    // =========================================================
    private void addSshOption(List<String> command, String option) {
        command.add("-o");
        command.add(option);
    }

    // =========================================================
    // TEMPORARY SSH KEY
    // =========================================================
    private Path createTemporaryKey(String privateKey) throws Exception {
        Path tempKey =
                Files.createTempFile(
                        "ib_term_key_",
                        ".pem",
                        PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rw-------")));
        try {
            String normalizedKey = privateKey.replace("\\n", "\n").replace("\r\n", "\n").strip();
            Files.writeString(
                    tempKey, normalizedKey + "\n", StandardCharsets.UTF_8, StandardOpenOption.TRUNCATE_EXISTING);
            return tempKey;
        } catch (Exception e) {
            deleteTemporaryKey(tempKey);
            throw e;
        }
    }

    private void deleteTemporaryKey(Path tempKey) {
        if (tempKey == null) {
            return;
        }
        try {
            Files.deleteIfExists(tempKey);
        } catch (Exception e) {
            log.warn("Failed to delete temporary SSH key", e);
        }
    }

    // =========================================================
    // CONNECTION CLOSED
    // =========================================================
    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        cleanupSession(session.getId());
        log.info("Terminal disconnected. sessionId={}, status={}", session.getId(), status);
    }

    // =========================================================
    // TRANSPORT ERROR
    // =========================================================
    @Override
    public void handleTransportError(WebSocketSession session, Throwable exception) {
        log.warn("Terminal transport error. sessionId={}", session.getId(), exception);
        cleanupSession(session.getId());
        closeSession(session, CloseStatus.SERVER_ERROR);
    }

    // =========================================================
    // CLOSE WEBSOCKET
    // =========================================================
    private void closeSession(WebSocketSession session, CloseStatus status) {
        try {
            synchronized (session) {
                if (session.isOpen()) {
                    session.close(status);
                }
            }
        } catch (Exception e) {
            log.debug("WebSocket close failed", e);
        }
    }

    // =========================================================
    // SESSION CLEANUP
    // =========================================================
    private boolean cleanupSession(String sessionId) {
        SessionProcess sp = sessions.remove(sessionId);
        if (sp == null) return false;
        try {
            closePty(sp.process());
        } finally {
            deleteTemporaryKey(sp.tempKey());
        }
        log.debug("Terminal resources cleaned. sessionId={}", sessionId);
        return true;
    }

    /** Terminate the child and close its PTY streams even after a natural exit,
     * so native reads and their platform threads are not left behind. */
    private void closePty(PtyProcess process) {
        if (process == null) return;
        try {
            if (process.isAlive()) process.destroyForcibly();
            else process.destroy();
        } catch (RuntimeException e) {
            log.debug("PTY process cleanup failed", e);
        }
        try { process.getInputStream().close(); }
        catch (Exception e) { log.debug("PTY input cleanup failed", e); }
        try { process.getOutputStream().close(); }
        catch (Exception e) { log.debug("PTY output cleanup failed", e); }
        try { process.getErrorStream().close(); }
        catch (Exception e) { log.debug("PTY error cleanup failed", e); }
    }

    // =========================================================
    // EXTRACT MACHINE ID
    // =========================================================
    private String extractMachineId(URI uri) {
        if (uri == null || uri.getPath() == null) {
            return "";
        }
        String[] parts = uri.getPath().split("/");
        for (int i = 0; i < parts.length - 1; i++) {
            if ("machines".equals(parts[i])) {
                return parts[i + 1];
            }
        }
        return "";
    }

    // =========================================================
    // APPLICATION SHUTDOWN
    // =========================================================
    @PreDestroy
    public void shutdown() {
        log.info("Shutting down terminal sessions. activeSessions={}", sessions.size());
        sessions.keySet().forEach(this::cleanupSession);
        ioPool.shutdownNow();
    }
}
