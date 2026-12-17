import { baseApi } from "@/store/api/baseApi";

import {
    ATLAS_TAGS,
    ATLAS_TAG_TYPES,
} from "../constants/atlas.tags";


// ==================================================
// REGISTER ATLAS CACHE TAGS
// ==================================================

export const atlasBaseApi = baseApi.enhanceEndpoints({

    addTagTypes: [...ATLAS_TAG_TYPES],

});


// ==================================================
// CACHE INVALIDATION GROUPS
// ==================================================

export const ATLAS_CACHE = {

    ALL: [

        ATLAS_TAGS.ACCOUNT,
        ATLAS_TAGS.ACCOUNT_SUMMARY,

        ATLAS_TAGS.ORGANIZATION,
        ATLAS_TAGS.ORGANIZATION_SUMMARY,

        ATLAS_TAGS.PROJECT,
        ATLAS_TAGS.PROJECT_SUMMARY,

        ATLAS_TAGS.CLUSTER,
        ATLAS_TAGS.CLUSTER_SUMMARY,

        ATLAS_TAGS.CONNECTION,

    ],

    ACCOUNT: [

        ATLAS_TAGS.ACCOUNT,
        ATLAS_TAGS.ACCOUNT_SUMMARY,

    ],

    ORGANIZATION: [

        ATLAS_TAGS.ACCOUNT_SUMMARY,

        ATLAS_TAGS.ORGANIZATION,
        ATLAS_TAGS.ORGANIZATION_SUMMARY,

        ATLAS_TAGS.PROJECT,
        ATLAS_TAGS.PROJECT_SUMMARY,

        ATLAS_TAGS.CLUSTER,
        ATLAS_TAGS.CLUSTER_SUMMARY,

        ATLAS_TAGS.CONNECTION,

    ],

    PROJECT: [

        ATLAS_TAGS.ACCOUNT_SUMMARY,
        ATLAS_TAGS.ORGANIZATION_SUMMARY,

        ATLAS_TAGS.PROJECT,
        ATLAS_TAGS.PROJECT_SUMMARY,

        ATLAS_TAGS.CLUSTER,
        ATLAS_TAGS.CLUSTER_SUMMARY,

        ATLAS_TAGS.CONNECTION,

    ],

    CLUSTER: [

        ATLAS_TAGS.ACCOUNT_SUMMARY,
        ATLAS_TAGS.ORGANIZATION_SUMMARY,
        ATLAS_TAGS.PROJECT_SUMMARY,

        ATLAS_TAGS.CLUSTER,
        ATLAS_TAGS.CLUSTER_SUMMARY,

        ATLAS_TAGS.CONNECTION,

    ],

    CONNECTION: [

        ATLAS_TAGS.CONNECTION,

    ],

    CONNECTION_WITH_SUMMARIES: [

        ATLAS_TAGS.CONNECTION,

        ATLAS_TAGS.ACCOUNT_SUMMARY,
        ATLAS_TAGS.ORGANIZATION_SUMMARY,
        ATLAS_TAGS.PROJECT_SUMMARY,
        ATLAS_TAGS.CLUSTER_SUMMARY,

    ],

} as const;


// ==================================================
// QUERY PARAMETER NORMALIZATION
// ==================================================

export function atlasQueryParams(
    params?: object | void,
): Record<string, string | number | boolean> {

    if (!params) {
        return {};
    }

    const result: Record<
        string,
        string | number | boolean
    > = {};

    for (const [key, value] of Object.entries(params)) {

        if (typeof value === "string") {

            const normalized = value.trim();

            if (normalized !== "") {
                result[key] = normalized;
            }

        } else if (
            typeof value === "number"
            || typeof value === "boolean"
        ) {

            result[key] = value;
        }
    }

    return result;
}