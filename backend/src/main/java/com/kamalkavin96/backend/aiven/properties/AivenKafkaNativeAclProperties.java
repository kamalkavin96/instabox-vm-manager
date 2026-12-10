package com.kamalkavin96.backend.aiven.properties;

import lombok.Getter;
import lombok.Setter;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "aiven.kafka.native-acl")
public class AivenKafkaNativeAclProperties {

    private boolean mutationEnabled = false;

    private boolean wildcardEnabled = false;

    private boolean clusterEnabled = false;

    private boolean denyEnabled = false;

    private boolean allOperationsEnabled = false;
}