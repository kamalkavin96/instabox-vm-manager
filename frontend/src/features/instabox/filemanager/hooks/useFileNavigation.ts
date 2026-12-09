import {
    useCallback,
    useMemo,
    useState,
} from "react";

import {
    getBreadcrumbs,
    getParentPath,
    normalizePath,
    validateRemotePath,
} from "../utils/fileManager.utils";

interface NavigationState {

    history: string[];

    index: number;
}

interface Options {

    initialPath: string;

    homePath?: string;

    rootPath?: string;
}

export function useFileNavigation({

    initialPath,

    homePath = "/",

    rootPath = "/",

}: Options) {

    const [state, setState] =
        useState<NavigationState>(() => ({

            history: [
                normalizePath(initialPath),
            ],

            index: 0,
        }));

    const currentPath =
        state.history[state.index];

    const canGoBack = state.index > 0;

    const canGoForward =
        state.index < state.history.length - 1;

    const canGoUp = currentPath !== rootPath;

    // ========================================================
    // NAVIGATE
    // ========================================================

    const navigate = useCallback((path: string) => {

        const error = validateRemotePath(path);

        if (error) {

            throw new Error(error);
        }

        const target = normalizePath(path);

        setState((previous) => {

            if (
                previous.history[previous.index] === target
            ) {

                return previous;
            }

            const history = [

                ...previous.history.slice(
                    0,
                    previous.index + 1
                ),

                target,
            ];

            return {
                history,
                index: history.length - 1,
            };
        });

    }, []);

    // ========================================================
    // BACK
    // ========================================================

    const goBack = useCallback(() => {

        setState((previous) => ({

            ...previous,

            index: Math.max(
                previous.index - 1,
                0
            ),
        }));

    }, []);

    // ========================================================
    // FORWARD
    // ========================================================

    const goForward = useCallback(() => {

        setState((previous) => ({

            ...previous,

            index: Math.min(
                previous.index + 1,
                previous.history.length - 1
            ),
        }));

    }, []);

    // ========================================================
    // PARENT
    // ========================================================

    const goUp = useCallback(() => {

        if (currentPath !== rootPath) {

            navigate(
                getParentPath(currentPath)
            );
        }

    }, [currentPath, rootPath, navigate]);

    // ========================================================
    // HOME
    // ========================================================

    const goHome = useCallback(() => {

        navigate(homePath);

    }, [homePath, navigate]);

    // ========================================================
    // ROOT
    // ========================================================

    const goRoot = useCallback(() => {

        navigate(rootPath);

    }, [rootPath, navigate]);

    // ========================================================
    // RESET
    // ========================================================

    const reset = useCallback((path: string) => {

        setState({

            history: [
                normalizePath(path),
            ],

            index: 0,
        });

    }, []);

    const breadcrumbs = useMemo(

        () => getBreadcrumbs(currentPath),

        [currentPath]
    );

    return {

        currentPath,

        breadcrumbs,

        history: state.history,

        historyIndex: state.index,

        canGoBack,

        canGoForward,

        canGoUp,

        navigate,

        goBack,

        goForward,

        goUp,

        goHome,

        goRoot,

        reset,
    };
}