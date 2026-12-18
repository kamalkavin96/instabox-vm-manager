import os
import re
import shutil
import subprocess
import tempfile

from pathlib import Path
from datetime import datetime


# ==========================================================
# CONFIGURATION
# ==========================================================

ROOT_DIR = Path.cwd()

BACKUP_DIR = (
    ROOT_DIR
    / ".java-format-backups"
    / datetime.now().strftime("%Y%m%d-%H%M%S-%f")
)

EXCLUDED_DIRS = {
    ".git",
    ".idea",
    ".gradle",
    ".java-format-backups",
    "target",
    "build",
    "out",
    "bin",
    "node_modules",
    "generated",
    "generated-sources",
    "generated-test-sources",
}

FORMATTER = shutil.which("google-java-format")


# ==========================================================
# PROTECT JAVA STRINGS AND COMMENTS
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

def compact_source(source):

    # Avoid altering Java Unicode escape processing.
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
# FIND ALL JAVA FILES
# ==========================================================

def find_java_files():

    for directory, subdirectories, filenames in os.walk(ROOT_DIR):

        subdirectories[:] = [
            name
            for name in subdirectories
            if name not in EXCLUDED_DIRS
            and not name.startswith(".")
            and not (Path(directory) / name).is_symlink()
        ]

        for filename in filenames:

            if filename.endswith(".java"):

                file_path = Path(directory) / filename

                if not file_path.is_symlink():
                    yield file_path


# ==========================================================
# BUILD FORMATTER COMMAND
# ==========================================================

def build_formatter_command():

    result = subprocess.run(
        [FORMATTER, "--help"],
        capture_output=True,
        encoding="utf-8",
    )

    help_text = result.stdout + result.stderr

    command = [
        FORMATTER,
        "--aosp",
        "--skip-removing-unused-imports",
        "--skip-reflowing-long-strings",
        "--skip-javadoc-formatting",
    ]

    # Use additional options only when the installed
    # formatter version supports them.

    if "--max-line-length" in help_text:
        command.append("--max-line-length=120")

    if "--cleanup" in help_text:
        command.append("--cleanup=false")

    if "--skip-reordering-modifiers" in help_text:
        command.append("--skip-reordering-modifiers")

    command.append("-")

    return command


# ==========================================================
# RUN JAVA FORMATTER
# ==========================================================

def run_formatter(command, source):

    result = subprocess.run(
        command,
        input=source,
        capture_output=True,
        encoding="utf-8",
        timeout=120,
    )

    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip())

    if source.strip() and not result.stdout.strip():
        raise RuntimeError("Formatter returned empty source")

    return result.stdout


# ==========================================================
# WRITE FORMATTED FILE SAFELY
# ==========================================================

def write_file(file_path, content):

    temporary_path = None

    try:

        with tempfile.NamedTemporaryFile(
            dir=file_path.parent,
            prefix=".java-format-",
            delete=False,
        ) as temporary_file:

            temporary_path = Path(temporary_file.name)

            temporary_file.write(
                content.encode("utf-8")
            )

        shutil.copymode(
            file_path,
            temporary_path,
        )

        os.replace(
            temporary_path,
            file_path,
        )

    finally:

        if temporary_path and temporary_path.exists():
            temporary_path.unlink()


# ==========================================================
# FORMAT INDIVIDUAL JAVA FILE
# ==========================================================

def format_java_file(file_path, command):

    relative_path = file_path.relative_to(ROOT_DIR)

    original_bytes = file_path.read_bytes()

    original = original_bytes.decode("utf-8")

    source = original.replace("\r\n", "\n")

    compacted = compact_source(source)

    try:

        formatted = run_formatter(
            command,
            compacted,
        )

    except RuntimeError:

        # If compact formatting fails, retry using
        # the original source.

        if compacted == source:
            raise

        print(f"[RETRY] {relative_path}")

        formatted = run_formatter(
            command,
            source,
        )

    # Preserve Windows line endings when applicable.

    if (
        b"\r\n" in original_bytes
        and b"\n" not in original_bytes.replace(b"\r\n", b"")
    ):
        formatted = formatted.replace("\n", "\r\n")

    # Skip files that are already formatted.

    if formatted == original:
        return False

    # Backup the original file.

    backup_file = BACKUP_DIR / relative_path

    backup_file.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    shutil.copy2(
        file_path,
        backup_file,
    )

    # Immediately update the actual Java file.

    write_file(
        file_path,
        formatted,
    )

    return True


# ==========================================================
# MAIN
# ==========================================================

def main():

    if FORMATTER is None:

        print("ERROR: google-java-format is not installed.")
        print("Install using:")
        print("brew install google-java-format")

        return 1

    command = build_formatter_command()

    java_files = sorted(find_java_files())

    total = len(java_files)

    formatted = 0
    unchanged = 0
    failed = 0

    failed_files = []

    print("=" * 80)
    print("JAVA RECURSIVE FORMATTER")
    print("=" * 80)
    print(f"Project directory : {ROOT_DIR}")
    print(f"Java files        : {total}")
    print(f"Formatter         : {FORMATTER}")
    print("=" * 80)

    for index, file_path in enumerate(java_files, start=1):

        relative_path = file_path.relative_to(ROOT_DIR)

        try:

            changed = format_java_file(
                file_path,
                command,
            )

            if changed:

                formatted += 1

                print(
                    f"[{index}/{total}] "
                    f"[FORMATTED] {relative_path}",
                    flush=True,
                )

            else:

                unchanged += 1

                print(
                    f"[{index}/{total}] "
                    f"[UNCHANGED] {relative_path}",
                    flush=True,
                )

        except Exception as exception:

            failed += 1

            failed_files.append(
                (relative_path, str(exception))
            )

            print(
                f"[{index}/{total}] "
                f"[FAILED] {relative_path}",
                flush=True,
            )

            print(f"ERROR: {exception}")

            # Continue formatting other files.
            continue

    print()
    print("=" * 80)
    print("FORMATTING SUMMARY")
    print("=" * 80)
    print(f"Total Java files : {total}")
    print(f"Formatted        : {formatted}")
    print(f"Unchanged        : {unchanged}")
    print(f"Failed           : {failed}")

    if formatted > 0:
        print(f"Backup directory : {BACKUP_DIR}")

    if failed_files:

        print()
        print("=" * 80)
        print("FAILED FILES")
        print("=" * 80)

        for file_path, error in failed_files:

            print(f"\nFile: {file_path}")
            print(f"Error: {error}")

    print()
    print("=" * 80)
    print("FORMATTING COMPLETED")
    print("=" * 80)

    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())