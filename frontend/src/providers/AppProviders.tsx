import type { ReactNode } from "react";

import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";

import { TooltipProvider } from "@/components/ui/tooltip"

import { store } from "@/store/store";
import ThemeProvider from "./ThemeProvider";

import { Toaster } from "@/components/ui/sonner";

interface AppProvidersProps {
    children: ReactNode;
}

export default function AppProviders({
    children,
}: AppProvidersProps) {
    return (
        <Provider store={store}>
            <BrowserRouter>
                <ThemeProvider>
                    <TooltipProvider delayDuration={200}>
                        {children}

                        <Toaster
                            position="bottom-right"
                            richColors
                        />
                    </TooltipProvider>
                </ThemeProvider>
            </BrowserRouter>
        </Provider>
    );
}