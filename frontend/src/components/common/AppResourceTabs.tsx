import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import {
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
} from "@/components/ui/tabs";

import { cn } from "@/lib/utils";


export interface AppResourceTab {
    value: string;
    label: string;
    icon?: LucideIcon;
    content: ReactNode;
    disabled?: boolean;
}


interface AppResourceTabsProps {
    tabs: readonly AppResourceTab[];
    value: string;
    onValueChange: (value: string) => void;
    className?: string;
}


export function AppResourceTabs({
    tabs,
    value,
    onValueChange,
    className,
}: AppResourceTabsProps) {

    return (
        <Tabs
            value={value}
            onValueChange={onValueChange}
            className={cn("w-full gap-4", className)}
        >
            <div className="overflow-x-auto border-b">
                <TabsList
                    variant="line"
                    className="w-max min-w-full justify-start"
                >
                    {tabs.map((tab) => {
                        const Icon = tab.icon;

                        return (
                            <TabsTrigger
                                key={tab.value}
                                value={tab.value}
                                disabled={tab.disabled}
                                className="flex-none gap-2 px-3"
                            >
                                {Icon && (
                                    <Icon className="size-4" />
                                )}

                                {tab.label}
                            </TabsTrigger>
                        );
                    })}
                </TabsList>
            </div>

            {tabs.map((tab) => (
                <TabsContent
                    key={tab.value}
                    value={tab.value}
                    className="min-w-0"
                >
                    {tab.content}
                </TabsContent>
            ))}
        </Tabs>
    );
}