package com.kamalkavin96.schedular;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;

@SpringBootApplication
@EnableScheduling
public class SchedulerApplication {
    public static void main(String[] args) { SpringApplication.run(SchedulerApplication.class,args); }

    /** Docker/Space liveness only. No public scheduler config or mutation API. */
    @RestController
    static class Liveness {
        @GetMapping("/")
        public Map<String,String> liveness() { return Map.of("service","job-scheduler","status","up"); }
    }
}
