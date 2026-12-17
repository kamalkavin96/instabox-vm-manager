import {
    KeyRound,
    ShieldCheck,
    UserRound,
    Link,
    LockOpen,
    Fingerprint,
} from "lucide-react";

import type {
    LucideIcon,
} from "lucide-react";

import type {
    AtlasAuthType,
    AtlasDatabaseAuthType,
} from "../types/atlas.enums";

import AtlasBadge from "./AtlasBadge";

import type {
    AtlasBadgeTone,
} from "./AtlasBadge";


type AuthType =
    | AtlasAuthType
    | AtlasDatabaseAuthType;


const AUTH_CONFIG: Record<

    AuthType,

    {
        label: string;
        tone: AtlasBadgeTone;
        icon: LucideIcon;
    }

> = {

    API_KEY: {
        label: "API Key",
        tone: "info",
        icon: KeyRound,
    },

    SERVICE_ACCOUNT: {
        label: "Service Account",
        tone: "purple",
        icon: ShieldCheck,
    },

    USERNAME_PASSWORD: {
        label: "Username / Password",
        tone: "info",
        icon: UserRound,
    },

    URI_EMBEDDED: {
        label: "URI Credentials",
        tone: "purple",
        icon: Link,
    },

    NONE: {
        label: "No Authentication",
        tone: "warning",
        icon: LockOpen,
    },

    X509: {
        label: "X.509",
        tone: "neutral",
        icon: Fingerprint,
    },

    AWS_IAM: {
        label: "AWS IAM",
        tone: "orange",
        icon: ShieldCheck,
    },

    OIDC: {
        label: "OIDC",
        tone: "neutral",
        icon: Fingerprint,
    },

};


interface AtlasAuthTypeBadgeProps {

    authType?: AuthType | null;

    className?: string;

}


export default function AtlasAuthTypeBadge({

    authType,

    className,

}: AtlasAuthTypeBadgeProps) {

    const config = authType

        ? AUTH_CONFIG[authType]

        : undefined;

    if (!config) {

        return <AtlasBadge>Unknown</AtlasBadge>;
    }

    const Icon = config.icon;

    return (

        <AtlasBadge

            tone={config.tone}

            className={className}

            icon={<Icon className="size-3" />}

        >

            {config.label}

        </AtlasBadge>

    );

}