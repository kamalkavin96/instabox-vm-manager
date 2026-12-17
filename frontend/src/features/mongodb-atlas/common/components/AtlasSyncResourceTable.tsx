import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    formatAtlasNumber,
} from "../utils/atlasFormat.utils";

import AtlasSyncResultBadge
    from "./AtlasSyncResultBadge";

import type {
    AtlasSyncReport,
} from "../types/atlasSyncResult.types";

interface Props {

    report: AtlasSyncReport;
}

export default function AtlasSyncResourceTable({
    report,
}: Props) {

    return (
        <div className="space-y-5">

            {report.rows.length > 0 && (

                <section className="space-y-3">

                    <h3 className="font-semibold">

                        Resource Breakdown

                    </h3>

                    <div className="overflow-x-auto rounded-lg border">

                        <Table>

                            <TableHeader>

                                <TableRow>

                                    <TableHead>Resource</TableHead>

                                    <TableHead className="text-right">
                                        Created
                                    </TableHead>

                                    <TableHead className="text-right">
                                        Updated
                                    </TableHead>

                                    <TableHead className="text-right">
                                        Unavailable
                                    </TableHead>

                                    <TableHead className="text-right">
                                        Failed
                                    </TableHead>

                                </TableRow>

                            </TableHeader>

                            <TableBody>

                                {report.rows.map(row => (

                                    <TableRow key={row.resource}>

                                        <TableCell className="font-medium">

                                            {row.resource}

                                        </TableCell>

                                        <TableCell className="text-right text-emerald-500">

                                            {formatAtlasNumber(row.created)}

                                        </TableCell>

                                        <TableCell className="text-right text-blue-500">

                                            {formatAtlasNumber(row.updated)}

                                        </TableCell>

                                        <TableCell className="text-right text-amber-500">

                                            {formatAtlasNumber(row.unavailable)}

                                        </TableCell>

                                        <TableCell className="text-right text-destructive">

                                            {formatAtlasNumber(row.failed)}

                                        </TableCell>

                                    </TableRow>

                                ))}

                                <TableRow className="bg-muted/50 font-semibold">

                                    <TableCell>Total</TableCell>

                                    <TableCell className="text-right">

                                        {formatAtlasNumber(report.totals.created)}

                                    </TableCell>

                                    <TableCell className="text-right">

                                        {formatAtlasNumber(report.totals.updated)}

                                    </TableCell>

                                    <TableCell className="text-right">

                                        {formatAtlasNumber(report.totals.unavailable)}

                                    </TableCell>

                                    <TableCell className="text-right">

                                        {formatAtlasNumber(report.totals.failed)}

                                    </TableCell>

                                </TableRow>

                            </TableBody>

                        </Table>

                    </div>

                </section>

            )}

            {report.accounts.length > 0 && (

                <section className="space-y-3">

                    <h3 className="font-semibold">

                        Account Breakdown

                    </h3>

                    <div className="overflow-x-auto rounded-lg border">

                        <Table>

                            <TableHeader>

                                <TableRow>

                                    <TableHead>Account</TableHead>

                                    <TableHead>Status</TableHead>

                                    <TableHead className="text-right">
                                        Created
                                    </TableHead>

                                    <TableHead className="text-right">
                                        Updated
                                    </TableHead>

                                    <TableHead className="text-right">
                                        Unavailable
                                    </TableHead>

                                    <TableHead className="text-right">
                                        Failed
                                    </TableHead>

                                </TableRow>

                            </TableHeader>

                            <TableBody>

                                {report.accounts.map(account => (

                                    <TableRow key={account.accountId}>

                                        <TableCell>

                                            <p className="font-medium">

                                                {account.accountName}

                                            </p>

                                            <p className="max-w-36 truncate font-mono text-xs text-muted-foreground">

                                                {account.accountId}

                                            </p>

                                        </TableCell>

                                        <TableCell>

                                            <AtlasSyncResultBadge
                                                outcome={account.outcome}
                                            />

                                        </TableCell>

                                        <TableCell className="text-right">

                                            {account.created}

                                        </TableCell>

                                        <TableCell className="text-right">

                                            {account.updated}

                                        </TableCell>

                                        <TableCell className="text-right">

                                            {account.unavailable}

                                        </TableCell>

                                        <TableCell className="text-right">

                                            {account.failed}

                                        </TableCell>

                                    </TableRow>

                                ))}

                            </TableBody>

                        </Table>

                    </div>

                </section>

            )}

        </div>
    );
}
