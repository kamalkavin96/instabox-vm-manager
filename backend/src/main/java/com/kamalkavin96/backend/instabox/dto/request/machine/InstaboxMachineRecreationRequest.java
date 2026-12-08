package com.kamalkavin96.backend.instabox.dto.request.machine;

import java.util.List;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record InstaboxMachineRecreationRequest(

                @NotNull @AssertTrue(message = "Machine deletion must be explicitly confirmed") Boolean confirmDeletion,

                Boolean restorePorts,

                Boolean configureSsh,

                @Size(max = 100) List<@Pattern(regexp = "^[a-zA-Z0-9][a-zA-Z0-9.+-]{0,99}$") String> packages

) {

        public InstaboxMachineRecreationRequest {

                restorePorts = restorePorts == null || restorePorts;

                configureSsh = configureSsh == null || configureSsh;

                packages = packages == null
                                ? List.of()
                                : List.copyOf(packages);
        }

        @AssertTrue(message = "SSH must be enabled when packages are requested")
        public boolean isPackageInstallationConfigurationValid() {

                return packages == null

                                || packages.isEmpty()

                                || Boolean.TRUE.equals(configureSsh);
        }
}