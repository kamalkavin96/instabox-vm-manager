import {
    LayoutDashboard,
    Network,
    Cpu,
    Settings2,
} from "lucide-react";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import {
    ServiceOverview,
    ServiceConnection,
    ServiceResources,
    ServiceConfiguration,
} from "./ServiceInformation";

import type {
    AivenService,
    AivenServiceDetailsTab,
} from "../types/aivenService.types";


interface ServiceWorkspaceTabsProps {

    service: AivenService;

    activeTab: AivenServiceDetailsTab;

    onTabChange: (
        tab: AivenServiceDetailsTab,
    ) => void;
}


const SERVICE_TABS = [

    {
        value: "overview",
        label: "Overview",
        icon: LayoutDashboard,
    },

    {
        value: "connection",
        label: "Connection",
        icon: Network,
    },

    {
        value: "resources",
        label: "Resources",
        icon: Cpu,
    },

    {
        value: "configuration",
        label: "Configuration",
        icon: Settings2,
    },

] as const;


export default function ServiceWorkspaceTabs({

    service,

    activeTab,

    onTabChange,

}: ServiceWorkspaceTabsProps) {

    return (
        <Tabs

            value={activeTab}

            onValueChange={value => {

                const tab = SERVICE_TABS.find(
                    item => item.value === value,
                );

                if (tab) {
                    onTabChange(tab.value);
                }

            }}

            className="
                flex min-h-0 min-w-0
                flex-1 flex-col
                gap-0 overflow-hidden
            "

        >

            {/* FIXED TAB NAVIGATION */}

            <div className="
                shrink-0 overflow-x-auto
                border-b bg-background
            ">

                <TabsList className="
                    h-auto w-max min-w-full
                    justify-start gap-1
                    rounded-none bg-transparent p-0
                ">

                    {SERVICE_TABS.map(tab => {

                        const Icon = tab.icon;

                        return (

                            <TabsTrigger

                                key={tab.value}

                                value={tab.value}

                                className="
                                    h-10 flex-none gap-2
                                    rounded-none border-0
                                    border-b-2 border-transparent
                                    bg-transparent px-4
                                    text-xs font-medium
                                    text-muted-foreground
                                    shadow-none

                                    hover:bg-muted/30
                                    hover:text-foreground

                                    data-[state=active]:border-primary
                                    data-[state=active]:bg-transparent
                                    data-[state=active]:text-primary
                                    data-[state=active]:shadow-none

                                    dark:data-[state=active]:bg-transparent
                                "

                            >

                                <Icon className="size-4 shrink-0" />

                                {tab.label}

                            </TabsTrigger>

                        );
                    })}

                </TabsList>

            </div>


            {/* SCROLLABLE WORKSPACE */}

            <div className="
                min-h-0 min-w-0 flex-1
                overflow-y-auto overflow-x-hidden
                py-3
            ">

                {/* OVERVIEW */}

                <TabsContent
                    value="overview"
                    className="mt-0 min-w-0 outline-none"
                >

                    <ServiceOverview service={service} />

                </TabsContent>


                {/* CONNECTION */}

                <TabsContent
                    value="connection"
                    className="mt-0 min-w-0 outline-none"
                >

                    <ServiceConnection service={service} />

                </TabsContent>


                {/* RESOURCES */}

                <TabsContent
                    value="resources"
                    className="mt-0 min-w-0 outline-none"
                >

                    <ServiceResources service={service} />

                </TabsContent>


                {/* CONFIGURATION */}

                <TabsContent
                    value="configuration"
                    className="mt-0 min-w-0 outline-none"
                >

                    <ServiceConfiguration service={service} />

                </TabsContent>

            </div>

        </Tabs>
    );
}