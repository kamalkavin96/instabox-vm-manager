import type {
    useGetOrganizationsQuery,
} from "../services/organizationApi";

export type Organization = NonNullable<
    ReturnType<typeof useGetOrganizationsQuery>["data"]
>[number];

export type OrganizationTabId =
    | "overview"
    | "machines"
    | "secrets"
    | "usage"
    | "activity"
    | "settings";

export interface OrganizationTabProps {
    organization: Organization;
}

export interface OrganizationDetailsHeaderProps {
    organization: Organization;
    fetching?: boolean;
    onRefresh: () => void;
}