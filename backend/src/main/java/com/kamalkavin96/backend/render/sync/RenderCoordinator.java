package com.kamalkavin96.backend.render.sync;
import com.kamalkavin96.backend.render.api.RenderProblem;
import org.springframework.stereotype.Component;
import java.util.concurrent.locks.ReentrantLock;
import java.util.concurrent.locks.ReentrantReadWriteLock;
import java.util.function.Supplier;
@Component
public class RenderCoordinator {
    private final ReentrantReadWriteLock lifecycle=new ReentrantReadWriteLock(true);
    // Fixed lock stripes avoid an unbounded lock registry; unrelated workspaces normally do not contend.
    private final ReentrantLock[] stripes=new ReentrantLock[128];
    private final ReentrantLock accountWrites=new ReentrantLock(true);
    public RenderCoordinator(){for(int i=0;i<stripes.length;i++)stripes[i]=new ReentrantLock(true);}
    public <T> T exclusive(Supplier<T> action){
        var gate=lifecycle.writeLock();
        if(!gate.tryLock())throw busy();
        try{return action.get();}finally{gate.unlock();}
    }
    public <T> T onboarding(Supplier<T> action){
        // Onboarding does not delete inventory; allow adding independent accounts during sync.
        var gate=lifecycle.readLock();gate.lock();accountWrites.lock();
        try{return action.get();}finally{accountWrites.unlock();gate.unlock();}
    }
    public <T> T workspace(String owner,Supplier<T> action){return withWorkspace(owner,action,false);}
    public <T> T background(String owner,Supplier<T> action){return withWorkspace(owner,action,true);}
    private <T> T withWorkspace(String owner,Supplier<T> action,boolean wait){
        var gate=lifecycle.readLock();var lock=stripes[Math.floorMod(owner.hashCode(),stripes.length)];
        if(wait)gate.lock();else if(!gate.tryLock())throw busy();
        try{
            if(wait)lock.lock();else if(!lock.tryLock())throw busy();
            try{return action.get();}finally{lock.unlock();}
        }finally{gate.unlock();}
    }
    private RenderProblem busy(){return new RenderProblem(409,"This workspace has a synchronization or write in progress; retry shortly");}
}
