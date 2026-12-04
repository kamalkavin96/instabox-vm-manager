package com.kamalkavin96.backend.controller.docker;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.kamalkavin96.backend.service.docker.InstaBoxDockerSshCollectorService;
import com.kamalkavin96.backend.service.docker.InstaBoxDockerSyncService.DockerMachinePayloads;

import lombok.RequiredArgsConstructor;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;


@RestController 
@RequestMapping("/docker/test")
@RequiredArgsConstructor 
public class DockerTestController {

    private final InstaBoxDockerSshCollectorService instaBoxDockerSshCollectorService;

    // @GetMapping("{machineId}")
    // public DockerMachinePayloads getMethodName(@PathVariable  String machineId) {
    //     DockerMachinePayloads data = instaBoxDockerSshCollectorService.collectAndSync(machineId);
    //     return data;
    // }
    
}
