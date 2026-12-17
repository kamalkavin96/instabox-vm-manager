export const ATLAS_TAGS = {

    ACCOUNT: "AtlasAccount",

    ACCOUNT_SUMMARY: "AtlasAccountSummary",

    ORGANIZATION: "AtlasOrganization",

    ORGANIZATION_SUMMARY: "AtlasOrganizationSummary",

    PROJECT: "AtlasProject",

    PROJECT_SUMMARY: "AtlasProjectSummary",

    CLUSTER: "AtlasCluster",

    CLUSTER_SUMMARY: "AtlasClusterSummary",

    CONNECTION: "AtlasConnection",

} as const;

export const ATLAS_TAG_TYPES = [

    ATLAS_TAGS.ACCOUNT,

    ATLAS_TAGS.ACCOUNT_SUMMARY,

    ATLAS_TAGS.ORGANIZATION,

    ATLAS_TAGS.ORGANIZATION_SUMMARY,

    ATLAS_TAGS.PROJECT,

    ATLAS_TAGS.PROJECT_SUMMARY,

    ATLAS_TAGS.CLUSTER,

    ATLAS_TAGS.CLUSTER_SUMMARY,

    ATLAS_TAGS.CONNECTION,

] as const;