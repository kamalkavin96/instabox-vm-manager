import { Skeleton } from "@/components/ui/skeleton";

export default function MachineDetailsSkeleton() {

    return (
        <div className="
            flex h-full min-h-0 min-w-0
            flex-col gap-3 overflow-hidden
        ">

            <Skeleton className="h-16 w-full shrink-0" />

            <Skeleton className="h-10 w-full shrink-0" />

            <div className="
                grid shrink-0 grid-cols-1 gap-3
                sm:grid-cols-2 xl:grid-cols-4
            ">
                {Array.from(
                    { length: 4 },
                    (_, index) => (
                        <Skeleton
                            key={index}
                            className="h-24 w-full"
                        />
                    )
                )}
            </div>

            <Skeleton className="min-h-0 w-full flex-1" />

        </div>
    );
}