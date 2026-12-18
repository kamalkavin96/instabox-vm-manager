"""
Stage 4: Format nested Java annotation arrays.

Supports:
    @Table
    @UniqueConstraint
    @Index
    @AttributeOverrides
    @JoinColumns
    @NamedQueries
    @NamedEntityGraphs

Scalar arrays such as:

    columnNames = {"account_id", "device_id"}

remain compact.
"""

from formatter_config import ANNOTATION_ARGUMENT_INDENT

from formatter_common import (
    ANNOTATION_TYPES,
    UNICODE_ESCAPE,
    apply_edits,
    has_sensitive_content,
    indent_at,
    inline,
    parse,
    spaces,
    text,
    verified,
    walk,
)


# ==========================================================
# CONFIGURATION
# ==========================================================

ARRAY_TYPE = "element_value_array_initializer"


# ==========================================================
# CHECK ANNOTATION ARRAY
# ==========================================================

def annotation_array(node):

    if node.type != ARRAY_TYPE:
        return False

    children = node.named_children

    return bool(children) and all(
        child.type in ANNOTATION_TYPES
        for child in children
    )


# ==========================================================
# CHECK WHETHER ANNOTATION REQUIRES EXPANSION
# ==========================================================

def needs_expansion(annotation):

    return any(
        annotation_array(node)
        for node in walk(annotation)
    )


# ==========================================================
# FORMAT NESTED ANNOTATION ARRAY
# ==========================================================

def array_lines(source, array, indent, prefix):

    elements = array.named_children

    comma_count = sum(
        child.type == ","
        for child in array.children
    )

    trailing_comma = (
        comma_count == len(elements)
    )

    if comma_count not in {
        len(elements) - 1,
        len(elements),
    }:

        raise RuntimeError(
            "Unexpected annotation array separators"
        )

    opening = prefix.rstrip()

    if opening:
        opening += b" "

    lines = [
        spaces(indent)
        + opening
        + b"{"
    ]

    for index, element in enumerate(elements):

        part = nested_annotation_lines(
            source,
            element,
            indent + ANNOTATION_ARGUMENT_INDENT,
        )

        if (
            index < len(elements) - 1
            or trailing_comma
        ):

            part[-1] += b","

        lines.extend(part)

    lines.append(
        spaces(indent) + b"}"
    )

    return lines


# ==========================================================
# FORMAT ANNOTATION ARGUMENT
# ==========================================================

def argument_lines(source, argument, indent):

    value = argument

    prefix = b""

    # Handle named annotation arguments.
    #
    # Example:
    # indexes = { ... }

    if argument.type == "element_value_pair":

        value = argument.child_by_field_name(
            "value"
        )

        if value is None:

            return [
                spaces(indent)
                + inline(
                    text(source, argument)
                )
            ]

        prefix = inline(
            source[
                argument.start_byte:
                value.start_byte
            ]
        )

    # Expand arrays containing nested annotations.

    if annotation_array(value):

        return array_lines(
            source,
            value,
            indent,
            prefix,
        )

    # Handle deeply nested annotations recursively.

    if (
        value.type in ANNOTATION_TYPES
        and needs_expansion(value)
    ):

        part = nested_annotation_lines(
            source,
            value,
            indent,
        )

        if prefix:

            part[0] = (
                spaces(indent)
                + prefix
                + b" "
                + part[0][indent:]
            )

        return part

    # Preserve scalar arrays, strings, class names,
    # enum values and regular annotation arguments.

    return [
        spaces(indent)
        + inline(
            text(source, argument)
        )
    ]


# ==========================================================
# FORMAT NESTED ANNOTATION
# ==========================================================

def nested_annotation_lines(
    source,
    annotation,
    indent,
):

    arguments = annotation.child_by_field_name(
        "arguments"
    )

    # Keep ordinary inner annotations compact.
    #
    # Example:
    # @Index(name = "...", columnList = "...")

    if (
        arguments is None
        or not needs_expansion(annotation)
    ):

        return [
            spaces(indent)
            + inline(
                text(source, annotation)
            )
        ]

    # Extract annotation name.
    #
    # Example:
    # @Table

    prefix = source[
        annotation.start_byte:
        arguments.start_byte
    ].strip()

    lines = [
        spaces(indent)
        + prefix
        + b"("
    ]

    values = arguments.named_children

    for index, argument in enumerate(values):

        part = argument_lines(
            source,
            argument,
            indent + ANNOTATION_ARGUMENT_INDENT,
        )

        if index < len(values) - 1:

            part[-1] += b","

        lines.extend(part)

    lines.append(
        spaces(indent) + b")"
    )

    return lines


# ==========================================================
# FORMAT ANNOTATIONS IN JAVA SOURCE
# ==========================================================

def format_annotations(source):

    # Avoid affecting Java Unicode escape preprocessing.

    if UNICODE_ESCAPE.search(source):
        return source

    # Skip files without relevant annotation syntax.

    if b"@" not in source or b"{" not in source:
        return source

    tree = parse(source)

    edits = []

    covered_until = -1

    # Process outer annotations before nested annotations.
    # This prevents overlapping source modifications.

    for node in walk(tree.root_node):

        if (
            node.type not in ANNOTATION_TYPES
            or node.start_byte < covered_until
        ):

            continue

        if not needs_expansion(node):
            continue

        # Preserve comments and multiline literals.

        if has_sensitive_content(node):
            continue

        indent = indent_at(
            source,
            node.start_byte,
        )

        lines = nested_annotation_lines(
            source,
            node,
            indent,
        )

        # The first line's original indentation exists
        # outside the replacement range.

        lines[0] = lines[0][indent:]

        replacement = b"\n".join(lines)

        original = text(
            source,
            node,
        )

        if replacement != original:

            edits.append(
                (
                    node.start_byte,
                    node.end_byte,
                    replacement,
                )
            )

        covered_until = node.end_byte

    formatted = apply_edits(
        source,
        edits,
    )

    # Validate Java syntax and confirm the formatting
    # did not change the original Java token sequence.

    return verified(
        source,
        formatted,
    )


# ==========================================================
# MAIN
# ==========================================================

if __name__ == "__main__":

    from run_formatter import main

    raise SystemExit(
        main(default_stage="annotations")
    )