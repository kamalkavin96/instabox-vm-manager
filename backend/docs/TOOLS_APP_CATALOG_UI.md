# Tools catalog UI and inventory filters

- Useful Apps features compact cards and table rows aligned with My Apps (same grid breakpoints, paddings, logo sizes and compact visible Open, Edit, Delete and Copy URL icon buttons). A single-line description and up to three tags are shown; the +N indicator reveals additional tag names on hover and the filter dropdown contains every tag. Delete always opens the existing revision-checked confirmation flow; it removes a local bookmark and its logo, not the external service.
- Useful Apps catalog response (`GET /api/v1/tools/useful-apps/catalog`) now includes `tags: [{value,label,count}]`. Existing category/count fields remain.
- My Apps adds `GET /api/v1/tools/apps/filters` with `tags`, `categories`, `providers`, `environments`, `regions`; every option has a normalized value, existing display spelling and app count. Existing summary supplies health and pinned counts.
- My Apps list accepts optional `category`, `tag`, `environment`, `region` query parameters in addition to the existing ones. Criteria combine with AND; tag matches are exact, case-insensitive and SQL wildcard characters are escaped. Pagination and sorting remain server-side.
- Counts are global to each saved inventory, independent of the current result page and other filters. Tags are counted at most once per app even when legacy case variants exist. Empty values are omitted from option lists. Mutations invalidate the shared catalog/list caches. My Apps also polls its filter counts every 30 seconds.
- Authentication, API-key scope policy, database schema, saved app records, external-provider credentials and monitoring behavior are unchanged. Deploy frontend and backend together. No migration is necessary.

## Check after install
1. Create enough disposable bookmarks to span multiple pages. Verify a common tag's count includes all pages; verify exact matching for similarly named tags (e.g. `git` and `github`).
2. Verify cards and list show description/category/tags/logo/URL, Open opens a new tab, Edit persists values, Delete requires confirmation and Cancel preserves the bookmark. Confirm reload preserves selected view.
3. Verify combined My Apps filters, clear filters, pagination, pinned summary and counts after add/edit/delete.
4. Run `mvn -B -ntp -Dtest=AppCatalogFacetsTest test` from backend and `npm run build` from frontend. Full database-backed smoke testing requires the configured application environment.

## Filter popup V3

Both pages keep the main search input on the left and a single Filter button with an active-count badge and card/list toggle on the right. All filtering and sorting options are inside the shared dialog. Edits are staged locally; Apply commits them together and resets pagination, Cancel discards the draft, and Reset clears the draft (click Apply to confirm). Direct tag/category clicks and My Apps summary shortcuts continue to work.

Both endpoints accept optional `searchField`, `searchMatch` (`contains` or `exact`), `favorite` (`pinned` or `unpinned`), `hasDescription` and `hasLogo` (booleans). Exact matching uses the entire selected field; tags match a whole comma-delimited value, text is case-insensitive, and exact URL matches preserve case. The search term is limited to 2048 characters; LIKE wildcards are escaped. Legacy `pinned=true` still works; explicitly conflicting filters are rejected. All criteria combine with AND except an all-fields search uses OR across permitted fields.

My Apps additionally accepts `account`, `resource`, and `monitor` (boolean) as exact inventory filters. Its `/filters` response additionally includes account and resource options plus `withDescription` and `withLogo` counts. Useful Apps' `/catalog` also includes those two counts. Existing response fields remain compatible. Counts are global, not conditioned on the currently applied filters. There are no schema or security-policy changes.

Run `node --experimental-strip-types --test tests/appCatalogFilters.test.mjs` inside frontend and `mvn -B -ntp -Dtest=AppCatalogFacetsTest,AppCatalogSearchTest test` inside backend. Verify the popup, keyboard focus, Cancel/Apply/Reset, exact search, and combined filters against a disposable catalog after rebuilding both applications.
