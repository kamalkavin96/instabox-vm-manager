package com.kamalkavin96.backend.instabox.enums;

public enum InstaboxRecreationStatus {

    IDLE,

    QUEUED,

    VALIDATING,

    BACKING_UP,

    PREFLIGHT_CHECK,

    DELETING,

    WAITING_FOR_DELETION,

    CREATING,

    WAITING_FOR_READY,

    CONFIGURING_SSH,

    INSTALLING_PACKAGES,

    RESTORING_PORTS,

    UPDATING_DATABASE,

    VERIFYING,

    COMPLETED,

    FAILED,

    PAUSED,

    RECOVERY_REQUIRED
}