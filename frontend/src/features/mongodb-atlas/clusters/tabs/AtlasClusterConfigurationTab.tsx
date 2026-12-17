import type { ReactNode } from "react";

import {
    ExternalLink,
    Info,
    Settings,
} from "lucide-react";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";

import {
    Alert,
    AlertDescription,
} from "@/components/ui/alert";

import { Button } from "@/components/ui/button";

import AtlasDetailField from "../../common/components/AtlasDetailField";
import AtlasCopyableId from "../../common/components/AtlasCopyableId";
import AtlasDeploymentTypeBadge from "../../common/components/AtlasDeploymentTypeBadge";
import AtlasProviderBadge from "../../common/components/AtlasProviderBadge";
import AtlasPendingFeature from "../../common/components/AtlasPendingFeature";

import {
    formatAtlasBoolean,
    formatAtlasStorage,
    formatAtlasEnum,
} from "../../common/utils/atlasFormat.utils";

import type {
    AtlasClusterResponse,
} from "../types/atlasCluster.types";

interface AtlasClusterConfigurationTabProps {
    cluster: AtlasClusterResponse;
}

// ============================================================
// SAFE CONFIGURATION READERS
// ============================================================

function asRecord(
    value: unknown,
): Record<string, unknown> | null {

    if (
        value === null
        || typeof value !== "object"
        || Array.isArray(value)
    ) {
        return null;
    }

    return value as Record<string, unknown>;
}

function asArray(value: unknown): unknown[] {

    return Array.isArray(value) ? value : [];

}

function displayValue(value: unknown): string {

    if (typeof value === "boolean") {
        return value ? "Enabled" : "Disabled";
    }

    if (
        typeof value === "number"
        || typeof value === "string"
    ) {
        return String(value);
    }

    return "—";
}

// ============================================================
// CONFIGURATION CARD
// ============================================================

function ConfigurationCard({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) {

    return (
        <Card>

            <CardHeader>

                <CardTitle>{title}</CardTitle>

                {description && (

                    <CardDescription>
                        {description}
                    </CardDescription>

                )}

            </CardHeader>

            <CardContent>
                {children}
            </CardContent>

        </Card>
    );
}

// ============================================================
// NODE SPECIFICATION
// ============================================================

function NodeSpecification({
    title,
    value,
}: {
    title: string;
    value: unknown;
}) {

    const spec = asRecord(value);

    if (!spec) {
        return null;
    }

    return (
        <div className="rounded-lg border bg-background p-3">

            <p className="mb-3 text-sm font-medium">
                {title}
            </p>

            <dl className="grid grid-cols-2 gap-3">

                <AtlasDetailField label="Instance Size">

                    {displayValue(spec.instanceSize)}

                </AtlasDetailField>

                <AtlasDetailField label="Node Count">

                    {displayValue(spec.nodeCount)}

                </AtlasDetailField>

            </dl>

        </div>
    );
}

// ============================================================
// AUTO SCALING CONFIGURATION
// ============================================================

function AutoScalingDetails({
    value,
}: {
    value: unknown;
}) {

    const scaling = asRecord(value);

    if (!scaling) {

        return (
            <p className="text-sm text-muted-foreground">
                Auto scaling configuration was not reported.
            </p>
        );
    }

    const compute = asRecord(scaling.compute);
    const disk = asRecord(scaling.diskGB);

    return (
        <dl className="grid gap-5 sm:grid-cols-2">

            <AtlasDetailField label="Compute Scaling">

                {displayValue(compute?.enabled)}

            </AtlasDetailField>

            <AtlasDetailField label="Scale Down">

                {displayValue(compute?.scaleDownEnabled)}

            </AtlasDetailField>

            <AtlasDetailField label="Minimum Instance Size">

                {displayValue(compute?.minInstanceSize)}

            </AtlasDetailField>

            <AtlasDetailField label="Maximum Instance Size">

                {displayValue(compute?.maxInstanceSize)}

            </AtlasDetailField>

            <AtlasDetailField label="Disk Auto Scaling">

                {displayValue(disk?.enabled)}

            </AtlasDetailField>

        </dl>
    );
}

// ============================================================
// REPLICATION SPECIFICATIONS
// ============================================================

function ReplicationSpecifications({
    value,
}: {
    value: unknown;
}) {

    const specs = asArray(value);

    if (specs.length === 0) {

        return (
            <p className="text-sm text-muted-foreground">

                Replication specifications were not reported
                for this deployment.

            </p>
        );
    }

    return (
        <div className="space-y-4">

            {specs.map((item, index) => {

                const spec = asRecord(item);

                if (!spec) {
                    return null;
                }

                const regions = asArray(spec.regionConfigs);

                return (
                    <div
                        key={index}
                        className="space-y-4 rounded-lg border p-4"
                    >

                        <div className="flex flex-wrap items-center justify-between gap-2">

                            <h3 className="text-sm font-semibold">

                                Replication Specification {index + 1}

                            </h3>

                            <span className="text-xs text-muted-foreground">

                                {displayValue(spec.zoneName)}

                            </span>

                        </div>

                        <dl className="grid gap-4 sm:grid-cols-2">

                            <AtlasDetailField label="Zone ID">

                                {displayValue(spec.zoneId)}

                            </AtlasDetailField>

                            <AtlasDetailField label="Number of Shards">

                                {displayValue(spec.numShards)}

                            </AtlasDetailField>

                        </dl>

                        {regions.map((regionItem, regionIndex) => {

                            const region = asRecord(regionItem);

                            if (!region) {
                                return null;
                            }

                            return (
                                <div
                                    key={regionIndex}
                                    className="space-y-4 rounded-lg bg-muted/40 p-4"
                                >

                                    <dl className="grid gap-4 sm:grid-cols-3">

                                        <AtlasDetailField label="Provider">

                                            {displayValue(region.providerName)}

                                        </AtlasDetailField>

                                        <AtlasDetailField label="Region">

                                            {displayValue(region.regionName)}

                                        </AtlasDetailField>

                                        <AtlasDetailField label="Priority">

                                            {displayValue(region.priority)}

                                        </AtlasDetailField>

                                    </dl>

                                    <div className="grid gap-3 xl:grid-cols-3">

                                        <NodeSpecification
                                            title="Electable Nodes"
                                            value={region.electableSpecs}
                                        />

                                        <NodeSpecification
                                            title="Read-only Nodes"
                                            value={region.readOnlySpecs}
                                        />

                                        <NodeSpecification
                                            title="Analytics Nodes"
                                            value={region.analyticsSpecs}
                                        />

                                    </div>

                                    {asRecord(region.autoScaling) && (

                                        <div className="space-y-3 border-t pt-4">

                                            <p className="text-sm font-medium">
                                                Regional Auto Scaling
                                            </p>

                                            <AutoScalingDetails
                                                value={region.autoScaling}
                                            />

                                        </div>

                                    )}

                                </div>
                            );
                        })}

                    </div>
                );
            })}

        </div>
    );
}

// ============================================================
// MAIN CONFIGURATION TAB
// ============================================================

export default function AtlasClusterConfigurationTab({
    cluster,
}: AtlasClusterConfigurationTabProps) {

    return (
        <div className="space-y-6">

            <Alert>

                <Info className="size-4" />

                <AlertDescription>

                    This page displays the last imported cluster
                    configuration. Remote configuration changes
                    will be available in Phase C.

                </AlertDescription>

            </Alert>

            {/* GENERAL CONFIGURATION */}

            <Card>

                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">

                    <div className="space-y-1">

                        <CardTitle>
                            General Configuration
                        </CardTitle>

                        <CardDescription>
                            Cluster identity and deployment settings.
                        </CardDescription>

                    </div>

                    <Button variant="outline" asChild>

                        <a
                            href="https://cloud.mongodb.com"
                            target="_blank"
                            rel="noopener noreferrer"
                        >

                            <ExternalLink className="mr-2 size-4" />

                            Atlas Console

                        </a>

                    </Button>

                </CardHeader>

                <CardContent>

                    <dl className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

                        <AtlasDetailField label="Cluster Name">

                            {cluster.clusterName}

                        </AtlasDetailField>

                        <AtlasDetailField label="Deployment Type">

                            <AtlasDeploymentTypeBadge
                                deploymentType={cluster.deploymentType}
                            />

                        </AtlasDetailField>

                        <AtlasDetailField label="Cluster Type">

                            {formatAtlasEnum(cluster.clusterType)}

                        </AtlasDetailField>

                        <AtlasDetailField label="Provider">

                            <AtlasProviderBadge
                                provider={cluster.providerName}
                            />

                        </AtlasDetailField>

                        <AtlasDetailField label="Region">

                            {cluster.regionName || "Unknown"}

                        </AtlasDetailField>

                        <AtlasDetailField label="Instance Size">

                            {cluster.instanceSize || "Unknown"}

                        </AtlasDetailField>

                        <AtlasDetailField label="MongoDB Version">

                            {cluster.mongoDbVersion || "Unknown"}

                        </AtlasDetailField>

                        <AtlasDetailField label="Disk Size">

                            {formatAtlasStorage(cluster.diskSizeGb)}

                        </AtlasDetailField>

                        <AtlasDetailField label="Cluster State">

                            {formatAtlasEnum(cluster.stateName)}

                        </AtlasDetailField>

                        <AtlasDetailField label="Atlas Cluster ID">

                            <AtlasCopyableId
                                value={cluster.clusterId}
                                maxLength={24}
                            />

                        </AtlasDetailField>

                        <AtlasDetailField label="Local Cluster ID">

                            <AtlasCopyableId
                                value={cluster.id}
                                maxLength={24}
                            />

                        </AtlasDetailField>

                        <AtlasDetailField label="Local Project ID">

                            <AtlasCopyableId
                                value={cluster.projectId}
                                maxLength={24}
                            />

                        </AtlasDetailField>

                    </dl>

                </CardContent>

            </Card>

            {/* REPLICATION */}

            <ConfigurationCard
                title="Replication Specifications"
                description="Imported shard, region and replica node configuration."
            >

                <ReplicationSpecifications
                    value={cluster.replicationSpecs}
                />

            </ConfigurationCard>

            {/* AUTO SCALING */}

            <ConfigurationCard
                title="Auto Scaling"
                description="Cluster-level scaling configuration when reported. Regional settings are shown under replication."
            >

                <AutoScalingDetails
                    value={cluster.autoScaling}
                />

            </ConfigurationCard>

            {/* BACKUP */}

            <ConfigurationCard
                title="Backup Configuration"
                description="Last imported backup and recovery settings."
            >

                <dl className="grid gap-5 sm:grid-cols-2">

                    <AtlasDetailField label="Cloud Backup">

                        {formatAtlasBoolean(cluster.backupEnabled)}

                    </AtlasDetailField>

                    <AtlasDetailField label="Point-in-time Recovery">

                        {formatAtlasBoolean(cluster.pitEnabled)}

                    </AtlasDetailField>

                </dl>

            </ConfigurationCard>

            {/* PROTECTION */}

            <ConfigurationCard
                title="Lifecycle & Protection"
            >

                <dl className="grid gap-5 sm:grid-cols-2">

                    <AtlasDetailField label="Termination Protection">

                        {formatAtlasBoolean(
                            cluster.terminationProtectionEnabled,
                        )}

                    </AtlasDetailField>

                    <AtlasDetailField label="Paused">

                        {formatAtlasBoolean(
                            cluster.paused,
                            "Paused",
                            "Not paused",
                        )}

                    </AtlasDetailField>

                </dl>

            </ConfigurationCard>

            <AtlasPendingFeature
                title="Modify Cluster Configuration"
                description="Update supported cluster settings through the MongoDB Atlas Administration API."
                icon={Settings}
                features={[
                    "Instance Size",
                    "MongoDB Version",
                    "Disk Configuration",
                    "Auto Scaling",
                    "Replication",
                    "Termination Protection",
                ]}
            />

        </div>
    );
}
