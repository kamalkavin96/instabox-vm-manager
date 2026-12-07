import { useState } from "react";

import {
    Plus,
    Trash2,
    Save,
    Loader2,
    ArrowUp,
    ArrowDown,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
    CardFooter,
} from "@/components/ui/card";

interface Props {
    title: string;
    description: string;
    values: string[];
    placeholder?: string;
    disabled?: boolean;
    onSave: (values: string[]) => Promise<unknown>;
}

export default function DnsListEditor({
    title,
    description,
    values,
    placeholder,
    disabled,
    onSave,
}: Props) {

    const [draft, setDraft] =
        useState<string[] | null>(null);

    const [input, setInput] = useState("");

    const [loading, setLoading] = useState(false);

    const items = draft ?? values;

    const dirty =
        JSON.stringify(items) !== JSON.stringify(values);

    const addItem = () => {

        const value = input.trim();

        if (!value) return;

        if (items.includes(value)) {

            toast.warning("Value already exists");

            return;
        }

        setDraft([...items, value]);

        setInput("");
    };

    const removeItem = (index: number) => {

        setDraft(
            items.filter((_, position) => position !== index)
        );
    };

    const moveItem = (index: number, offset: number) => {

        const target = index + offset;

        if (target < 0 || target >= items.length) return;

        const next = [...items];

        [next[index], next[target]] =
            [next[target], next[index]];

        setDraft(next);
    };

    const save = async () => {

        if (!dirty || loading || disabled) return;

        if (!window.confirm(`Replace ${title.toLowerCase()}?`)) {
            return;
        }

        setLoading(true);

        try {

            await onSave(items);

            setDraft(null);

            toast.success(`${title} updated`);

        } catch {

            toast.error(
                "Unable to confirm update. Synchronize before retrying."
            );

        } finally {

            setLoading(false);
        }
    };

    return (
        <Card>

            <CardHeader>

                <CardTitle>
                    {title}
                </CardTitle>

                <CardDescription>
                    {description}
                </CardDescription>

            </CardHeader>

            <CardContent className="space-y-4">

                <div className="flex gap-2">

                    <Input
                        value={input}
                        disabled={disabled || loading}
                        placeholder={placeholder}
                        onChange={event =>
                            setInput(event.target.value)
                        }
                        onKeyDown={event => {

                            if (event.key === "Enter") {

                                event.preventDefault();

                                addItem();
                            }
                        }}
                    />

                    <Button
                        variant="outline"
                        disabled={
                            disabled ||
                            loading ||
                            !input.trim()
                        }
                        onClick={addItem}
                    >
                        <Plus className="size-4" />
                        Add
                    </Button>

                </div>

                <div className="space-y-2">

                    {items.length === 0 && (

                        <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                            No values configured.
                        </div>

                    )}

                    {items.map((value, index) => (

                        <div
                            key={`${value}-${index}`}
                            className="flex items-center gap-2 rounded-lg border p-3"
                        >

                            <span className="min-w-0 flex-1 break-all font-mono text-sm">
                                {value}
                            </span>

                            <Button
                                size="icon"
                                variant="ghost"
                                disabled={
                                    disabled ||
                                    loading ||
                                    index === 0
                                }
                                onClick={() =>
                                    moveItem(index, -1)
                                }
                            >
                                <ArrowUp className="size-4" />
                            </Button>

                            <Button
                                size="icon"
                                variant="ghost"
                                disabled={
                                    disabled ||
                                    loading ||
                                    index === items.length - 1
                                }
                                onClick={() =>
                                    moveItem(index, 1)
                                }
                            >
                                <ArrowDown className="size-4" />
                            </Button>

                            <Button
                                size="icon"
                                variant="ghost"
                                disabled={disabled || loading}
                                onClick={() =>
                                    removeItem(index)
                                }
                            >
                                <Trash2 className="size-4 text-destructive" />
                            </Button>

                        </div>

                    ))}

                </div>

            </CardContent>

            <CardFooter className="justify-end gap-2 border-t pt-4">

                <Button
                    variant="outline"
                    disabled={!dirty || loading}
                    onClick={() => {

                        setDraft(null);

                        setInput("");
                    }}
                >
                    Reset
                </Button>

                <Button
                    disabled={!dirty || loading || disabled}
                    onClick={save}
                >
                    {loading
                        ? <Loader2 className="size-4 animate-spin" />
                        : <Save className="size-4" />}

                    Save Changes
                </Button>

            </CardFooter>

        </Card>
    );
}