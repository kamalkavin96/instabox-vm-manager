import { useMemo, useState } from "react";

import {
    FolderKanban,
    Plus,
    Search,
    Loader2,
} from "lucide-react";

import { useSearchParams } from "react-router-dom";

import AppPageHeader from "@/components/common/AppPageHeader";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    useGetGcpAccountsQuery,
} from "../../organizations/api/gcpOrganizationApi";

import {
    useGetGcpProjectsQuery,
} from "../api/gcpProjectApi";

import GcpProjectCard from "../components/GcpProjectCard";

import GcpProjectFormModal from "../components/GcpProjectFormModal";

import SyncGcpProjectsButton from "../components/SyncGcpProjectsButton";

export default function GcpProjectsPage() {

    const [searchParams, setSearchParams] =
        useSearchParams();

    const accountFilter =
        searchParams.get("accountId") || "all";

    const parentFilter =
        searchParams.get("parent") || "";

    const [search, setSearch] =
        useState("");

    const [stateFilter, setStateFilter] =
        useState("all");

    const [modalOpen, setModalOpen] =
        useState(false);

    const {

        data: projects = [],

        isLoading,

        isError,

        refetch,

    } = useGetGcpProjectsQuery();

    const { data: accounts = [] } =
        useGetGcpAccountsQuery();

    const accountNames = useMemo(() =>

        new Map(
            accounts.map((account) => [
                account.id,
                account.accountName,
            ])
        ),

        [accounts]
    );

    const filteredProjects = useMemo(() => {

        const term = search.trim().toLowerCase();

        return projects.filter((project) => {

            const matchesAccount =
                accountFilter === "all" ||
                String(project.accountId) === accountFilter;

            const matchesState =
                stateFilter === "all" ||
                project.state === stateFilter;

            const matchesParent =
                !parentFilter ||
                project.parent === parentFilter;

            const matchesSearch = [

                project.displayName,

                project.projectId,

                project.projectNumber,

                project.parent,

            ].some((value) =>
                value?.toLowerCase().includes(term)
            );

            return (
                matchesAccount &&
                matchesState &&
                matchesParent &&
                matchesSearch
            );
        });

    }, [
        projects,
        accountFilter,
        stateFilter,
        parentFilter,
        search,
    ]);

    const stats = [

        {
            title: "Total Projects",
            value: projects.length,
        },

        {
            title: "Active",
            value: projects.filter(
                (project) => project.state === "ACTIVE"
            ).length,
        },

        {
            title: "Standalone",
            value: projects.filter(
                (project) => !project.parent
            ).length,
        },

        {
            title: "Deletion Requested",
            value: projects.filter(
                (project) =>
                    project.state === "DELETE_REQUESTED"
            ).length,
        },

    ];

    return (

        <div className="space-y-6">

            <AppPageHeader
                title="Google Cloud Projects"
                subtitle="Manage projects across all registered GCP accounts"

                icon={<FolderKanban className="size-5" />}
                actions={

                    <div className="flex flex-wrap items-center gap-2">

                        <SyncGcpProjectsButton />

                        <Button
                            type="button"
                            onClick={() => setModalOpen(true)}
                        >

                            <Plus className="mr-2 size-4" />

                            Create Project

                        </Button>

                    </div>
                }
            />

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">

                {stats.map((stat) => (

                    <div
                        key={stat.title}
                        className="rounded-lg border bg-card p-4"
                    >

                        <p className="text-sm text-muted-foreground">

                            {stat.title}

                        </p>

                        <p className="mt-2 text-2xl font-semibold">

                            {stat.value}

                        </p>

                    </div>

                ))}

            </div>

            <div className="flex flex-wrap items-center gap-3">

                <div className="relative min-w-[200px] flex-1">

                    <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />

                    <Input
                        className="pl-9"
                        value={search}
                        placeholder="Search projects..."
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />

                </div>

                <select
                    className="h-9 rounded-md border bg-background px-3 text-sm"
                    value={accountFilter}
                    onChange={(event) => {

                        const next =
                            new URLSearchParams(searchParams);

                        if (event.target.value === "all") {

                            next.delete("accountId");

                        } else {

                            next.set(
                                "accountId",
                                event.target.value
                            );
                        }

                        next.delete("parent");

                        setSearchParams(next);
                    }}
                >

                    <option value="all">

                        All Accounts

                    </option>

                    {accounts.map((account) => (

                        <option
                            key={account.id}
                            value={account.id}
                        >

                            {account.accountName}

                        </option>

                    ))}

                </select>

                <select
                    className="h-9 rounded-md border bg-background px-3 text-sm"
                    value={stateFilter}
                    onChange={(event) =>
                        setStateFilter(event.target.value)
                    }
                >

                    <option value="all">All States</option>

                    <option value="ACTIVE">Active</option>

                    <option value="DELETE_REQUESTED">

                        Deletion Requested

                    </option>

                </select>

                {parentFilter && (

                    <Button
                        variant="outline"
                        onClick={() => {

                            const next =
                                new URLSearchParams(searchParams);

                            next.delete("parent");

                            setSearchParams(next);
                        }}
                    >

                        Clear Parent Filter

                    </Button>

                )}

            </div>

            {isLoading ? (

                <div className="flex justify-center p-12">

                    <Loader2 className="size-6 animate-spin" />

                </div>

            ) : isError ? (

                <div className="rounded-lg border p-8 text-center">

                    <p>Unable to load projects.</p>

                    <Button
                        className="mt-4"
                        variant="outline"
                        onClick={() => refetch()}
                    >

                        Retry

                    </Button>

                </div>

            ) : filteredProjects.length === 0 ? (

                <div className="rounded-lg border border-dashed p-12 text-center">

                    <FolderKanban className="mx-auto mb-3 size-10 text-muted-foreground" />

                    <h3 className="font-semibold">

                        No projects found

                    </h3>

                    <p className="mt-2 text-sm text-muted-foreground">

                        Synchronize your GCP accounts to discover projects.

                    </p>

                </div>

            ) : (

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">

                    {filteredProjects.map((project) => (

                        <GcpProjectCard
                            key={project.id}
                            project={project}
                            accountName={
                                accountNames.get(project.accountId)
                            }
                        />

                    ))}

                </div>

            )}

            <GcpProjectFormModal
                open={modalOpen}
                accountId={
                    accountFilter !== "all" &&
                        accounts.some(
                            (account) =>
                                String(account.id) === accountFilter
                        )
                        ? Number(accountFilter)
                        : undefined
                }
                onClose={() => setModalOpen(false)}
            />

        </div>
    );
}