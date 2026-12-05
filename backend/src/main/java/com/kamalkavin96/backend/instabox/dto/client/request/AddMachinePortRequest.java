package com.kamalkavin96.backend.instabox.dto.client.request;

import lombok.Data;

@Data 
public class AddMachinePortRequest {

    private Long port;
    private String name;
    private Boolean rotateToken = false;
}
