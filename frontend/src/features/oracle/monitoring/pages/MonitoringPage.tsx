import { useEffect, useState } from "react";

const MONITORING_URL =
    import.meta.env.VITE_ORACLE_MONITORING_URL ||
    "http://137.131.38.172:3001/status/oracle-services";

function getCurrentTheme(): "dark" | "light" {
    return document.documentElement.classList.contains("dark")
        ? "dark"
        : "light";
}

export default function MonitoringPage() {

    const [theme, setTheme] = useState(getCurrentTheme);

    useEffect(() => {

        const observer = new MutationObserver(() => {
            setTheme(getCurrentTheme());
        });

        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["class"],
        });

        return () => observer.disconnect();

    }, []);

    const url = new URL(
        MONITORING_URL,
        window.location.origin
    );

    url.searchParams.set("embedded", "true");
    url.searchParams.set("theme", theme);

    return (
        <iframe
            src={url.toString()}
            title="Oracle Services Monitoring"
            className="block h-[calc(100%+2.5rem)] w-[calc(100%+2.5rem)] max-w-none -m-5 border-0"
            allowFullScreen
            referrerPolicy="no-referrer"
        />
    );
}