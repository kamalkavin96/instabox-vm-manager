"""
Main Java formatter executor.

Supports:
    - Standard Java formatting
    - Normal declaration formatting
    - Record formatting
    - Nested annotation formatting
    - Recursive file discovery
    - Dry run
    - Scope filtering
    - Automatic backup
    - Safe rollback
"""

import argparse
import hashlib
import json
import os
import shutil
import sys
import tempfile

from datetime import datetime
from pathlib import Path

from formatter_config import (
    DEFAULT_ROOT,
    BACKUP_FOLDER,
    EXCLUDED_DIRS,
)

from formatter_common import (
    normalize_newlines,
    within,
    UNICODE_ESCAPE,
    parser,
)


# ==========================================================
# SHA-256 CHECKSUM
# ==========================================================

def digest(data):

    return hashlib.sha256(data).hexdigest()


# ==========================================================
# VALIDATE FILE PATH
# ==========================================================

def safe_path(root, relative):

    relative = Path(relative)

    if (
        relative.is_absolute()
        or ".." in relative.parts
    ):

        raise RuntimeError(
            f"Unsafe path: {relative}"
        )

    path = root / relative

    if (
        not within(root, path)
        or path.is_symlink()
    ):

        raise RuntimeError(
            f"Unsafe path or symbolic link: {relative}"
        )

    return path


# ==========================================================
# WRITE FILE ATOMICALLY
# ==========================================================

def atomic_write(path, content):

    path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    temporary_path = None

    try:

        with tempfile.NamedTemporaryFile(
            dir=path.parent,
            prefix=".formatter-",
            delete=False,
        ) as temporary_file:

            temporary_path = Path(
                temporary_file.name
            )

            temporary_file.write(content)

        if path.exists():

            shutil.copymode(
                path,
                temporary_path,
            )

        os.replace(
            temporary_path,
            path,
        )

    finally:

        if (
            temporary_path is not None
            and temporary_path.exists()
        ):

            temporary_path.unlink()


# ==========================================================
# FIND JAVA FILES RECURSIVELY
# ==========================================================

def find_java_files(root):

    for directory, subdirectories, filenames in os.walk(root):

        subdirectories[:] = sorted(
            name
            for name in subdirectories
            if name not in EXCLUDED_DIRS
            and not name.startswith(".")
            and not (
                Path(directory) / name
            ).is_symlink()
        )

        for filename in sorted(filenames):

            file_path = (
                Path(directory) / filename
            )

            if (
                filename.endswith(".java")
                and not file_path.is_symlink()
            ):

                yield file_path


# ==========================================================
# LOAD REQUESTED FORMATTERS
# ==========================================================

def load_formatters(stage):

    formatters = []

    # Standard Java formatter.

    if stage in {"all", "base"}:

        from format_java_1 import BaseFormatter

        base_formatter = BaseFormatter()

        print(base_formatter.version)

        formatters.append(
            (
                "base",
                base_formatter.format,
            )
        )

    # Normal Java declarations.

    if stage in {"all", "normal"}:

        from format_java_normal import format_normal

        parser()

        formatters.append(
            (
                "normal",
                format_normal,
            )
        )

    # Java record declarations.

    if stage in {"all", "records"}:

        from format_java_records import format_records

        parser()

        formatters.append(
            (
                "records",
                format_records,
            )
        )

    # Nested annotation arrays.

    if stage in {"all", "annotations"}:

        from format_java_annotations_4 import format_annotations

        parser()

        formatters.append(
            (
                "annotations",
                format_annotations,
            )
        )

    return formatters


# ==========================================================
# FORMAT JAVA SOURCE
# ==========================================================

def format_source(original, formatters):

    # Reject unsupported source encoding.

    original.decode("utf-8")

    source, crlf = normalize_newlines(
        original
    )

    formatted = source

    for stage_name, formatter in formatters:

        try:

            formatted = formatter(formatted)

        except Exception as exception:

            raise RuntimeError(
                f"{stage_name} formatting failed: "
                f"{exception}"
            ) from exception

    if formatted == source:

        return original

    # Preserve Windows CRLF line endings.

    if crlf:

        formatted = formatted.replace(
            b"\n",
            b"\r\n",
        )

    return formatted


# ==========================================================
# BACKUP MANAGER
# ==========================================================

class BackupManager:

    def __init__(self, root):

        self.root = root

        timestamp = datetime.now().strftime(
            "%Y%m%d-%H%M%S-%f"
        )

        backup_root = root / BACKUP_FOLDER

        if (
            backup_root.is_symlink()
            or not within(root, backup_root)
        ):

            raise RuntimeError(
                "Unsafe backup directory"
            )

        self.directory = (
            backup_root / timestamp
        )

        self.manifest = {
            "version": 1,
            "files": [],
        }

    def backup(
        self,
        relative_path,
        original,
        formatted,
    ):

        source_file = safe_path(
            self.root,
            relative_path,
        )

        backup_file = safe_path(
            self.directory,
            relative_path,
        )

        backup_file.parent.mkdir(
            parents=True,
            exist_ok=True,
        )

        shutil.copy2(
            source_file,
            backup_file,
        )

        if digest(backup_file.read_bytes()) != digest(original):

            raise RuntimeError(
                f"Source changed during backup: "
                f"{relative_path}"
            )

        self.manifest["files"].append({

            "path": relative_path.as_posix(),

            "before": digest(original),

            "after": digest(formatted),

        })

        manifest_file = (
            self.directory / "manifest.json"
        )

        atomic_write(
            manifest_file,
            json.dumps(
                self.manifest,
                indent=2,
            ).encode("utf-8"),
        )


# ==========================================================
# RESTORE BACKUP
# ==========================================================

def restore_backup(
    root,
    target,
    force=False,
    dry_run=False,
):

    backup_root = (
        root / BACKUP_FOLDER
    ).resolve()

    target = Path(target)

    if not target.is_absolute():

        if len(target.parts) > 1:

            target = root / target

        else:

            target = backup_root / target

    target = target.resolve()

    if not within(backup_root, target):

        raise RuntimeError(
            "Invalid backup directory"
        )

    manifest_file = (
        target / "manifest.json"
    )

    if not manifest_file.exists():

        raise RuntimeError(
            f"Backup manifest not found: {manifest_file}"
        )

    manifest = json.loads(
        manifest_file.read_text(
            encoding="utf-8"
        )
    )

    if manifest.get("version") != 1:

        raise RuntimeError(
            "Unsupported backup manifest version"
        )

    pending = []

    for item in manifest["files"]:

        relative_path = Path(
            item["path"]
        )

        source = safe_path(
            target,
            relative_path,
        )

        destination = safe_path(
            root,
            relative_path,
        )

        original = source.read_bytes()

        if digest(original) != item["before"]:

            raise RuntimeError(
                f"Corrupted backup: {relative_path}"
            )

        current_hash = (

            digest(destination.read_bytes())

            if destination.exists()

            else None
        )

        if current_hash == item["before"]:

            print(
                f"[ALREADY RESTORED] {relative_path}"
            )

            continue

        if (
            not force
            and current_hash != item["after"]
        ):

            raise RuntimeError(
                f"File changed after formatting: "
                f"{relative_path}. "
                "Use --force only if you want to "
                "discard later changes."
            )

        pending.append(
            (
                source,
                destination,
                original,
                relative_path,
            )
        )

    for (
        source,
        destination,
        original,
        relative_path,
    ) in pending:

        if not dry_run:

            atomic_write(
                destination,
                original,
            )

            shutil.copymode(
                source,
                destination,
            )

        status = (
            "WOULD RESTORE"
            if dry_run
            else "RESTORED"
        )

        print(
            f"[{status}] {relative_path}"
        )

    return 0


# ==========================================================
# MAIN
# ==========================================================

def main(
    default_stage="all",
    argv=None,
):

    argument_parser = argparse.ArgumentParser(
        description="Java source code formatter"
    )

    argument_parser.add_argument(
        "--root",
        type=Path,
        default=DEFAULT_ROOT,
        help="Java project root directory",
    )

    argument_parser.add_argument(
        "--scope",
        type=Path,
        default=Path("."),
        help="Specific project-relative directory or file",
    )

    argument_parser.add_argument(
        "--stage",
        choices=[
            "all",
            "base",
            "normal",
            "records",
            "annotations",
        ],
        default=default_stage,
    )

    argument_parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview without modifying files",
    )

    argument_parser.add_argument(
        "--check",
        action="store_true",
        help="Check formatting without modifying files",
    )

    argument_parser.add_argument(
        "--restore",
        help="Restore a previous backup",
    )

    argument_parser.add_argument(
        "--force",
        action="store_true",
        help="Force backup restoration",
    )

    argument_parser.add_argument(
        "--verbose",
        action="store_true",
        help="Display unchanged files",
    )

    args = argument_parser.parse_args(argv)

    root = args.root.resolve()

    if not root.is_dir():

        argument_parser.error(
            f"Invalid project root: {root}"
        )

    # ======================================================
    # RESTORE MODE
    # ======================================================

    if args.restore:

        if args.check:

            argument_parser.error(
                "--check cannot be combined with --restore"
            )

        return restore_backup(
            root,
            args.restore,
            args.force,
            args.dry_run,
        )

    if args.force:

        argument_parser.error(
            "--force is only supported with --restore"
        )

    # ======================================================
    # RESOLVE FORMATTING SCOPE
    # ======================================================

    scope = safe_path(
        root,
        args.scope,
    )

    if not (
        scope.is_dir()
        or (
            scope.is_file()
            and scope.suffix == ".java"
        )
    ):

        argument_parser.error(
            f"Invalid formatting scope: {scope}"
        )

    if scope.is_file():

        files = [scope]

    else:

        files = list(
            find_java_files(scope)
        )

    if not files:

        print("No Java files found.")

        return 0

    # ======================================================
    # LOAD FORMATTERS
    # ======================================================

    formatters = load_formatters(
        args.stage
    )

    dry_run = (
        args.dry_run or args.check
    )

    backup_manager = BackupManager(root)

    formatted_count = 0
    unchanged_count = 0
    skipped_count = 0
    failed_count = 0

    print("=" * 70)
    print("JAVA CODE FORMATTER")
    print("=" * 70)

    print(f"Project root : {root}")
    print(f"Scope        : {scope}")
    print(f"Stage        : {args.stage}")
    print(f"Total files  : {len(files)}")
    print(f"Dry run      : {dry_run}")

    print("=" * 70)

    # ======================================================
    # PROCESS JAVA FILES
    # ======================================================

    for index, file_path in enumerate(
        files,
        start=1,
    ):

        relative_path = file_path.relative_to(root)

        try:

            file_path = safe_path(
                root,
                relative_path,
            )

            original = file_path.read_bytes()

            # Avoid changing Java Unicode preprocessing
            # during custom formatting stages.

            if (
                args.stage != "base"
                and UNICODE_ESCAPE.search(original)
            ):

                skipped_count += 1

                print(
                    f"[{index}/{len(files)}] "
                    f"[SKIPPED] {relative_path}: Unicode escapes"
                )

                continue

            formatted = format_source(
                original,
                formatters,
            )

            if formatted == original:

                unchanged_count += 1

                if args.verbose:

                    print(
                        f"[{index}/{len(files)}] "
                        f"[UNCHANGED] {relative_path}"
                    )

                continue

            if not dry_run:

                # Do not overwrite concurrent source edits.

                if file_path.read_bytes() != original:

                    raise RuntimeError(
                        "Source changed during formatting"
                    )

                backup_manager.backup(
                    relative_path,
                    original,
                    formatted,
                )

                if file_path.read_bytes() != original:

                    raise RuntimeError(
                        "Source changed during backup"
                    )

                atomic_write(
                    file_path,
                    formatted,
                )

            formatted_count += 1

            status = (

                "WOULD FORMAT"

                if dry_run

                else "FORMATTED"
            )

            print(
                f"[{index}/{len(files)}] "
                f"[{status}] {relative_path}",
                flush=True,
            )

        except Exception as exception:

            failed_count += 1

            print(
                f"[{index}/{len(files)}] "
                f"[FAILED] {relative_path}: "
                f"{exception}",
                flush=True,
            )

            continue

    # ======================================================
    # SUMMARY
    # ======================================================

    print()
    print("=" * 70)
    print("FORMATTING SUMMARY")
    print("=" * 70)

    print(f"Total files : {len(files)}")

    print(
        f"{'Would format' if dry_run else 'Formatted'} "
        f": {formatted_count}"
    )

    print(f"Unchanged   : {unchanged_count}")
    print(f"Skipped     : {skipped_count}")
    print(f"Failed      : {failed_count}")

    if backup_manager.manifest["files"]:

        print(
            f"Backup      : "
            f"{backup_manager.directory.relative_to(root)}"
        )

        print(
            f"Rollback    : "
            f"--restore {backup_manager.directory.name}"
        )

    if dry_run:

        print("No source files were modified.")

    print("=" * 70)

    return int(

        bool(failed_count)

        or bool(
            args.check
            and (
                formatted_count
                or skipped_count
            )
        )
    )


# ==========================================================
# ENTRY POINT
# ==========================================================

if __name__ == "__main__":

    try:

        raise SystemExit(main())

    except Exception as exception:

        print(
            f"ERROR: {exception}",
            file=sys.stderr,
        )

        raise SystemExit(1)