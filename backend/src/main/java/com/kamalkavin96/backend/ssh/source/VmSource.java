package com.kamalkavin96.backend.ssh.source;

import com.kamalkavin96.backend.ssh.dto.SshConnectionDto;

import java.util.List;

/** Where the VM list comes from. Today: code. Later: database. */
public interface VmSource {

    List<SshConnectionDto> loadVms();
}
