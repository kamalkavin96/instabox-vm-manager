import {
    createSlice,
    type PayloadAction,
} from "@reduxjs/toolkit";

// ============================================================
// STATE
// ============================================================

export interface LayoutState {
    sidebarCollapsed: boolean;
    mobileSidebarOpen: boolean;
    expandedProvider: string | null;
}

const initialState: LayoutState = {
    sidebarCollapsed: false,
    mobileSidebarOpen: false,
    expandedProvider: null,
};

// ============================================================
// SLICE
// ============================================================

const layoutSlice = createSlice({

    name: "layout",

    initialState,

    reducers: {

        // Desktop sidebar

        toggleSidebar: (state) => {
            state.sidebarCollapsed =
                !state.sidebarCollapsed;
        },

        setSidebarCollapsed: (
            state,
            action: PayloadAction<boolean>
        ) => {
            state.sidebarCollapsed = action.payload;
        },

        // Mobile sidebar

        toggleMobileSidebar: (state) => {
            state.mobileSidebarOpen =
                !state.mobileSidebarOpen;
        },

        setMobileSidebarOpen: (
            state,
            action: PayloadAction<boolean>
        ) => {
            state.mobileSidebarOpen = action.payload;
        },

        // Provider accordion

        setExpandedProvider: (
            state,
            action: PayloadAction<string | null>
        ) => {
            state.expandedProvider = action.payload;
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

        toggleExpandedProvider: (
            state,
            action: PayloadAction<string>
        ) => {
            state.expandedProvider =
                state.expandedProvider === action.payload
                    ? null
                    : action.payload;
        },

        // Reset layout

        resetLayout: () => ({
            ...initialState,
        }),
    },
});

// ============================================================
// ACTIONS
// ============================================================

export const {
    toggleSidebar,
    setSidebarCollapsed,
    toggleMobileSidebar,
    setMobileSidebarOpen,
    setExpandedProvider,
    toggleProvider,
    toggleExpandedProvider,
    resetLayout,
} = layoutSlice.actions;

// ============================================================
// REDUCER
// ============================================================

export default layoutSlice.reducer;