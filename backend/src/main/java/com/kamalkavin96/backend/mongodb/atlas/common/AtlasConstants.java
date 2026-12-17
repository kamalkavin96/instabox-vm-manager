package com.kamalkavin96.backend.mongodb.atlas.common;

public final class AtlasConstants {

    private AtlasConstants() {
    }

    public static final String API_BASE_PATH = "/api/v1/mongodb/atlas";

    public static final String PROVIDER_NAME = "MongoDB Atlas";

    public static final String DEFAULT_AUTH_DATABASE = "admin";

    public static final int DEFAULT_MONGODB_PORT = 27017;

    public static final String DEFAULT_SORT_FIELD = "createdAt";

    public static final int DEFAULT_PAGE_SIZE = 20;

    public static final int MAX_PAGE_SIZE = 100;

    public static final String MASKED_SECRET = "********";

    public static final String MONGODB_URI_PREFIX = "mongodb://";

    public static final String MONGODB_SRV_URI_PREFIX = "mongodb+srv://";
}