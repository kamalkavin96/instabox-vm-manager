import { configureStore } from "@reduxjs/toolkit";

import { baseApi } from "./api/baseApi";

import layoutReducer from "./slices/layoutSlice";

import fileManagerReducer from
    "@/features/instabox/filemanager/store/fileManagerSlice";


export const store = configureStore({

    reducer: {

        [baseApi.reducerPath]: baseApi.reducer,

        layout: layoutReducer,
        fileManager: fileManagerReducer,



    },

    middleware: (getDefaultMiddleware) =>

        getDefaultMiddleware()
            .concat(baseApi.middleware),

});


export type RootState =
    ReturnType<typeof store.getState>;


export type AppDispatch =
    typeof store.dispatch;