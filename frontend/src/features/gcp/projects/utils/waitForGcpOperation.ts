import type {
    GcpOperation,
} from "../types/gcpProject.types";

const sleep = (milliseconds: number) =>
    new Promise<void>((resolve) => {
        setTimeout(resolve, milliseconds);
    });

export async function waitForGcpOperation(

    initialOperation: GcpOperation,

    fetchOperation: (
        operationName: string
    ) => Promise<GcpOperation>,

    timeout = 120000,

    interval = 2000,

): Promise<GcpOperation> {

    const startedAt = Date.now();

    let operation = initialOperation;

    while (!operation.done) {

        if (Date.now() - startedAt >= timeout) {

            throw new Error(
                `Operation is still running: ${operation.name}. ` +
                "Check its status before retrying."
            );
        }

        if (!operation.name) {

            throw new Error(
                "Google Cloud returned no operation name"
            );
        }

        await sleep(interval);

        operation = await fetchOperation(
            operation.name
        );
    }

    if (operation.error) {

        throw new Error(
            operation.error.message
        );
    }

    return operation;
}