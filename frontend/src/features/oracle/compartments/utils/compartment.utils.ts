import type {
    OracleCompartment,
} from "../types/compartment.types";

export {
    formatDate,
    copyToClipboard,
    shortenOcid,
    getErrorMessage,
} from "../../tenancies/utils/tenancy.utils";

export function getCompartmentRoute(
    tenancyId: string,
    compartmentId: string,
): string {

    return `/oracle/compartments/${encodeURIComponent(tenancyId)}/${encodeURIComponent(compartmentId)}`;
}

export function getCompartmentPath(
    compartment: OracleCompartment,
    compartments: OracleCompartment[],
): string {

    const lookup = new Map(
        compartments.map((item) => [
            item.compartmentId,
            item,
        ]),
    );

    const names: string[] = [];

    const visited = new Set<string>();

    let current: OracleCompartment | undefined = compartment;

    while (
        current &&
        !visited.has(current.compartmentId)
    ) {

        visited.add(current.compartmentId);

        names.unshift(current.name);

        current = current.parentCompartmentId
            ? lookup.get(current.parentCompartmentId)
            : undefined;
    }

    return names.join(" / ");
}

export function getDescendantIds(
    compartmentId: string,
    compartments: OracleCompartment[],
): Set<string> {

    const result = new Set<string>([compartmentId]);

    const queue = [compartmentId];

    while (queue.length > 0) {

        const parentId = queue.shift();

        compartments.forEach((item) => {

            if (
                item.parentCompartmentId === parentId &&
                !result.has(item.compartmentId)
            ) {

                result.add(item.compartmentId);
                queue.push(item.compartmentId);
            }
        });
    }

    return result;
}