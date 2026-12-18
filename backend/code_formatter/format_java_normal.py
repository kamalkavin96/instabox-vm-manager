import argparse
import os
import re
import shutil
import tempfile

from datetime import datetime
from pathlib import Path

from tree_sitter import Language, Parser

import tree_sitter_java


# ==========================================================
# CONFIGURATION
# ==========================================================

PARSER = Parser(
    Language(tree_sitter_java.language())
)

METHOD_PARAMETER_INDENT = 8
ANNOTATION_ARGUMENT_INDENT = 4

MAX_LINE_LENGTH = 120
ANNOTATION_LINE_LENGTH = 80

MULTILINE_PARAMETER_COUNT = 4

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

DECLARATION_TYPES = {
    "class_declaration",
    "interface_declaration",
    "enum_declaration",
    "record_declaration",
    "annotation_type_declaration",
    "field_declaration",
    "method_declaration",
    "constructor_declaration",
    "compact_constructor_declaration",
    "constant_declaration",
    "annotation_type_element_declaration",
}

METHOD_TYPES = {
    "method_declaration",
    "constructor_declaration",
}

FIELD_TYPES = {
    "field_declaration",
    "constant_declaration",
}

BODY_TYPES = {
    "class_body",
    "interface_body",
    "annotation_type_body",
    "enum_body_declarations",
}


# ==========================================================
# GENERAL UTILITIES
# ==========================================================

def walk(node):

    yield node

    for child in node.children:
        yield from walk(child)


def text(source, node):

    return source[node.start_byte:node.end_byte]


def spaces(count):

    return b" " * count


def single_line(value):

    return re.sub(
        rb"[ \t]*\n[ \t]*",
        b" ",
        value,
    ).strip()


def indentation(source, position):

    line_start = source.rfind(
        b"\n",
        0,
        position,
    ) + 1

    prefix = source[line_start:position]

    leading = re.match(
        rb"[ \t]*",
        prefix,
    ).group()

    return len(leading.expandtabs(4))


def contains_protected_content(node):

    for child in walk(node):

        if child.type in {
            "line_comment",
            "block_comment",
        }:
            return True

        if (
            child.type in PROTECTED_TYPES
            and child.start_point[0] != child.end_point[0]
        ):
            return True

    return False


# ==========================================================
# JAVA TOKEN VALIDATION
# ==========================================================

def token_signature(source, node):

    if (
        node.type in PROTECTED_TYPES
        or not node.children
    ):

        yield (
            node.type,
            text(source, node),
        )

        return

    for child in node.children:

        yield from token_signature(
            source,
            child,
        )


# ==========================================================
# GET LEADING ANNOTATIONS
# ==========================================================

def get_annotations(node):

    modifiers = next(
        (
            child
            for child in node.children
            if child.type == "modifiers"
        ),
        None,
    )

    if modifiers is None:
        return []

    if contains_protected_content(modifiers):
        return []

    annotations = []

    encountered_modifier = False

    for child in modifiers.children:

        if child.type in ANNOTATION_TYPES:

            # Do not reorder annotations appearing
            # after other modifiers.

            if encountered_modifier:
                return []

            annotations.append(child)

        else:

            encountered_modifier = True

    return annotations


# ==========================================================
# FORMAT ANNOTATION
# ==========================================================

def format_annotation(source, annotation, indent):

    original = single_line(
        text(source, annotation)
    )

    arguments = annotation.child_by_field_name(
        "arguments"
    )

    if arguments is None:

        return [
            spaces(indent) + original
        ]

    argument_nodes = arguments.named_children

    if (
        indent + len(original)
        <= ANNOTATION_LINE_LENGTH
        or len(argument_nodes) <= 1
    ):

        return [
            spaces(indent) + original
        ]

    name = source[
        annotation.start_byte:arguments.start_byte
    ].strip()

    lines = [
        spaces(indent) + name + b"("
    ]

    argument_indent = (
        indent + ANNOTATION_ARGUMENT_INDENT
    )

    for index, argument in enumerate(argument_nodes):

        argument_text = single_line(
            text(source, argument)
        )

        comma = (
            b","
            if index < len(argument_nodes) - 1
            else b""
        )

        lines.append(
            spaces(argument_indent)
            + argument_text
            + comma
        )

    lines.append(
        spaces(indent) + b")"
    )

    return lines


# ==========================================================
# FORMAT CLASS, FIELD AND METHOD ANNOTATIONS
# ==========================================================

def declaration_annotation_edit(source, node):

    annotations = get_annotations(node)

    if not annotations:
        return None

    first = annotations[0]
    last = annotations[-1]

    line_start = source.rfind(
        b"\n",
        0,
        first.start_byte,
    ) + 1

    # Only format annotations starting a declaration.

    if source[line_start:first.start_byte].strip():
        return None

    indent = indentation(
        source,
        first.start_byte,
    )

    remainder = source[last.end_byte:]

    whitespace = re.match(
        rb"[ \t\r\n]*",
        remainder,
    ).group()

    end = last.end_byte + len(whitespace)

    # Preserve comments between annotations and declarations.

    if source[end:end + 2] in {
        b"//",
        b"/*",
    }:
        return None

    lines = []

    for annotation in annotations:

        lines.extend(
            format_annotation(
                source,
                annotation,
                indent,
            )
        )

    if not lines:
        return None

    # Existing leading indentation is outside the edit.

    lines[0] = lines[0][indent:]

    replacement = (
        b"\n".join(lines)
        + b"\n"
        + spaces(indent)
    )

    return (
        first.start_byte,
        end,
        replacement,
    )


# ==========================================================
# FORMAT INDIVIDUAL METHOD PARAMETER
# ==========================================================

def format_parameter(source, parameter, indent):

    annotations = get_annotations(parameter)

    lines = []

    if annotations:

        for annotation in annotations:

            lines.extend(
                format_annotation(
                    source,
                    annotation,
                    indent,
                )
            )

        declaration = source[
            annotations[-1].end_byte:
            parameter.end_byte
        ]

        lines.append(
            spaces(indent)
            + single_line(declaration)
        )

    else:

        lines.append(
            spaces(indent)
            + single_line(
                text(source, parameter)
            )
        )

    return lines


# ==========================================================
# FORMAT METHODS AND CONSTRUCTORS
# ==========================================================

def method_parameter_edit(source, node):

    parameters = node.child_by_field_name(
        "parameters"
    )

    if parameters is None:
        return None

    if contains_protected_content(parameters):
        return None

    parameter_nodes = parameters.named_children

    if not parameter_nodes:
        return None

    if any(
        parameter.type not in {
            "formal_parameter",
            "spread_parameter",
            "receiver_parameter",
        }
        for parameter in parameter_nodes
    ):
        return None

    has_annotations = any(
        get_annotations(parameter)
        for parameter in parameter_nodes
    )

    original = text(
        source,
        parameters,
    )

    estimated_length = (
        parameters.start_point[1]
        + len(single_line(original))
    )

    needs_multiline = (
        has_annotations
        or len(parameter_nodes)
        >= MULTILINE_PARAMETER_COUNT
        or estimated_length > MAX_LINE_LENGTH
        or b"\n" in original
    )

    if not needs_multiline:
        return None

    base_indent = indentation(
        source,
        node.start_byte,
    )

    parameter_indent = (
        base_indent + METHOD_PARAMETER_INDENT
    )

    lines = [b"("]

    for index, parameter in enumerate(
        parameter_nodes
    ):

        parameter_lines = format_parameter(
            source,
            parameter,
            parameter_indent,
        )

        if index < len(parameter_nodes) - 1:

            parameter_lines[-1] += b","

        lines.extend(parameter_lines)

    lines.append(
        spaces(base_indent) + b")"
    )

    return (
        parameters.start_byte,
        parameters.end_byte,
        b"\n".join(lines),
    )


# ==========================================================
# IMPORT GROUPING
# ==========================================================

def import_group(source, node):

    value = text(source, node)

    match = re.match(
        rb"import\s+(static\s+)?([\w$]+)",
        value,
    )

    if not match:
        return None

    return (
        bool(match.group(1)),
        match.group(2),
    )


def import_spacing_edits(source, root):

    imports = [
        child
        for child in root.children
        if child.type == "import_declaration"
    ]

    edits = []

    for previous, current in zip(
        imports,
        imports[1:],
    ):

        gap = source[
            previous.end_byte:current.start_byte
        ]

        # Do not modify import groups containing comments.

        if gap.strip():
            continue

        previous_group = import_group(
            source,
            previous,
        )

        current_group = import_group(
            source,
            current,
        )

        if (
            previous_group is None
            or current_group is None
        ):
            continue

        replacement = (
            b"\n"
            if previous_group == current_group
            else b"\n\n"
        )

        if gap != replacement:

            edits.append(
                (
                    previous.end_byte,
                    current.start_byte,
                    replacement,
                )
            )

    return edits


# ==========================================================
# CLASS MEMBER SPACING
# ==========================================================

def member_spacing_edits(source, body):

    members = [
        child
        for child in body.named_children
        if child.type not in {
            "line_comment",
            "block_comment",
        }
    ]

    edits = []

    for previous, current in zip(
        members,
        members[1:],
    ):

        if (
            previous.type not in DECLARATION_TYPES
            or current.type not in DECLARATION_TYPES
        ):
            continue

        gap = source[
            previous.end_byte:current.start_byte
        ]

        if gap.strip() or b"\n" not in gap:
            continue

        both_simple_fields = (
            previous.type in FIELD_TYPES
            and current.type in FIELD_TYPES
            and not get_annotations(previous)
            and not get_annotations(current)
        )

        current_indent = gap.rsplit(
            b"\n",
            1,
        )[-1]

        replacement = (
            b"\n"
            if both_simple_fields
            else b"\n\n"
        ) + current_indent

        if gap != replacement:

            edits.append(
                (
                    previous.end_byte,
                    current.start_byte,
                    replacement,
                )
            )

    return edits


# ==========================================================
# APPLY SOURCE EDITS
# ==========================================================

def apply_edits(source, edits):

    last_position = len(source)

    for start, end, replacement in sorted(
        edits,
        key=lambda edit: (
            edit[0],
            edit[1],
        ),
        reverse=True,
    ):

        if end > last_position:

            raise RuntimeError(
                "Overlapping formatting edits"
            )

        source = (
            source[:start]
            + replacement
            + source[end:]
        )

        last_position = start

    return source


# ==========================================================
# FORMAT COMPLETE JAVA FILE
# ==========================================================

def format_java(source):

    original_tree = PARSER.parse(source)

    if original_tree.root_node.has_error:

        raise RuntimeError(
            "Unable to parse existing Java source"
        )

    original_tokens = list(
        token_signature(
            source,
            original_tree.root_node,
        )
    )

    edits = []

    # First pass: annotations and method signatures.

    for node in walk(original_tree.root_node):

        if node.type in DECLARATION_TYPES:

            edit = declaration_annotation_edit(
                source,
                node,
            )

            if edit is not None:
                edits.append(edit)

        if node.type in METHOD_TYPES:

            edit = method_parameter_edit(
                source,
                node,
            )

            if edit is not None:
                edits.append(edit)

    formatted = apply_edits(
        source,
        edits,
    )

    # Second pass: imports and class member spacing.

    tree = PARSER.parse(formatted)

    if tree.root_node.has_error:

        raise RuntimeError(
            "Invalid syntax after declaration formatting"
        )

    spacing_edits = import_spacing_edits(
        formatted,
        tree.root_node,
    )

    for node in walk(tree.root_node):

        if node.type in BODY_TYPES:

            spacing_edits.extend(
                member_spacing_edits(
                    formatted,
                    node,
                )
            )

    formatted = apply_edits(
        formatted,
        spacing_edits,
    )

    # Final syntax and token verification.

    final_tree = PARSER.parse(formatted)

    if final_tree.root_node.has_error:

        raise RuntimeError(
            "Invalid syntax after formatting"
        )

    formatted_tokens = list(
        token_signature(
            formatted,
            final_tree.root_node,
        )
    )

    if original_tokens != formatted_tokens:

        raise RuntimeError(
            "Formatting changed Java tokens. "
            "Original file preserved."
        )

    return formatted


# ==========================================================
# FIND JAVA FILES
# ==========================================================

def find_java_files(root):

    for directory, subdirectories, filenames in os.walk(root):

        subdirectories[:] = [
            name
            for name in subdirectories
            if name not in EXCLUDED_DIRS
            and not name.startswith(".")
            and not (Path(directory) / name).is_symlink()
        ]

        for filename in filenames:

            if filename.endswith(".java"):

                file_path = (
                    Path(directory) / filename
                )

                if not file_path.is_symlink():
                    yield file_path


# ==========================================================
# WRITE FILE SAFELY
# ==========================================================

def write_file(file_path, content):

    temporary_path = None

    try:

        with tempfile.NamedTemporaryFile(
            dir=file_path.parent,
            delete=False,
        ) as temporary_file:

            temporary_path = Path(
                temporary_file.name
            )

            temporary_file.write(content)

        shutil.copymode(
            file_path,
            temporary_path,
        )

        os.replace(
            temporary_path,
            file_path,
        )

    finally:

        if (
            temporary_path is not None
            and temporary_path.exists()
        ):

            temporary_path.unlink()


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

    root = Path(
        args.directory
    ).resolve()

    if not root.is_dir():

        parser.error("Invalid directory")

    backup_dir = (
        root
        / ".java-normal-format-backups"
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

            # Avoid affecting Java Unicode preprocessing.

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

            # Preserve CRLF for Windows source files.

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

                write_file(
                    file_path,
                    formatted,
                )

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
    print("ADVANCED JAVA FORMATTING SUMMARY")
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