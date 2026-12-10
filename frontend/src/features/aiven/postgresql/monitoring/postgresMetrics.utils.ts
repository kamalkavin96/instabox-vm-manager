export interface PostgresMetricPoint {
    timestamp: number;
    value: number;
}

export interface PostgresMetricSeries {
    id: string;
    name: string;
    unit: string | null;
    points: PostgresMetricPoint[];
}

export interface PostgresMetricStatistics {
    latest: number;
    minimum: number;
    maximum: number;
    average: number;
    count: number;
}

function asObject(
    value: unknown,
): Record<string, unknown> {

    return value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
        ? value as Record<string, unknown>
        : {};
}

function parseTimestamp(value: unknown): number | null {

    if (typeof value === "number") {

        const timestamp =
            value < 1e12 ? value * 1000 : value;

        return Number.isFinite(timestamp) &&
            Number.isFinite(new Date(timestamp).getTime())
            ? timestamp
            : null;
    }

    if (typeof value === "string") {

        if (/^\d+(\.\d+)?$/.test(value)) {
            return parseTimestamp(Number(value));
        }

        const timestamp = Date.parse(value);

        return Number.isFinite(timestamp)
            ? timestamp
            : null;
    }

    return null;
}

function parseNumericValue(value: unknown): number | null {

    if (
        typeof value !== "number" &&
        typeof value !== "string"
    ) {
        return null;
    }

    if (
        typeof value === "string" &&
        value.trim() === ""
    ) {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : null;
}

export function formatMetricName(name: string): string {

    return name
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (character) =>
            character.toUpperCase(),
        );
}

export function formatMetricValue(
    value: number,
    unit?: string | null,
): string {

    if (!Number.isFinite(value)) {
        return "—";
    }

    const formatted = new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 2,
    }).format(value);

    return unit
        ? `${formatted} ${unit}`
        : formatted;
}

export function normalizeMetricPoints(
    values: unknown[],
): PostgresMetricPoint[] {

    const points = new Map<number, number>();

    for (const item of values) {

        let rawTimestamp: unknown;
        let rawValue: unknown;

        if (Array.isArray(item)) {

            rawTimestamp = item[0];
            rawValue = item[1];

        } else {

            const object = asObject(item);

            rawTimestamp =
                object.timestamp ??
                object.time ??
                object.x;

            rawValue =
                object.value ??
                object.y;
        }

        const timestamp =
            parseTimestamp(rawTimestamp);

        const value =
            parseNumericValue(rawValue);

        if (timestamp !== null && value !== null) {
            points.set(timestamp, value);
        }
    }

    return Array.from(
        points,
        ([timestamp, value]) => ({
            timestamp,
            value,
        }),
    ).sort((first, second) =>
        first.timestamp - second.timestamp,
    );
}

export function parsePostgresMetrics(
    metrics: unknown,
): PostgresMetricSeries[] {

    const result: PostgresMetricSeries[] = [];

    function addSeries(
        name: string,
        path: string[],
        values: unknown[],
        unit: string | null,
    ) {

        const points = normalizeMetricPoints(values);

        if (points.length === 0) return;

        result.push({
            id: JSON.stringify(path),
            name: formatMetricName(name),
            unit,
            points,
        });
    }

    function visit(
        value: unknown,
        path: string[],
        inheritedUnit: string | null = null,
        depth = 0,
    ) {

        if (depth > 12 || value == null) return;

        const name = path.join(" / ") || "Metric";

        if (Array.isArray(value)) {

            const points = normalizeMetricPoints(value);

            if (points.length > 0) {

                addSeries(
                    name,
                    path,
                    value,
                    inheritedUnit,
                );

                return;
            }

            value.forEach((item, index) => {

                const object = asObject(item);

                const label =
                    typeof object.name === "string"
                        ? object.name
                        : String(index + 1);

                visit(
                    item,
                    [...path, label, String(index)],
                    inheritedUnit,
                    depth + 1,
                );
            });

            return;
        }

        if (typeof value !== "object") return;

        const object = asObject(value);

        const unit =
            typeof object.unit === "string"
                ? object.unit
                : inheritedUnit;

        // Support column-based time-series responses.

        if (
            Array.isArray(object.columns) &&
            Array.isArray(object.values)
        ) {

            const columns = object.columns;

            const timeIndex = columns.findIndex(
                (column) =>
                    column === "time" ||
                    column === "timestamp",
            );

            if (timeIndex >= 0) {

                columns.forEach((column, index) => {

                    if (
                        index === timeIndex ||
                        typeof column !== "string"
                    ) return;

                    const rows = (
                        object.values as unknown[]
                    ).filter(Array.isArray);

                    const values = rows.map((row) => [
                        row[timeIndex],
                        row[index],
                    ]);

                    addSeries(
                        `${name} / ${column}`,
                        [...path, column],
                        values,
                        unit,
                    );
                });

                return;
            }
        }

        // Support timestamp-keyed numeric objects.

        const entries = Object.entries(object);

        const timestampEntries = entries.filter(
            ([key, item]) =>
                /^\d{10,13}$/.test(key) &&
                parseNumericValue(item) !== null,
        );

        if (
            timestampEntries.length > 0 &&
            timestampEntries.length === entries.length
        ) {

            addSeries(
                name,
                path,
                timestampEntries,
                unit,
            );

            return;
        }

        // Inspect nested metric collections.

        for (const [key, item] of entries) {

            if (
                item === null ||
                typeof item !== "object"
            ) continue;

            visit(
                item,
                [...path, key],
                unit,
                depth + 1,
            );
        }
    }

    visit(metrics, []);

    return result;
}

export function getMetricStatistics(
    points: readonly PostgresMetricPoint[],
): PostgresMetricStatistics | null {

    if (points.length === 0) return null;

    let minimum = Infinity;
    let maximum = -Infinity;
    let total = 0;

    for (const point of points) {

        minimum = Math.min(minimum, point.value);
        maximum = Math.max(maximum, point.value);

        total += point.value;
    }

    return {
        latest: points[points.length - 1].value,
        minimum,
        maximum,
        average: total / points.length,
        count: points.length,
    };
}

export function sampleMetricPoints(
    points: readonly PostgresMetricPoint[],
    maximumPoints = 500,
): readonly PostgresMetricPoint[] {

    if (maximumPoints < 2) return points;

    if (points.length <= maximumPoints) {
        return points;
    }

    const result: PostgresMetricPoint[] = [];

    const step =
        (points.length - 1) / (maximumPoints - 1);

    for (let index = 0; index < maximumPoints; index++) {

        result.push(
            points[Math.round(index * step)],
        );
    }

    return result;
}