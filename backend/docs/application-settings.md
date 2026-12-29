# Application settings

The React settings module owns its navigation and routes. The existing
authenticated application layout loads it at /settings/* (under the configured
/app browser basename). No provider routes or scheduler files are changed.

## Add a frontend setting

1. Create a page in frontend/src/features/settings/pages/. Accept SettingsPageProps
   and render `<SettingsLayout section={section} actions={...}> ... </SettingsLayout>`.
2. If it needs a backend endpoint, add a typed client under settings/api/ using
   the existing authFetch + backendUrl helpers (session cookies and CSRF).
3. Import the page in settings.registry.ts and add one entry with a unique id,
   title, description, Lucide icon, static Tailwind color classes and page.
   The Settings list and its child route are generated from that registry.

Use SettingsInfoRow for labeled read-only information. SettingsLayout wraps the
existing global AppPageHeader and provides Back, More and optional page actions.

## Backend feature organization

New application-level settings features belong under
com.kamalkavin96.backend.application.settings.<feature>/controller and service,
with DTO/repository packages only when needed. Keep endpoints browser-owner
only; prefer the existing /api/v1/auth/** prefix for owner-only settings. The
existing Spring Security chains deny API keys for this namespace and require
an administrator browser session and CSRF on state-changing requests.

App info uses the existing APP_CONFIG. Account info uses GET /api/v1/auth/session
through AuthProvider. API keys continue to use the existing /api/v1/auth/api-keys
and /api/v1/auth/api-key-scopes endpoints, including existing scoped permissions.
Appearance uses the existing useTheme hook; preference persistence is unchanged.

## Security audit

GET /api/v1/auth/audit?page=0&size=25 continues to use the existing audit list.
POST /api/v1/auth/audit/clear returns { "deleted": <number> }. No request subject
is accepted or used. The subject is taken from the currently authenticated OIDC
principal. Existing browser security and CSRF protection remain enabled.

Clear permanently deletes finished audit entries for the current owner and their
API keys. It keeps anonymous, webhook, other-owner, in-progress, and previous
AUDIT_CLEAR events. The clear request is recorded by the existing audit filter
as AUDIT_CLEAR, so the resulting list need not be empty. Existing automatic
audit retention still applies. No database schema migration is required.
