package com.kamalkavin96.schedular.instabox.properties;

import lombok.Getter;
import lombok.Setter;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "instabox.api")
public class InstaboxApiProperties {
    private String baseUrl = "https://api.instabox.sh/v1";
}
