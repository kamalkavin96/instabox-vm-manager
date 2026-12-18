"""
Central configuration for all Java formatting scripts.

Modify this file to customize:
    - Java indentation
    - Maximum line length
    - Annotation formatting
    - Method parameter formatting
    - Record formatting
    - Backup settings
    - Directory exclusions
    - Google Java Format version
"""

from pathlib import Path


# ==========================================================
# DIRECTORIES
# ==========================================================

FORMATTER_DIR = Path(__file__).resolve().parent

DEFAULT_ROOT = FORMATTER_DIR.parent

TOOLS_DIR = FORMATTER_DIR / "tools"


# ==========================================================
# GOOGLE JAVA FORMAT CONFIGURATION
# ==========================================================

GJF_VERSION = "1.37.0"

GJF_JAR = TOOLS_DIR / "google-java-format.jar"

GJF_URL = (
    "https://github.com/google/google-java-format/"
    f"releases/download/v{GJF_VERSION}/"
    f"google-java-format-{GJF_VERSION}-all-deps.jar"
)


# ==========================================================
# GENERAL FORMATTING
# ==========================================================

MAX_LINE_LENGTH = 120

COMPACT_BLANK_LINES = True

FORMATTER_TIMEOUT = 120


# ==========================================================
# ANNOTATION FORMATTING
# ==========================================================

ANNOTATION_LINE_LENGTH = 80

ANNOTATION_ARGUMENT_INDENT = 4


# ==========================================================
# METHOD AND CONSTRUCTOR FORMATTING
# ==========================================================

METHOD_PARAMETER_INDENT = 8

METHOD_CLOSING_PAREN_INDENT = 0

MULTILINE_PARAMETER_COUNT = 4


# ==========================================================
# RECORD FORMATTING
# ==========================================================

RECORD_COMPONENT_INDENT = 8

RECORD_CLOSING_PAREN_INDENT = 4

RECORD_BODY_INDENT = 8

RECORD_BLANK_AFTER_ANNOTATED_COMPONENT = True


# ==========================================================
# BACKUP CONFIGURATION
# ==========================================================

BACKUP_FOLDER = ".java-format-backups"


# ==========================================================
# EXCLUDED DIRECTORIES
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
    "code_formatter",
}