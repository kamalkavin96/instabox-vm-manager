import {
    Bot,
    Brain,
    Database,
    Boxes,
    HardDrive,
    ShieldUser
} from "lucide-react";

import type {
    NavigationGroup,
} from "@/components/layout/sidebar/sidebar.types";

export const huggingfaceNavigation: NavigationGroup = {
    id: "huggingface",
    title: "Hugging Face",
    icon: Bot,

    items: [
        {
            id: "accounts",
            title: "Accounts",
            path: "/huggingface/accounts",
            icon: ShieldUser,
        },
        {
            id: "models",
            title: "Models",
            path: "/huggingface/models",
            icon: Brain,
        },
        {
            id: "datasets",
            title: "Datasets",
            path: "/huggingface/datasets",
            icon: Database,
        },
        {
            id: "spaces",
            title: "Spaces",
            path: "/huggingface/spaces",
            icon: Boxes,
        },
        {
            id: "buckets",
            title: "Buckets",
            path: "/huggingface/buckets",
            icon: HardDrive,
        },
    ],
};