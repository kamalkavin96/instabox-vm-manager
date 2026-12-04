package com.kamalkavin96.backend.dto.cloudflare.request;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data 
@AllArgsConstructor 
@NoArgsConstructor 
public class UpdateAccountName {

    private String id;
    private String name;
}
