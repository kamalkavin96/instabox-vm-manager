import { Settings } from "lucide-react";

import AppPageHeader from "@/components/common/AppPageHeader";
import { Button } from "@/components/ui/button";

import { useTheme } from "@/hooks/useTheme";
import { APP_CONFIG } from "@/config/appConfig";

export default function SettingsPage() {

    const { theme, setTheme } = useTheme();

    return (
        <>
            <AppPageHeader
                title="Application Settings"
                subtitle="Manage application preferences"
                icon={<Settings size={22} />}
            />

            <div className="max-w-3xl space-y-5">

                <section className="rounded-md border p-5">

                    <h2 className="mb-3 font-semibold">
                        Application Information
                    </h2>

                    <div className="space-y-2 text-sm">

                        <div>
                            Name: {APP_CONFIG.name}
                        </div>

                        <div>
                            Version: {APP_CONFIG.version}
                        </div>

                    </div>

                </section>

                <section className="rounded-md border p-5">

                    <h2 className="font-semibold">
                        Appearance
                    </h2>

                    <p className="mb-4 text-sm text-muted-foreground">
                        Choose your preferred application theme.
                    </p>

                    <div className="flex flex-wrap gap-2">

                        {(["light", "dark", "system"] as const)
                            .map((item) => (
                                <Button
                                    key={item}
                                    variant={
                                        theme === item
                                            ? "default"
                                            : "outline"
                                    }
                                    onClick={() => setTheme(item)}
                                >
                                    {item.toUpperCase()}
                                </Button>
                            ))}

                    </div>

                </section>

            </div>
        </>
    );
}