# Application Job Manager

The Tools sidebar now offers Job Manager. Navigation hierarchy:

- /app/tools/job-manager — provider table (existing sidebar providers plus newly registered backend providers).
- /app/tools/job-manager/:providerId — reusable provider job table.
- /app/tools/job-manager/:providerId/:jobKey — provider/type-specific detail.

The old Instabox Job Manager URL redirects to its new provider job table.
The existing Instabox navigation entry remains a shortcut. All VM automation,
revision checks, enable/disable, scheduling, machine targets, review, detail
dialogs and worker panels remain in their existing provider implementation.

## Backend catalog

GET /api/v1/application/job-manager/jobs returns read-only, compact JobSummary
records from the existing provider_jobs table. The existing ProviderJobStore
supplies status snapshots; the registered ProviderJobDefinition beans supply
names and detail metadata. No inventory reconciliation, job execution, schema
change, credential export, or write happens in this endpoint. An OIDC
administrator browser session is required; API keys cannot use it. Existing
provider-specific mutation endpoints and authorization are unchanged.

## Extending the registry

1. Add the provider's own backend ProviderJobDefinition bean following the existing
   repository and scheduler pattern. Implement the corresponding scheduler
   processor in the scheduler project when ready. The existing definition
   registry seeds defaults; new jobs automatically appear in the central catalog.
2. Implement that provider's specific APIs for configuration, targets, runs,
   service status or other domain-specific details. Do not expose raw config maps
   or credentials in the shared catalog.
3. Create a custom React detail page accepting JobDetailProps under
   frontend/src/features/tools/job-manager/providers/<provider>/.
4. Register it in jobManager.details.ts by exact provider:jobKey, by provider
   and targetPanel, or by provider fallback. The shared route and tables need
   no changes. Unregistered/custom-editor-missing jobs use a read-only overview.
5. Providers already in sidebar navigation automatically show in the provider
   table even if they have no registered jobs. No jobs are invented.

Existing scheduler heartbeat is not duplicated or replaced. If installed, it
continues to render through the same existing JobConfigurationPanel component.
