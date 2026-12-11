import {
    baseApi,
} from "@/store/api/baseApi";

import {
    AIVEN_API_TAG_TYPES,
} from "./aivenApiTags";


export const aivenApi = baseApi.enhanceEndpoints({

    addTagTypes: AIVEN_API_TAG_TYPES,

});