import { useState } from "react";

import type {
    AivenServiceDetailsTab,
} from "../types/aivenService.types";

export function useServiceTab() {

    const [activeTab, setActiveTab] =
        useState<AivenServiceDetailsTab>("overview");

    return {
        activeTab,
        setActiveTab,
    };
}