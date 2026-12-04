import {
    createSlice,
    type PayloadAction,
} from "@reduxjs/toolkit";

interface LayoutState {
    sidebarCollapsed: boolean;
    expandedProvider: string | null;
    mobileSidebarOpen: boolean;
}

const initialState: LayoutState = {
    sidebarCollapsed: false,
    expandedProvider: "instabox",
    mobileSidebarOpen: false,
};

const layoutSlice = createSlice({
    name: "layout",

    initialState,

    reducers: {
        toggleSidebar: (state) => {
            state.sidebarCollapsed =
                !state.sidebarCollapsed;
        },

        toggleProvider: (
            state,
            action: PayloadAction<string>
        ) => {
            state.expandedProvider =
                state.expandedProvider === action.payload
                    ? null
                    : action.payload;
        },

        setExpandedProvider: (
            state,
            action: PayloadAction<string | null>
        ) => {
            state.expandedProvider = action.payload;
        },

        setMobileSidebarOpen: (
            state,
            action: PayloadAction<boolean>
        ) => {
            state.mobileSidebarOpen = action.payload;
        },
    },
});

export const {
    toggleSidebar,
    toggleProvider,
    setExpandedProvider,
    setMobileSidebarOpen,
} = layoutSlice.actions;

export default layoutSlice.reducer;