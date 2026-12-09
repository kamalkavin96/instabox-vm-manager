import {
    useState,
} from "react";

import {
    ZoomIn,
    ZoomOut,
    RotateCw,
    Maximize,
    ImageOff,
} from "lucide-react";

import FileManagerButton from "../FileManagerButton";

interface ImagePreviewProps {

    src: string;

    name: string;
}

export default function ImagePreview({
    src,
    name,
}: ImagePreviewProps) {

    const [zoom, setZoom] =
        useState(100);

    const [rotation, setRotation] =
        useState(0);

    const [fit, setFit] =
        useState(true);

    const [failed, setFailed] =
        useState(false);

    const [dimensions, setDimensions] =
        useState({
            width: 0,
            height: 0,
        });

    const reset = () => {

        setZoom(100);

        setRotation(0);

        setFit(true);
    };

    const changeZoom = (amount: number) => {

        setFit(false);

        setZoom((previous) =>
            Math.min(
                400,
                Math.max(25, previous + amount)
            )
        );
    };

    return (
        <div className="flex min-h-0 flex-1 flex-col">

            {/* Preview toolbar */}

            <div className="flex shrink-0 items-center justify-center gap-2 border-b bg-muted/20 p-2">

                <FileManagerButton
                    icon={ZoomOut}
                    label="Zoom out"
                    iconOnly
                    disabled={zoom <= 25}
                    onClick={() => changeZoom(-25)}
                />

                <span className="min-w-12 text-center text-xs">
                    {fit ? "Fit" : `${zoom}%`}
                </span>

                <FileManagerButton
                    icon={ZoomIn}
                    label="Zoom in"
                    iconOnly
                    disabled={zoom >= 400}
                    onClick={() => changeZoom(25)}
                />

                <FileManagerButton
                    icon={RotateCw}
                    label="Rotate clockwise"
                    iconOnly
                    onClick={() =>
                        setRotation(
                            (previous) =>
                                (previous + 90) % 360
                        )
                    }
                />

                <FileManagerButton
                    icon={Maximize}
                    label="Fit to window"
                    iconOnly
                    active={fit}
                    onClick={reset}
                />

                <button
                    type="button"
                    className="rounded-md px-2 py-1 text-xs hover:bg-muted"
                    onClick={() => {

                        setFit(false);

                        setZoom(100);
                    }}
                >
                    Actual size
                </button>

            </div>

            {/* Image container */}

            <div className="min-h-0 flex-1 overflow-auto bg-muted/20 p-4">

                {failed ? (

                    <div className="flex h-full flex-col items-center justify-center gap-3 text-muted-foreground">

                        <ImageOff className="size-10" />

                        <p className="text-sm">
                            Unable to display image
                        </p>

                    </div>

                ) : (

                    <div className="flex min-h-full min-w-full items-center justify-center">

                        <img
                            src={src}

                            alt={name}

                            draggable={false}

                            onError={() =>
                                setFailed(true)
                            }

                            onLoad={(event) => {

                                setDimensions({
                                    width:
                                        event.currentTarget.naturalWidth,

                                    height:
                                        event.currentTarget.naturalHeight,
                                });
                            }}

                            className={
                                fit
                                    ? "max-h-[55dvh] max-w-full object-contain"
                                    : "max-w-none object-contain"
                            }

                            style={{

                                width:
                                    fit || !dimensions.width
                                        ? undefined
                                        : dimensions.width * zoom / 100,

                                transform:
                                    `rotate(${rotation}deg)`,
                            }}
                        />

                    </div>

                )}

            </div>

            {/* Image metadata */}

            <div className="flex shrink-0 items-center justify-between border-t px-3 py-2 text-xs text-muted-foreground">

                <span>
                    {dimensions.width} × {dimensions.height} px
                </span>

                <span>
                    {rotation}°
                </span>

            </div>

        </div>
    );
}