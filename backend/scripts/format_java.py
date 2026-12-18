import argparse
import os
import re
import shutil
import subprocess

from datetime import datetime
from pathlib import Path


# ==========================================================
# CONFIGURATION
# ==========================================================

EXCLUDED_DIRS = {
    "target",
    "build",
    "out",
    "bin",
    "node_modules",
    "generated",
    "generated-sources",
    "generated-test-sources",
}

LINE_LENGTH = 120

FORMATTER_ARGS = [
    "--aosp",
    f"--max-line-length={LINE_LENGTH}",
    "--cleanup=false",
    "--skip-removing-unused-imports",
    "--skip-reflowing-long-strings",
    "--skip-javadoc-formatting",
    "--skip-reordering-modifiers",
    "-",
]


# ==========================================================
# PROTECT STRINGS, TEXT BLOCKS AND COMMENTS
# ==========================================================

JAVA_PATTERN = re.compile(
    r'(?P<protected>//[^\n]*|/\*[\s\S]*?\*/|'
    r'"""(?:\\[\s\S]|(?!""")[\s\S])*"""|'
    r'"(?:\\.|[^"\\\n])*"|'
    r"'(?:\\.|[^'\\\n])*')|"
    r'(?P<blank>^[ \t]*\n)',
    re.MULTILINE,
)


# ==========================================================
# REMOVE UNNECESSARY BLANK LINES
# ==========================================================

def compact_source(source: str) -> str:

    # Java Unicode escapes can affect lexical parsing.
    # Leave those files to the Java formatter.
    if re.search(r"\\u+[0-9a-fA-F]{4}", source):
        return source

    return JAVA_PATTERN.sub(
        lambda match: (
            ""
            if match.group("blank") is not None
            else match.group(0)
        ),
        source,
    )


# ==========================================================
# FIND JAVA FILES RECURSIVELY
# ==========================================================

def find_java_files(root: Path):

    for current_dir, directories, files in os.walk(root):

        directories[:] = sorted(
            directory
            for directory in directories
            if directory not in EXCLUDED_DIRS
            and not directory.startswith(".")
            and not (Path(current_dir) / directory).is_symlink()
        )

        for filename in sorted(files):

            if not filename.endswith(".java"):
                continue

            file_path = Path(current_dir) / filename

            if not file_path.is_symlink():
                yield file_path


# ==========================================================
# FORMAT JAVA SOURCE
# ==========================================================

def format_java_source(formatter: str, source: str) -> str:

    compacted = compact_source(source)

    result = subprocess.run(
        [formatter, *FORMATTER_ARGS],
        input=compacted,
        capture_output=True,
        encoding="utf-8",
    )

    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip())

    return result.stdout


# ==========================================================
# MAIN
# ==========================================================

def main():

    parser = argparse.ArgumentParser(
        description="Recursively format Java source files."
    )

    parser.add_argument(
        "directory",
        nargs="?",
        default=".",
        help="Root directory to format",
    )

    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview changes without modifying files",
    )

    args = parser.parse_args()

    root = Path(args.directory).resolve()

    if not root.is_dir():
        parser.error(f"Directory not found: {root}")

    formatter = shutil.which("google-java-format")

    if formatter is None:
        parser.error(
            "google-java-format is not installed. "
            "Run: brew install google-java-format"
        )

    java_files = list(find_java_files(root))

    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")

    backup_dir = (
        root / ".java-format-backups" / timestamp
    )

    changes = []
    unchanged = 0
    failed = 0

    print("=" * 70)
    print("JAVA SOURCE FORMATTER")
    print("=" * 70)
    print(f"Root directory : {root}")
    print(f"Java files     : {len(java_files)}")
    print(f"Line length    : {LINE_LENGTH}")
    print(f"Dry run        : {args.dry_run}")
    print("=" * 70)

    # Prepare all changes before updating any source file.
    for file_path in java_files:

        relative_path = file_path.relative_to(root)

        try:

            original_bytes = file_path.read_bytes()
            original = original_bytes.decode("utf-8")

            source = original.replace("\r\n", "\n")

            formatted = format_java_source(
                formatter,
                source,
            )

            # Preserve CRLF when the original file uses CRLF.
            if (
                b"\r\n" in original_bytes
                and b"\n" not in original_bytes.replace(b"\r\n", b"")
            ):
                formatted = formatted.replace("\n", "\r\n")

            if formatted == original:

                unchanged += 1

                print(
                    f"[UNCHANGED] {relative_path}"
                )

                continue

            changes.append(
                (file_path, relative_path, formatted)
            )

            print(
                f"[{'WOULD FORMAT' if args.dry_run else 'READY'}] "
                f"{relative_path}"
            )

        except Exception as exception:

            failed += 1

            print(f"[FAILED] {relative_path}")
            print(f"         {exception}")

    formatted_count = 0

    # Do not modify anything if preflight formatting fails.
    if not args.dry_run and failed == 0:

        # Back up all affected files first.
        for file_path, relative_path, _ in changes:

            backup_file = backup_dir / relative_path

            backup_file.parent.mkdir(
                parents=True,
                exist_ok=True,
            )

            shutil.copy2(file_path, backup_file)

        # Apply changes.
        for file_path, relative_path, formatted in changes:

            file_path.write_bytes(
                formatted.encode("utf-8")
            )

            formatted_count += 1

            print(f"[FORMATTED] {relative_path}")

    elif failed > 0:

        print(
            "\nFormatting failed during preflight. "
            "No source files were modified."
        )

    # ======================================================
    # SUMMARY
    # ======================================================

    print()
    print("=" * 70)
    print("FORMATTING SUMMARY")
    print("=" * 70)
    print(f"Total files     : {len(java_files)}")
    print(f"Formatted       : {formatted_count}")
    print(f"Pending changes : {len(changes) if args.dry_run else 0}")
    print(f"Unchanged       : {unchanged}")
    print(f"Failed          : {failed}")

    if formatted_count > 0:
        print(f"Backup location : {backup_dir}")

    if args.dry_run:
        print("Dry run completed. No files modified.")

    print("=" * 70)

    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
