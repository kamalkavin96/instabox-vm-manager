"""
Shared utilities for all Java formatting scripts.

Provides:
    - Java syntax parsing
    - Syntax tree traversal
    - Annotation formatting
    - Indentation utilities
    - Java token validation
    - Safe source modifications
    - Line ending preservation
"""

import re

from pathlib import Path
from functools import lru_cache

from formatter_config import (
    ANNOTATION_LINE_LENGTH,
    ANNOTATION_ARGUMENT_INDENT,
)


# ==========================================================
# CONSTANTS
# ==========================================================

ANNOTATION_TYPES = {
    "annotation",
    "marker_annotation",
}

COMMENT_TYPES = {
    "line_comment",
    "block_comment",
}

LITERAL_TYPES = {
    "string_literal",
    "character_literal",
    "text_block",
}

PROTECTED_TYPES = (
    COMMENT_TYPES | LITERAL_TYPES
)

UNICODE_ESCAPE = re.compile(
    rb"\\u+[0-9a-fA-F]{4}"
)


# ==========================================================
# JAVA PARSER
# ==========================================================

@lru_cache(maxsize=1)
def parser():

    try:

        from tree_sitter import (
            Language,
            Parser,
        )

        import tree_sitter_java

    except ImportError as exception:

        raise RuntimeError(
            "Missing parser dependencies. "
            "Run setup.sh or setup.bat."
        ) from exception

    java_language = Language(
        tree_sitter_java.language()
    )

    return Parser(java_language)


# ==========================================================
# PARSE JAVA SOURCE
# ==========================================================

def parse(source):

    tree = parser().parse(source)

    if tree.root_node.has_error:

        first = next(
            (
                node
                for node in walk(tree.root_node)
                if node.type == "ERROR"
                or node.is_missing
            ),
            tree.root_node,
        )

        row, column = first.start_point

        raise RuntimeError(
            "Java syntax parser could not parse source "
            f"near line {row + 1}, "
            f"column {column + 1}"
        )

    return tree


# ==========================================================
# WALK JAVA SYNTAX TREE
# ==========================================================

def walk(node):

    stack = [node]

    while stack:

        current = stack.pop()

        yield current

        stack.extend(
            reversed(current.children)
        )


# ==========================================================
# GET SOURCE TEXT
# ==========================================================

def text(source, node):

    return source[
        node.start_byte:
        node.end_byte
    ]


# ==========================================================
# GENERATE INDENTATION
# ==========================================================

def spaces(count):

    return b" " * max(0, count)


# ==========================================================
# GET CURRENT INDENTATION
# ==========================================================

def indent_at(source, position):

    line_start = source.rfind(
        b"\n",
        0,
        position,
    ) + 1

    prefix = source[
        line_start:position
    ]

    leading = re.match(
        rb"[ \t]*",
        prefix,
    ).group()

    return len(
        leading.expandtabs(4)
    )


# ==========================================================
# CONVERT SOURCE TO SINGLE LINE
# ==========================================================

def inline(value):

    return re.sub(
        rb"[ \t]*\n[ \t]*",
        b" ",
        value,
    ).strip()


# ==========================================================
# CHECK PROTECTED CONTENT
# ==========================================================

def has_sensitive_content(node):

    return any(

        child.type in COMMENT_TYPES

        or (

            child.type in LITERAL_TYPES

            and child.start_point[0]
            != child.end_point[0]

        )

        for child in walk(node)
    )


# ==========================================================
# CHECK MULTILINE PROTECTED CONTENT
# ==========================================================

def has_multiline_protected(node):

    return any(

        child.type in PROTECTED_TYPES

        and child.start_point[0]
        != child.end_point[0]

        for child in walk(node)
    )


# ==========================================================
# GENERATE JAVA TOKEN SIGNATURE
# ==========================================================

def signature(source, node):

    stack = [node]

    while stack:

        current = stack.pop()

        if (
            current.type in PROTECTED_TYPES
            or not current.children
        ):

            yield (
                current.type,
                text(source, current),
            )

        else:

            stack.extend(
                reversed(current.children)
            )


# ==========================================================
# VERIFY FORMATTING SAFETY
# ==========================================================

def verified(original, result):

    if original == result:

        return original

    before = parse(original)

    after = parse(result)

    original_tokens = list(
        signature(
            original,
            before.root_node,
        )
    )

    formatted_tokens = list(
        signature(
            result,
            after.root_node,
        )
    )

    if original_tokens != formatted_tokens:

        raise RuntimeError(
            "Custom formatting would change Java tokens. "
            "Original file preserved."
        )

    return result


# ==========================================================
# GET LEADING ANNOTATIONS
# ==========================================================

def prefix_annotations(node):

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

    if has_sensitive_content(modifiers):

        return []

    annotations = []

    seen_keyword = False

    for child in modifiers.children:

        if child.type in ANNOTATION_TYPES:

            # Do not reorder Java modifiers or annotations.

            if seen_keyword:

                return []

            annotations.append(child)

        else:

            seen_keyword = True

    return annotations


# ==========================================================
# FORMAT ANNOTATION
# ==========================================================

def annotation_lines(
    source,
    annotation,
    indent,
):

    raw = inline(
        text(
            source,
            annotation,
        )
    )

    arguments = annotation.child_by_field_name(
        "arguments"
    )

    if (

        arguments is None

        or len(arguments.named_children) < 2

        or (
            indent + len(raw.decode("utf-8"))
            <= ANNOTATION_LINE_LENGTH
        )

    ):

        return [
            spaces(indent) + raw
        ]

    prefix = source[
        annotation.start_byte:
        arguments.start_byte
    ].strip()

    lines = [
        spaces(indent)
        + prefix
        + b"("
    ]

    argument_nodes = arguments.named_children

    for index, argument in enumerate(
        argument_nodes
    ):

        comma = (

            b","

            if index < len(argument_nodes) - 1

            else b""
        )

        argument_text = inline(
            text(
                source,
                argument,
            )
        )

        lines.append(

            spaces(
                indent + ANNOTATION_ARGUMENT_INDENT
            )

            + argument_text

            + comma

        )

    lines.append(
        spaces(indent) + b")"
    )

    return lines


# ==========================================================
# FORMAT METHOD OR RECORD PARAMETER
# ==========================================================

def parameter_lines(
    source,
    parameter,
    indent,
):

    annotations = prefix_annotations(
        parameter
    )

    if not annotations:

        return [

            spaces(indent)
            + inline(
                text(
                    source,
                    parameter,
                )
            )

        ], False

    lines = []

    for annotation in annotations:

        lines.extend(
            annotation_lines(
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

        + inline(declaration)

    )

    return lines, True


# ==========================================================
# APPLY SOURCE MODIFICATIONS
# ==========================================================

def apply_edits(source, edits):

    limit = len(source)

    sorted_edits = sorted(

        edits,

        key=lambda edit: (
            edit[0],
            edit[1],
        ),

        reverse=True,
    )

    for start, end, replacement in sorted_edits:

        if not 0 <= start <= end <= limit:

            raise RuntimeError(
                "Overlapping or invalid source edits"
            )

        source = (

            source[:start]

            + replacement

            + source[end:]

        )

        limit = start

    return source


# ==========================================================
# NORMALIZE LINE ENDINGS
# ==========================================================

def normalize_newlines(raw):

    # Determine whether the original file consistently
    # uses Windows CRLF line endings.

    crlf = (

        b"\r\n" in raw

        and b"\n" not in raw.replace(
            b"\r\n",
            b"",
        )

    )

    normalized = raw.replace(
        b"\r\n",
        b"\n",
    )

    return normalized, crlf


# ==========================================================
# VALIDATE PATH SCOPE
# ==========================================================

def within(root, path):

    root = Path(root).resolve()

    path = Path(path).resolve()

    return path.is_relative_to(root)