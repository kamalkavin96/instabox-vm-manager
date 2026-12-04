// Pages

export {
    default as MachinesPage,
} from "./pages/MachinesPage";

export {
    default as MachineDetailsPage,
} from "./pages/MachineDetailsPage";

// Machine API

export {
    machineApi,
    useGetMachinesQuery,
    useGetMachineByIdQuery,
} from "./services/machineApi";

// Machine Workspace API

export {
    machineWorkspaceApi,
    useWorkspaceConnectionQuery,
    useSaveConnectionMutation,
    useDeleteWorkspaceMachineMutation,
} from "./services/machineWorkspaceApi";

// Types

export type {
    Machine,
} from "./types/machine.types";

export type {
    Connection,
    ConnectionKind,
} from "./services/machineWorkspaceApi";

export type {
    MachineTab,
} from "./constants/machine.constants";

// Components

export {
    default as MachineStatusBadge,
} from "./components/MachineStatusBadge";

// Utilities

export {
    formatDateTime,
    formatMemory,
    formatDisk,
    normalizeMachineState,
    isMachineRunning,
    isMachineStopped,
    isMachineSuspended,
} from "./utils/machine.utils";