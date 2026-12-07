import { useState } from "react";

import {

    Search,
    Globe,
    Loader2,
    AlertTriangle,

} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";

import {

    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,

} from "@/components/ui/dialog";

import {

    useLazySearchCloudflareDomainsQuery,
    useCheckCloudflareDomainsMutation,
    useRegisterCloudflareDomainMutation,
    useSyncCloudflareDomainMutation,

} from "../api/cloudflareDomainApi";

import type {

    DomainAvailability,
    DomainWorkflow,

} from "../types/domain.types";

import {

    formatPriceWithINR,
    getErrorMessage,

} from "../utils/domain.utils";

import {
    DomainWorkflowPanel,
} from "./DomainWorkflowPanel";

interface Props {

    accountId: string;

    open: boolean;

    onOpenChange: (open: boolean) => void;
}

export function DomainSearchModal({

    accountId,

    open,

    onOpenChange,

}: Props) {

    const [keyword, setKeyword] = useState("");

    const [selected, setSelected] =
        useState<DomainAvailability | null>(null);

    const [results, setResults] =
        useState<DomainAvailability[]>([]);

    const [autoRenew, setAutoRenew] = useState(true);

    const [confirmed, setConfirmed] = useState(false);

    const [workflow, setWorkflow] =
        useState<DomainWorkflow | null>(null);

    const [submittedDomain, setSubmittedDomain] =
        useState("");

    const [uncertain, setUncertain] = useState(false);

    const [searchDomains, searchState] =
        useLazySearchCloudflareDomainsQuery();

    const [checkDomains, checkState] =
        useCheckCloudflareDomainsMutation();

    const [registerDomain, registerState] =
        useRegisterCloudflareDomainMutation();

    const [syncDomain] =
        useSyncCloudflareDomainMutation();

    const busy =

        searchState.isFetching

        || checkState.isLoading

        || registerState.isLoading;

    const handleCheck = async (domainName: string) => {

        setSelected(null);
        setConfirmed(false);

        try {

            const result = await checkDomains({

                accountId,

                domains: [domainName],

            }).unwrap();

            setResults(result.domains ?? []);

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Domain check failed")
            );
        }
    };

    const handleSearch = async () => {

        if (!keyword.trim()) return;

        setSelected(null);
        setConfirmed(false);
        setResults([]);

        if (keyword.includes(".")) {

            await handleCheck(keyword.trim());

            return;
        }

        try {

            const response = await searchDomains({

                accountId,

                keyword: keyword.trim(),

            }).unwrap();

            // Search results are suggestions, not final prices.

            const raw = response as {
                domains?: Array<string | { name?: string }>;
            };

            const items = Array.isArray(response)
                ? response
                : raw.domains ?? [];

            const names = items.map(item =>

                typeof item === "string"
                    ? item
                    : item?.name

            ).filter(

                (name): name is string =>
                    typeof name === "string" && name.includes(".")

            ).slice(0, 20);

            if (!names.length) {

                toast.info(
                    "No suggestions found. Enter a complete domain name."
                );

                return;
            }

            const checked = await checkDomains({

                accountId,

                domains: names,

            }).unwrap();

            setResults(checked.domains ?? []);

        } catch (error) {

            toast.error(
                getErrorMessage(error, "Domain search failed")
            );
        }
    };

    const handleRegister = async () => {

        if (

            !selected?.pricing

            || !selected.registrable

            || selected.tier !== "standard"

            || !confirmed

            || workflow

            || uncertain

        ) return;

        setSubmittedDomain(selected.name);

        try {

            const response = await registerDomain({

                accountId,

                body: {

                    domainName: selected.name,

                    autoRenew,

                    expectedRegistrationCost:
                        selected.pricing.registration_cost,

                    expectedRenewalCost:
                        selected.pricing.renewal_cost,

                    currency: selected.pricing.currency,

                    confirmed: true,

                },

            }).unwrap();

            setWorkflow(response);

            toast.success(
                "Registration request submitted"
            );

        } catch (error) {

            // A network failure may occur after Cloudflare accepted
            // the purchase. Prevent immediate duplicate submissions.

            setUncertain(true);

            toast.error(
                getErrorMessage(
                    error,
                    "Unable to confirm registration request"
                )
            );
        }
    };

    const handleSucceeded = async () => {

        try {

            await syncDomain({

                accountId,

                domainName: submittedDomain,

            }).unwrap();

            toast.success(
                "Domain registration synchronized"
            );

        } catch {

            toast.warning(
                "Registration succeeded. Sync the account to refresh inventory."
            );
        }
    };

    const reset = () => {

        setKeyword("");
        setSelected(null);
        setResults([]);
        setAutoRenew(true);
        setConfirmed(false);
        setWorkflow(null);
        setSubmittedDomain("");
        setUncertain(false);

        checkState.reset();
        registerState.reset();
    };

    return (

        <Dialog
            open={open}
            onOpenChange={value => {

                if (registerState.isLoading) return;

                if (!value) reset();

                onOpenChange(value);
            }}
        >

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[850px]">

                <DialogHeader>

                    <DialogTitle className="flex items-center gap-2">

                        <Globe className="size-5" />

                        Search and Register Domains

                    </DialogTitle>

                    <DialogDescription>

                        Discover available domains and review
                        registration and renewal pricing.

                    </DialogDescription>

                </DialogHeader>

                {workflow || uncertain ? (

                    <div className="space-y-4">

                        <p className="font-medium">
                            {submittedDomain}
                        </p>

                        {uncertain && (

                            <div className="rounded-lg border border-amber-500/30 p-3 text-sm">

                                The purchase outcome is uncertain.
                                Check the registration status before
                                submitting another request.

                            </div>

                        )}

                        <DomainWorkflowPanel
                            params={{
                                accountId,
                                domainName: submittedDomain,
                            }}
                            operation="registration"
                            initialWorkflow={workflow ?? undefined}
                            onSucceeded={handleSucceeded}
                        />

                        <Button
                            variant="outline"
                            onClick={() => {

                                reset();

                                onOpenChange(false);
                            }}
                        >

                            Close

                        </Button>

                    </div>

                ) : (

                    <>

                        <form
                            className="flex gap-2"
                            onSubmit={event => {

                                event.preventDefault();

                                void handleSearch();
                            }}
                        >

                            <Input
                                placeholder="example.com or keyword"
                                value={keyword}
                                disabled={busy}
                                onChange={event =>
                                    setKeyword(event.target.value)
                                }
                            />

                            <Button
                                type="submit"
                                disabled={busy || !keyword.trim()}
                            >

                                {busy
                                    ? <Loader2 className="size-4 animate-spin" />
                                    : <Search className="size-4" />
                                }

                                Search

                            </Button>

                        </form>

                        <div className="space-y-3">

                            {results.map(domain => (

                                <div
                                    key={domain.name}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
                                >

                                    <div>

                                        <p className="font-semibold">
                                            {domain.name}
                                        </p>

                                        {domain.pricing && (

                                            <div className="mt-1 text-xs text-muted-foreground">

                                                Registration: {
                                                    formatPriceWithINR(
                                                        domain.pricing.registration_cost,
                                                        domain.pricing.currency
                                                    )
                                                }

                                                <br />

                                                Renewal: {
                                                    formatPriceWithINR(
                                                        domain.pricing.renewal_cost,
                                                        domain.pricing.currency
                                                    )
                                                }

                                            </div>

                                        )}

                                        {domain.reason && (

                                            <p className="text-xs text-muted-foreground">

                                                {domain.reason}

                                            </p>

                                        )}

                                    </div>

                                    <div className="flex items-center gap-2">

                                        <Badge variant="outline">

                                            {domain.registrable
                                                ? "Available"
                                                : "Unavailable"
                                            }

                                        </Badge>

                                        <Button
                                            size="sm"
                                            variant={
                                                selected?.name === domain.name
                                                    ? "default"
                                                    : "outline"
                                            }
                                            disabled={

                                                !domain.registrable

                                                || domain.tier !== "standard"

                                                || !domain.pricing

                                                || busy

                                            }
                                            onClick={() => {

                                                setSelected(domain);

                                                setConfirmed(false);
                                            }}
                                        >

                                            Select

                                        </Button>

                                    </div>

                                </div>

                            ))}

                        </div>

                        {selected?.pricing && (

                            <div className="space-y-4 rounded-lg border p-4">

                                <h3 className="font-semibold">

                                    Purchase Review

                                </h3>

                                <p className="font-medium">
                                    {selected.name}
                                </p>

                                <div className="flex justify-between">

                                    <span>Registration Price</span>

                                    <span className="font-semibold">

                                        {formatPriceWithINR(

                                            selected.pricing.registration_cost,

                                            selected.pricing.currency

                                        )}

                                    </span>

                                </div>

                                <div className="flex justify-between">

                                    <span>Renewal Price</span>

                                    <span>

                                        {formatPriceWithINR(

                                            selected.pricing.renewal_cost,

                                            selected.pricing.currency

                                        )}

                                    </span>

                                </div>

                                <div className="flex items-center justify-between">

                                    <span>Automatic Renewal</span>

                                    <Switch
                                        checked={autoRenew}
                                        onCheckedChange={value => {

                                            setAutoRenew(value);

                                            setConfirmed(false);
                                        }}
                                        disabled={busy}
                                    />

                                </div>

                                <div className="flex gap-2 rounded-lg bg-amber-500/10 p-3 text-sm">

                                    <AlertTriangle className="size-5 shrink-0 text-amber-600" />

                                    <p>

                                        This is a real purchase.
                                        Cloudflare will charge your
                                        default payment method.
                                        Completed registrations are
                                        non-refundable.

                                    </p>

                                </div>

                                <label className="flex items-start gap-3 text-sm">

                                    <Checkbox
                                        checked={confirmed}
                                        disabled={busy}
                                        onCheckedChange={value =>
                                            setConfirmed(value === true)
                                        }
                                    />

                                    I confirm the domain name,
                                    registration price and renewal settings.

                                </label>

                                <Button
                                    className="w-full"
                                    disabled={!confirmed || busy}
                                    onClick={handleRegister}
                                >

                                    {registerState.isLoading && (

                                        <Loader2 className="size-4 animate-spin" />

                                    )}

                                    Confirm and Register Domain

                                </Button>

                            </div>

                        )}

                    </>

                )}

            </DialogContent>

        </Dialog>

    );
}