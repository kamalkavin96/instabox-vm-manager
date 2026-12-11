export const AIVEN_API_TAGS = {

    ACCOUNT: "AivenAccount",

    ORGANIZATION: "AivenOrganization",

    PROJECT: "AivenProject",

    SERVICE: "AivenService",

} as const;


export const AIVEN_API_TAG_TYPES = Object.values(
    AIVEN_API_TAGS,
);


export const AIVEN_HIERARCHY_TAGS = [

    AIVEN_API_TAGS.ACCOUNT,

    AIVEN_API_TAGS.ORGANIZATION,

    AIVEN_API_TAGS.PROJECT,

    AIVEN_API_TAGS.SERVICE,

];