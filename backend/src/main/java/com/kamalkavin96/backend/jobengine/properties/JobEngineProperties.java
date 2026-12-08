package com.kamalkavin96.backend.jobengine.properties;

import lombok.Getter;
import lombok.Setter;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "job-engine")
public class JobEngineProperties {

        private boolean enabled = true;
        private Kafka kafka = new Kafka();
        private Processor processor = new Processor();
        private Retry retry = new Retry();
        private Recovery recovery = new Recovery();
        private Outbox outbox = new Outbox();
        private Map<String, Provider> providers = new HashMap<>();

        @Getter
        @Setter
        public static class Kafka {

                private String readyTopic = "cloud-manager.jobs.ready.v1";
                private String deadLetterTopic = "cloud-manager.jobs.dlt.v1";
                private String groupId = "cloud-manager-job-engine";
                private int concurrency = 3;
                private int partitions = 12;
                private short replicationFactor = 1;
        }

        @Getter
        @Setter
        public static class Processor {

                private boolean enabled = true;
                private int maxConcurrentExecutions = 10;
                private Duration dispatchInterval = Duration.ofSeconds(1);
                private Duration heartbeatInterval = Duration.ofSeconds(10);
                private Duration leaseDuration = Duration.ofSeconds(60);
                private Duration shutdownTimeout = Duration.ofSeconds(30);
                private Duration drainCheckInterval = Duration.ofSeconds(1);

        }

        @Getter
        @Setter
        public static class Retry {

                private boolean enabled = true;
                private int maxAttempts = 3;
                private Duration initialDelay = Duration.ofSeconds(5);
                private Duration maxDelay = Duration.ofMinutes(5);
                private double multiplier = 2.0;

        }

        @Getter
        @Setter
        public static class Recovery {

                private boolean enabled = true;
                private Duration interval = Duration.ofSeconds(15);
                private int batchSize = 100;
                private Duration processorOfflineThreshold = Duration.ofSeconds(90);
                private Duration processorCheckInterval = Duration.ofSeconds(30);
                private Duration timeoutCheckInterval = Duration.ofSeconds(2);
                private Duration recoveryDelay = Duration.ofSeconds(5);
                private int maxRecoveryAttempts = 3;
        }

        @Getter
        @Setter
        public static class Outbox {

                private boolean enabled = true;
                private Duration interval = Duration.ofSeconds(1);
                private int batchSize = 100;
                private int maxAttempts = 10;
                private Duration publishTimeout = Duration.ofSeconds(15);
                private Duration leaseDuration = Duration.ofSeconds(60);
                private Duration initialRetryDelay = Duration.ofSeconds(5);
                private Duration maxRetryDelay = Duration.ofMinutes(5);
        }

        @Getter
        @Setter
        public static class Provider {

                private boolean enabled = true;
                private int maxConcurrentExecutions = 3;

        }
}