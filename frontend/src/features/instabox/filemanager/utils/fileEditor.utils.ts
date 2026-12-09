import {
    getExtension,
} from "./fileManager.utils";

const LANGUAGE_MAP: Record<string, string> = {

    java: "java",

    kt: "kotlin",

    kts: "kotlin",

    py: "python",

    js: "javascript",

    jsx: "javascript",

    ts: "typescript",

    tsx: "typescript",

    json: "json",

    yaml: "yaml",

    yml: "yaml",

    xml: "xml",

    html: "html",

    htm: "html",

    css: "css",

    scss: "scss",

    sql: "sql",

    sh: "shell",

    bash: "shell",

    md: "markdown",

    ini: "ini",

    conf: "ini",

    properties: "ini",

    go: "go",

    rs: "rust",

    c: "c",

    cpp: "cpp",

    h: "cpp",

    hpp: "cpp",

    cs: "csharp",

    php: "php",

    rb: "ruby",

    toml: "ini",

    svg: "xml",

    txt: "plaintext",

    log: "plaintext",
};

export function getEditorLanguage(
    fileName: string
): string {

    if (fileName.toLowerCase() === "dockerfile") {

        return "dockerfile";
    }

    return LANGUAGE_MAP[getExtension(fileName)]
        || "plaintext";
}

export function getTextByteSize(
    content: string
): number {

    return new TextEncoder()
        .encode(content)
        .length;
}

export function getLineCount(
    content: string
): number {

    return content.split(/\r\n|\r|\n/).length;
}

export function getLineEnding(
    content: string
): "CRLF" | "LF" {

    return content.includes("\r\n")
        ? "CRLF"
        : "LF";
}

export function convertLineEnding(

    content: string,

    ending: "CRLF" | "LF"

): string {

    const normalized =
        content.replace(/\r\n|\r/g, "\n");

    return ending === "CRLF"

        ? normalized.replace(/\n/g, "\r\n")

        : normalized;
}

export function hasUnsavedChanges(

    original: string,

    current: string

): boolean {

    return original !== current;
}