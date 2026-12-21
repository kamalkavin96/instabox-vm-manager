package com.kamalkavin96.backend.oracle.workspace;

import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import net.schmizz.sshj.connection.channel.direct.Session;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.AbstractWebSocketHandler;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import java.io.IOException;
import java.util.Arrays;
import java.util.Map;
import java.util.concurrent.*;

@Component
@RequiredArgsConstructor
public class OracleTerminalHandler extends AbstractWebSocketHandler {
    private final OracleSshService ssh;
    private final ConcurrentMap<String,Connection> active=new ConcurrentHashMap<>();
    private final Semaphore capacity=new Semaphore(8);
    private final ScheduledExecutorService timer=Executors.newSingleThreadScheduledExecutor();
    private static final class Connection {
        final WebSocketSession websocket;
        volatile OracleSshService.Lease lease;
        volatile Session.Shell shell;
        volatile boolean closed;
        volatile long lastInput=System.nanoTime();
        Connection(WebSocketSession websocket){this.websocket=websocket;}
        synchronized void attach(OracleSshService.Lease value) {
            if(closed){value.close();throw new IllegalStateException("Session ended");}
            lease=value;
        }
        synchronized void close(){closed=true;if(lease!=null)lease.close();}
    }
    @Override public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        if(!capacity.tryAcquire()){session.close(CloseStatus.POLICY_VIOLATION);return;}
        var safe=new ConcurrentWebSocketSessionDecorator(session,10000,1024*1024);
        var state=new Connection(safe);
        active.put(session.getId(),state);
        session.setBinaryMessageSizeLimit(65536);session.setTextMessageSizeLimit(128);
        Thread.startVirtualThread(()->run(session,state));
    }
    private void run(WebSocketSession session,Connection state){
        ScheduledFuture<?> timeout=null;
        try {
            timeout=timer.scheduleAtFixedRate(()->{
                if(System.nanoTime()-state.lastInput>TimeUnit.MINUTES.toNanos(30)) finish(session.getId(),CloseStatus.NORMAL);
            },1,1,TimeUnit.MINUTES);
            state.attach(ssh.connect((String)session.getAttributes().get("tenancy"),(String)session.getAttributes().get("instance")));
            state.lease.ssh().setTimeout(0);
            try(Session channel=state.lease.ssh().startSession()){
                channel.allocatePTY("xterm-256color",80,24,0,0,Map.of());
                state.shell=channel.startShell();
                state.websocket.sendMessage(new TextMessage("READY"));
                var input=state.shell.getInputStream();
                byte[] b=new byte[8192]; int n;
                while(!state.closed && (n=input.read(b))!=-1){
                    if(n>0)state.websocket.sendMessage(new BinaryMessage(Arrays.copyOf(b,n)));
                }
            }
        } catch(Exception e){
            try{if(session.isOpen())state.websocket.sendMessage(new TextMessage("ERROR: SSH terminal unavailable; verify configuration, reachability and host fingerprint."));}catch(Exception ignored){}
        } finally {
            if(timeout!=null)timeout.cancel(false);
            finish(session.getId(),CloseStatus.NORMAL);
            capacity.release();
        }
    }
    @Override protected void handleBinaryMessage(WebSocketSession session,BinaryMessage message) throws IOException {
        var state=active.get(session.getId());if(state==null||state.shell==null)return;
        byte[] b=new byte[message.getPayloadLength()];message.getPayload().get(b);
        state.lastInput=System.nanoTime();state.shell.getOutputStream().write(b);state.shell.getOutputStream().flush();
    }
    @Override protected void handleTextMessage(WebSocketSession session,TextMessage message) throws IOException{
        var state=active.get(session.getId());if(state==null || state.shell==null)return;
        String[] p=message.getPayload().split(" ");
        if(p.length==3&&p[0].equals("RESIZE")){
            try{int cols=Integer.parseInt(p[1]),rows=Integer.parseInt(p[2]);if(cols>=10&&cols<=500&&rows>=5&&rows<=300)state.shell.changeWindowDimensions(cols,rows,0,0);}catch(NumberFormatException ignored){}
        }
    }
    private void finish(String id,CloseStatus close){
        var state=active.remove(id);if(state==null)return;
        state.close();try{if(state.websocket.isOpen())state.websocket.close(close);}catch(IOException ignored){}
    }
    @Override public void afterConnectionClosed(WebSocketSession session,CloseStatus status){finish(session.getId(),status);}
    @Override public void handleTransportError(WebSocketSession session,Throwable error){finish(session.getId(),CloseStatus.SERVER_ERROR);}
    @PreDestroy public void shutdown(){for(String id:active.keySet())finish(id,CloseStatus.GOING_AWAY);timer.shutdownNow();}
}
