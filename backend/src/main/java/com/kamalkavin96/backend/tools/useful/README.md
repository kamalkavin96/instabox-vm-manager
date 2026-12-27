# Tools / Useful Apps

Separate local bookmark inventory. No provider credentials, health probes, or remote
create/delete operations; opening an app uses an ordinary external browser link.
Preset category IDs and labels are served by UsefulAppCategories. Category counts,
search, exact case-insensitive tag filter, pinned filter, sorting and paging are
server-side. Logos share the existing crop editor and PNG validation but are stored
in a separate table, loaded via versioned URLs; metadata listing excludes image bytes.
Persisted optional description (500 chars), 10 tags per app, favorites and timestamps.
All update/pin/delete writes use revision checks and row locks.

Prerequisite: existing My Apps module. The installer also includes the prior logo
upgrade if needed. If Hibernate schema update is not enabled, apply the My Apps
logo migration (tools/apps/schema-logo-postgresql.sql) if not already applied,
then schema-postgresql.sql for this module before starting the backend.
Existing My Apps data is untouched.
