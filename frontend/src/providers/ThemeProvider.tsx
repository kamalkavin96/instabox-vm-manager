import {
    useEffect,
    useState,
    type ReactNode,
} from "react";

import {
    ThemeContext,
    type Theme,
} from "@/contexts/ThemeContext";

interface ThemeProviderProps {
    children: ReactNode;
}

export default function ThemeProvider({
    children,
}: ThemeProviderProps) {

    const [theme, setTheme] = useState<Theme>(() => {
        const saved = localStorage.getItem("app-theme");

        return saved === "light" ||
            saved === "dark" ||
            saved === "system"
            ? saved
            : "system";
    });

    useEffect(() => {
        const root = document.documentElement;

        const media = window.matchMedia(
            "(prefers-color-scheme: dark)"
        );

        const applyTheme = () => {
            const activeTheme =
                theme === "system"
                    ? media.matches
                        ? "dark"
                        : "light"
                    : theme;

            root.classList.remove("light", "dark");
            root.classList.add(activeTheme);
        };

        applyTheme();

        localStorage.setItem("app-theme", theme);

        media.addEventListener("change", applyTheme);

        return () => {
            media.removeEventListener(
                "change",
                applyTheme
            );
        };
    }, [theme]);

    return (
        <ThemeContext.Provider
            value={{ theme, setTheme }}
        >
            {children}
        </ThemeContext.Provider>
    );
}