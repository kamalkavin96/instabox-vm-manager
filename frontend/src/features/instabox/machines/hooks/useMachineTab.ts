import { useCallback } from "react";

import { useSearchParams } from "react-router-dom";

import {
    MACHINE_TABS,
    DEFAULT_MACHINE_TAB,
    type MachineTab,
} from "../constants/machine.constants";

export function useMachineTab() {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const requestedTab = searchParams.get("tab");

    const activeTab: MachineTab =
        MACHINE_TABS.find(
            (tab) => tab.value === requestedTab
        )?.value ?? DEFAULT_MACHINE_TAB;

    const setActiveTab = useCallback(
        (tab: MachineTab) => {

            setSearchParams(
                (previous) => {

                    const next = new URLSearchParams(previous);

                    next.set("tab", tab);

                    return next;
                },
                { replace: true }
            );
        },
        [setSearchParams]
    );

    return {
        activeTab,
        setActiveTab,
    };
}