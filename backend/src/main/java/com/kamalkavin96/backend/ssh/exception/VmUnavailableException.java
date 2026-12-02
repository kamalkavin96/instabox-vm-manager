package com.kamalkavin96.backend.ssh.exception;

import com.kamalkavin96.backend.ssh.dto.SshConnectionStatusDto;
import lombok.Getter;

/** Thrown when a command targets a VM that is not ready; carries the VM status incl. last error. */
@Getter
public class VmUnavailableException extends RuntimeException {

    private final transient SshConnectionStatusDto vmStatus;

    public VmUnavailableException(SshConnectionStatusDto vmStatus) {
        super("VM [%s] is unavailable (%s)%s".formatted(vmStatus.vmId(), vmStatus.status(),
                vmStatus.lastError() == null ? "" : ": " + vmStatus.lastError()));
        this.vmStatus = vmStatus;
    }
}
