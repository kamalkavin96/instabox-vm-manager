package com.kamalkavin96.backend.dto.instabox.client;

import lombok.Data;

@Data 
public class AddMachinePortRequest {

    private Long port;
    private String name;
    private Boolean rotateToken = false;
}
