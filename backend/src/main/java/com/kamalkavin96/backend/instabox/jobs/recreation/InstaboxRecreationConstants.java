package com.kamalkavin96.backend.instabox.jobs.recreation;

public final class InstaboxRecreationConstants {

        private InstaboxRecreationConstants() {
        }

        public static final String PROVIDER = "instabox";

        public static final String JOB_TYPE = "instabox.machine.recreate";

        public static final int JOB_VERSION = 1;

        public static final String JOB_NAME = "InstaBox Machine Recreation";

        public static final String CATEGORY = "MACHINE_LIFECYCLE";

        // =====================================================
        // STEP NAMES
        // =====================================================

        public static final String VALIDATE_MACHINE = "VALIDATE_MACHINE";

        public static final String BACKUP_CONFIGURATION = "BACKUP_CONFIGURATION";

        public static final String PREFLIGHT_VALIDATION = "PREFLIGHT_VALIDATION";

        public static final String DELETE_OLD_MACHINE = "DELETE_OLD_MACHINE";

        public static final String WAIT_FOR_DELETION = "WAIT_FOR_DELETION";

        public static final String CREATE_NEW_MACHINE = "CREATE_NEW_MACHINE";

        public static final String WAIT_FOR_MACHINE_READY = "WAIT_FOR_MACHINE_READY";

        public static final String CONFIGURE_SSH = "CONFIGURE_SSH";

        public static final String INSTALL_PACKAGES = "INSTALL_PACKAGES";

        public static final String RESTORE_PORTS = "RESTORE_PORTS";

        public static final String UPDATE_DATABASE = "UPDATE_DATABASE";

        public static final String VERIFY_MACHINE = "VERIFY_MACHINE";

        // =====================================================
        // JOB STATE KEYS
        // =====================================================

        public static final String INTERNAL_MACHINE_ID = "internalMachineId";

        public static final String OLD_MACHINE_ID = "oldMachineId";

        public static final String NEW_MACHINE_ID = "newMachineId";

        public static final String ORGANIZATION_ID = "organizationId";

        public static final String MACHINE_NAME = "machineName";

        public static final String MACHINE_CONFIGURATION = "machineConfiguration";

        public static final String PORT_CONFIGURATION = "portConfiguration";

        public static final String DELETE_OPERATION_ID = "deleteOperationId";

        public static final String CREATE_OPERATION_ID = "createOperationId";

        public static final String PACKAGES = "packages";

        public static final String PORTS_RESTORED = "portsRestored";

        public static final String PORT_RESTORATION_SKIPPED = "portRestorationSkipped";

        public static final String RESTORED_PORT_COUNT = "restoredPortCount";

        public static final String RESTORED_PORTS = "restoredPorts";

        public static final String PENDING_PORT_NUMBER = "pendingPortNumber";

        public static final String PORT_RESTORATION_STARTED = "portRestorationStarted";

        public static final String DATABASE_UPDATED = "databaseUpdated";

        public static final String DATABASE_UPDATED_AT = "databaseUpdatedAt";

        public static final String MACHINE_GENERATION = "machineGeneration";

        public static final String MACHINE_VERIFIED = "machineVerified";

        public static final String MACHINE_VERIFIED_AT = "machineVerifiedAt";

        public static final String RECREATION_COMPLETED = "recreationCompleted";

        public static final String OLD_SSH_CONFIG_REMOVED = "oldSshConfigRemoved";

        public static final String OLD_SFTP_CONFIG_REMOVED = "oldSftpConfigRemoved";
        // =====================================================
        // STABLE RESOURCE LOCK
        // =====================================================

        public static String resourceLockKey(
                        String organizationId,
                        Long internalMachineId) {

                return PROVIDER
                                + ":"
                                + organizationId
                                + ":machine:"
                                + internalMachineId;
        }
}