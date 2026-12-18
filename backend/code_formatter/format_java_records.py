import argparse
import os
import re
import shutil

from datetime import datetime
from pathlib import Path

from tree_sitter import Language, Parser

import tree_sitter_java


# ==========================================================
# CONFIGURATION
# ==========================================================

JAVA_LANGUAGE = Language(tree_sitter_java.language())

PARSER = Parser(JAVA_LANGUAGE)

COMPONENT_INDENT = 8
ANNOTATION_ARGUMENT_INDENT = 4

CLOSING_PAREN_INDENT = 4
RECORD_BODY_INDENT = 8

ANNOTATION_LINE_LENGTH = 80

ANNOTATION_TYPES = {
    "annotation",
    "marker_annotation",
}

PROTECTED_TYPES = {
    "string_literal",
    "character_literal",
    "text_block",
    "line_comment",
    "block_comment",
}

EXCLUDED_DIRS = {
    "target",
    "build",
    "out",
    "bin",
    "generated",
    "generated-sources",
    "generated-test-sources",
    "node_modules",
}


# ==========================================================
# SYNTAX TREE UTILITIES
# ==========================================================

def walk(node):

    yield node

    for child in node.children:
        yield from walk(child)


def get_text(source, node):

    return source[node.start_byte:node.end_byte]


def get_indent(source, position):

    line_start = source.rfind(b"\n", 0, position) + 1

    line = source[line_start:position]

    indentation = re.match(rb"[ \t]*", line).group()

    return len(indentation.expandtabs(4))


def record_indent(source, record):

    keyword = next(
        (
            child
            for child in record.children
            if child.type == "record"
        ),
        record,
    )

    return get_indent(source, keyword.start_byte)


def single_line(value):

    return re.sub(
        rb"[ \t]*\n[ \t]*",
        b" ",
        value,
    ).strip()


def spaces(count):

    return b" " * count


# ==========================================================
# VALIDATE THAT JAVA TOKENS ARE PRESERVED
# ==========================================================

def token_signature(source, node):

    if node.type in PROTECTED_TYPES or not node.children:

        yield (
            node.type,
            get_text(source, node),
        )

        return

    for child in node.children:

        yield from token_signature(source, child)


# ==========================================================
# FORMAT ANNOTATIONS
# ==========================================================

def format_annotation(source, annotation, indentation):

    raw = single_line(
        get_text(source, annotation)
    )

    arguments = annotation.child_by_field_name(
        "arguments"
    )

    if arguments is None:

        return [
            spaces(indentation) + raw
        ]

    argument_nodes = arguments.named_children

    if (
        indentation + len(raw) <= ANNOTATION_LINE_LENGTH
        or len(argument_nodes) <= 1
    ):

        return [
            spaces(indentation) + raw
        ]

    annotation_name = source[
        annotation.start_byte:arguments.start_byte
    ].strip()

    lines = [
        spaces(indentation)
        + annotation_name
        + b"("
    ]

    for index, argument in enumerate(argument_nodes):

        argument_text = single_line(
            get_text(source, argument)
        )

        comma = (
            b","
            if index < len(argument_nodes) - 1
            else b""
        )

        lines.append(
            spaces(
                indentation
                + ANNOTATION_ARGUMENT_INDENT
            )
            + argument_text
            + comma
        )

    lines.append(
        spaces(indentation) + b")"
    )

    return lines


# ==========================================================
# FORMAT RECORD COMPONENT
# ==========================================================

def format_component(source, component, indentation):

    lines = []

    modifiers = next(
        (
            child
            for child in component.children
            if child.type == "modifiers"
        ),
        None,
    )

    annotations = []

    if modifiers is not None:

        annotations = [
            child
            for child in modifiers.children
            if child.type in ANNOTATION_TYPES
        ]

    # Preserve uncommon modifiers rather than
    # accidentally removing them.

    if (
        modifiers is not None
        and annotations
        and all(
            child.type in ANNOTATION_TYPES
            for child in modifiers.children
        )
    ):

        for annotation in annotations:

            lines.extend(
                format_annotation(
                    source,
                    annotation,
                    indentation,
                )
            )

        declaration = source[
            modifiers.end_byte:component.end_byte
        ]

        lines.append(
            spaces(indentation)
            + single_line(declaration)
        )

        return lines, True

    lines.append(
        spaces(indentation)
        + single_line(
            get_text(source, component)
        )
    )

    return lines, False


# ==========================================================
# FORMAT RECORD PARAMETERS
# ==========================================================

def format_record_parameters(source, record):

    parameters = record.child_by_field_name(
        "parameters"
    )

    if parameters is None:
        return None

    # Do not rewrite complex headers containing comments
    # or multiline literals.

    for node in walk(parameters):

        if node.type in {
            "line_comment",
            "block_comment",
        }:
            return None

        if (
            node.type in PROTECTED_TYPES
            and node.start_point[0] != node.end_point[0]
        ):
            return None

    components = parameters.named_children

    if not components:
        return None

    if any(
        component.type not in {
            "formal_parameter",
            "spread_parameter",
        }
        for component in components
    ):
        return None

    base_indent = record_indent(
        source,
        record,
    )

    indentation = (
        base_indent + COMPONENT_INDENT
    )

    lines = [
        b"(",
        b"",
    ]

    for index, component in enumerate(components):

        component_lines, has_annotations = (
            format_component(
                source,
                component,
                indentation,
            )
        )

        is_last = index == len(components) - 1

        if not is_last:

            component_lines[-1] += b","

        lines.extend(component_lines)

        # Add a blank line after annotated components.

        if has_annotations and not is_last:

            lines.append(b"")

    lines.append(
        spaces(
            base_indent + CLOSING_PAREN_INDENT
        )
        + b")"
    )

    return (
        parameters.start_byte,
        parameters.end_byte,
        b"\n".join(lines),
    )


# ==========================================================
# APPLY RECORD HEADER FORMATTING
# ==========================================================

def format_record_headers(source):

    tree = PARSER.parse(source)

    edits = []

    for node in walk(tree.root_node):

        if node.type != "record_declaration":
            continue

        edit = format_record_parameters(
            source,
            node,
        )

        if edit is not None:

            edits.append(edit)

    # Apply from the last position to the first
    # so source offsets remain valid.

    for start, end, replacement in sorted(
        edits,
        key=lambda edit: edit[0],
        reverse=True,
    ):

        source = (
            source[:start]
            + replacement
            + source[end:]
        )

    return source


# ==========================================================
# FORMAT RECORD BODY INDENTATION
# ==========================================================

def format_record_bodies(source):

    tree = PARSER.parse(source)

    lines = source.split(b"\n")

    indentation_changes = [
        0 for _ in lines
    ]

    for record in walk(tree.root_node):

        if record.type != "record_declaration":
            continue

        body = record.child_by_field_name("body")

        if body is None:
            continue

        members = [
            child
            for child in body.named_children
            if child.type not in {
                "line_comment",
                "block_comment",
            }
        ]

        if not members:
            continue

        # Preserve multiline comments, text blocks
        # and embedded SQL.

        contains_protected_multiline = any(
            node.type in PROTECTED_TYPES
            and node.start_point[0] != node.end_point[0]
            for node in walk(body)
        )

        if contains_protected_multiline:
            continue

        first_line = body.start_point[0] + 1
        closing_line = body.end_point[0]

        if closing_line <= first_line:
            continue

        if any(
            member.start_point[0] < first_line
            for member in members
        ):
            continue

        # The closing brace must be on its own line.

        closing_column = body.end_point[1] - 1

        if lines[closing_line][:closing_column].strip():
            continue

        base_indent = record_indent(source, record)

        current_indent = get_indent(
            source,
            members[0].start_byte,
        )

        target_indent = (
            base_indent + RECORD_BODY_INDENT
        )

        difference = (
            target_indent - current_indent
        )

        if difference == 0:
            continue

        if difference < 0 and any(
            line.strip()
            and not line.startswith(
                spaces(-difference)
            )
            for line in lines[first_line:closing_line]
        ):
            continue

        for index in range(
            first_line,
            closing_line,
        ):

            if lines[index].strip():

                indentation_changes[index] += difference

    for index, difference in enumerate(
        indentation_changes
    ):

        if difference > 0:

            lines[index] = (
                spaces(difference)
                + lines[index]
            )

        elif difference < 0:

            if lines[index].startswith(
                spaces(-difference)
            ):

                lines[index] = (
                    lines[index][-difference:]
                )

    return b"\n".join(lines)


# ==========================================================
# FORMAT COMPLETE JAVA SOURCE
# ==========================================================

def format_java(source):

    if b"record" not in source:
        return source

    original_tree = PARSER.parse(source)

    if original_tree.root_node.has_error:

        raise RuntimeError(
            "Existing Java syntax could not be parsed"
        )

    original_tokens = list(
        token_signature(
            source,
            original_tree.root_node,
        )
    )

    formatted = format_record_headers(source)

    formatted = format_record_bodies(formatted)

    formatted_tree = PARSER.parse(formatted)

    if formatted_tree.root_node.has_error:

        raise RuntimeError(
            "Formatting produced a syntax error"
        )

    formatted_tokens = list(
        token_signature(
            formatted,
            formatted_tree.root_node,
        )
    )

    # Formatting must not modify Java tokens.

    if original_tokens != formatted_tokens:

        raise RuntimeError(
            "Formatting changed Java tokens. "
            "Original file preserved."
        )

    return formatted


# ==========================================================
# FIND JAVA FILES RECURSIVELY
# ==========================================================

def find_java_files(root):

    for directory, subdirectories, files in os.walk(root):

        subdirectories[:] = [
            name
            for name in subdirectories
            if name not in EXCLUDED_DIRS
            and not name.startswith(".")
            and not (Path(directory) / name).is_symlink()
        ]

        for filename in files:

            if filename.endswith(".java"):

                file_path = Path(directory) / filename

                if not file_path.is_symlink():

                    yield file_path


# ==========================================================
# MAIN
# ==========================================================

def main():

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "directory",
        nargs="?",
        default=".",
    )

    parser.add_argument(
        "--dry-run",
        action="store_true",
    )

    args = parser.parse_args()

    root = Path(args.directory).resolve()

    if not root.is_dir():

        parser.error("Invalid directory")

    backup_dir = (
        root
        / ".java-record-format-backups"
        / datetime.now().strftime(
            "%Y%m%d-%H%M%S-%f"
        )
    )

    files = sorted(
        find_java_files(root)
    )

    formatted_count = 0
    unchanged_count = 0
    failed_count = 0

    for index, file_path in enumerate(
        files,
        start=1,
    ):

        relative_path = file_path.relative_to(root)

        try:

            original = file_path.read_bytes()

            # Preserve files that use Java Unicode escapes,
            # whose preprocessing can affect Java syntax.

            if re.search(
                rb"\\u+[0-9a-fA-F]{4}",
                original,
            ):

                unchanged_count += 1

                continue

            source = original.replace(
                b"\r\n",
                b"\n",
            )

            formatted = format_java(source)

            if (
                b"\r\n" in original
                and b"\n" not in original.replace(
                    b"\r\n",
                    b"",
                )
            ):

                formatted = formatted.replace(
                    b"\n",
                    b"\r\n",
                )

            if formatted == original:

                unchanged_count += 1

                continue

            if not args.dry_run:

                backup_file = (
                    backup_dir / relative_path
                )

                backup_file.parent.mkdir(
                    parents=True,
                    exist_ok=True,
                )

                shutil.copy2(
                    file_path,
                    backup_file,
                )

                file_path.write_bytes(formatted)

            formatted_count += 1

            status = (
                "WOULD FORMAT"
                if args.dry_run
                else "FORMATTED"
            )

            print(
                f"[{index}/{len(files)}] "
                f"[{status}] {relative_path}"
            )

        except Exception as exception:

            failed_count += 1

            print(
                f"[FAILED] {relative_path}: "
                f"{exception}"
            )

    print()
    print("=" * 70)
    print("JAVA RECORD FORMATTING SUMMARY")
    print("=" * 70)
    print(f"Total files : {len(files)}")
    print(
        f"{'Would format' if args.dry_run else 'Formatted'} "
        f": {formatted_count}"
    )
    print(f"Unchanged   : {unchanged_count}")
    print(f"Failed      : {failed_count}")

    if formatted_count and not args.dry_run:

        print(f"Backup      : {backup_dir}")

    print("=" * 70)

    return 1 if failed_count else 0


if __name__ == "__main__":

    raise SystemExit(main())