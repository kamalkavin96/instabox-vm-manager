export interface OracleCompartment {
    id: number;
    tenancyId: string;
    compartmentId: string;
    parentCompartmentId: string | null;
    name: string;
    description: string | null;
    lifecycleState: string | null;
    accessible: boolean | null;
    rootCompartment: boolean;
    freeformTags: Record<string, string> | null;
    definedTags: Record<string, Record<string, unknown>> | null;
    compartmentCreatedAt: string | null;
    syncedAt: string | null;
}

export interface OracleCompartmentTree {
    compartment: OracleCompartment;
    children: OracleCompartmentTree[];
}

export interface CompartmentIdentifier {
    tenancyId: string;
    compartmentId: string;
}

export interface OracleCompartmentCreateRequest {
    parentCompartmentId: string;
    name: string;
    description: string;
    freeformTags?: Record<string, string>;
    definedTags?: Record<string, Record<string, unknown>>;
}

export interface OracleCompartmentUpdateRequest {
    name?: string;
    description?: string;
    freeformTags?: Record<string, string>;
    definedTags?: Record<string, Record<string, unknown>>;
}

export interface OracleCompartmentMoveRequest {
    targetCompartmentId: string;
}

export interface OracleCompartmentOperationResponse {
    compartmentId: string;
    workRequestId: string | null;
    operation: "DELETE" | "MOVE";
    status: string;
}