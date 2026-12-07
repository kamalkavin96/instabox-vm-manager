import {
    instaboxNavigation,
} from "@/features/instabox/instabox.navigation";

import {
    cloudflareNavigation,
} from "@/features/cloudflare/cloudflare.navigation";

import {
    huggingfaceNavigation,
} from "@/features/huggingface/huggingface.navigation";

import { oracleNavigation } from "@/features/oracle/oracle.navigation";

import { tailscaleNavigation }
    from "@/features/tailscale/navigation";

import { gcpNavigation } from "@/features/gcp";

import { awsNavigation } from "@/features/aws";

export const navigationGroups = [
    instaboxNavigation,
    cloudflareNavigation,
    huggingfaceNavigation,
    oracleNavigation,
    tailscaleNavigation,
    gcpNavigation,
    awsNavigation,
];