# App logo upgrade

My Apps supports local image selection, interactive square crop/fit, drag and
zoom, and preview. The browser generates a 256 × 256 PNG; the original image
is not uploaded. Transparent pixels are preserved. Common browser-decodable
formats are accepted (an animated image is flattened to a still image).

Existing applications retain their current initials until a logo is added.
Create/Edit sends an optional action (`KEEP`, `SET`, `REMOVE`) and, only for
SET, `logoPngBase64`. Metadata and image changes are saved in the same
transaction. The backend validates the decoded byte size and PNG dimensions,
then re-encodes pixels into a canonical PNG. Raw source images and SVG markup
are never stored. The actual logo is stored separately from app catalog rows,
and the versioned PNG URL is loaded only by the browser as needed.

If the existing backend uses Hibernate schema-update mode, the new table and
nullable metadata column are created at startup. Otherwise review and apply
`schema-logo-postgresql.sql` after the original My Apps schema. The installer
does not connect to PostgreSQL or alter data.
