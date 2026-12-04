import type { LucideIcon } from "lucide-react";

export interface NavigationItem {
    id: string;
    title: string;
    path: string;
    icon: LucideIcon;
}

export interface NavigationGroup {
    id: string;
    title: string;
    icon: LucideIcon;
    items: NavigationItem[];
}