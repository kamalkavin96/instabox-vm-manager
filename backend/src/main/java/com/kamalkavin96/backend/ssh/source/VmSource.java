package com.kamalkavin96.backend.ssh.source;

import com.kamalkavin96.backend.ssh.dto.request.SshConnectionDto;

import java.util.List;

public interface VmSource {

    List<SshConnectionDto> load();
}