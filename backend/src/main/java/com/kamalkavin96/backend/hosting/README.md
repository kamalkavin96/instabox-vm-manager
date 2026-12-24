# AWS Amplify Hosting + Koyeb integration

These providers are separate navigation modules; shared inventory, credential handling, sync, and transport are under hosting. Spring Boot scans these new entities, repositories, controllers, and services. No JPA object relationships, no Python runtime dependency.

## Configuration
- Use only behind your authenticated, trusted Cloud Manager / private network. The existing project does not establish per-user provider ACLs; these routes give administrative access to connected resources.
- Set HOSTING_MANAGEMENT_ENABLED=true on the backend. Disabled by default.
- Generate HOSTING_KOYEB_ENCRYPTION_KEY once with `openssl rand -base64 32`. Keep the same key in secure backend configuration across restarts and backups; changing it without rotating credentials makes saved tokens unreadable.
- AWS: configure an AWS account in the existing AWS section. Link that account in Amplify, select an Amplify Hosting region. Existing access-key, STS and default-credential flows are used; no duplicate key.
- Koyeb: enter an API token scoped to an organization. Connect additional organizations using their own scoped tokens, under the logical Cloud Manager account. The token's organization ID is verified before sync and each operation. Account grouping is local, not a provider account creation API.
- In a development deployment where Hibernate manages schema, use existing schema update configuration: spring.jpa.hibernate.ddl-auto=update (only if that is the project's migration policy). If schema migrations are managed separately, use equivalent migrations for the new hosting_accounts, hosting_scopes, hosting_resources and hosting_sync_runs entities before running. Don't change production migration policy blindly.
- IAM least privilege for the selected AWS operations (amplify:ListApps, ListBranches, ListJobs, ListDomainAssociations, ListWebhooks, ListBackendEnvironments, corresponding Get/Create/Update/Delete/Start/Stop and artifacts/access logs when needed). Use Amazon's IAM reference to scope resources. Koyeb API token must permit selected resources.
- Initial inventory requires clicking Sync. Sync action is available at provider/account/region or organization/resource level (resource sync refreshes its own scope); progress is scope count, not per-resource. Partial lists retain previous entries. Failed writes are never automatically retried. Accepted async actions may require later sync.
- Sync execution and mutual exclusion are process-local, intended for one backend instance. For replicas, introduce distributed job leasing/locking before horizontal scaling. Restart marks interrupted runs; never run two instances with the same database while using this recovery logic.
- No provider credentials are stored in RTK Query or returned via inventory. Sensitive fields in provider JSON are redacted. Explicit logs and signed URL actions are returned on demand; they may include sensitive information; avoid sharing them.

## Hierarchy
AWS Amplify Hosting: linked AWS account → region → app → branch → deployment job. App also owns domain associations, webhooks, and Gen 1 backend environments. Gen 3 separate APIs, general-purpose terminal, runtime file system and git repository editor are not included.
Koyeb: logical account → token-scoped organization → app → service → deployment → instance. App domains, org secrets, volumes, snapshots, plus optional project/regional deployment endpoints where exposed. Optional list failures produce PARTIAL status without removal. Project API may not be exposed; no synthetic project is required.
- Koyeb deploy: in an app, Actions → Deploy service. Simple form builds a web service definition, advanced JSON supports provider-specific fields. Check catalog/plan/region and permissions first.
- Amplify deploy: region → Create app, app → Create branch, branch → Deploy latest commit (Git) or Deploy ZIP/S3 source. Prepare ZIP upload issues temporary signed URL, with a browser file picker for direct AWS upload and deployment (up to 5 GB; subject to AWS CORS). If CORS blocks the browser, use raw PUT then Start uploaded deployment with returned job ID (no Python). Build logs and artifact URLs are fetched from GetJob and ListArtifacts/GetArtifactUrl.
- Koyeb runtime/build logs and metrics are bounded on-demand responses, not streaming dashboards. Instance CLI shell hint included; browser terminal, file manager, and preview sandbox SDK/file features are not included.
- For provider-managed organization creation/deletion, GitHub app authorization, billing and permissions that are not exposed/supported, use provider console. Local Remove only disconnects inventory. Destructive remote actions require typing the resource name.

## Official references
https://docs.aws.amazon.com/amplify/hosting/APIReference/API_Operations.html
https://docs.aws.amazon.com/general/latest/gr/amplify.html
https://www.koyeb.com/docs/reference/api
https://www.koyeb.com/docs/reference/organizations
https://www.koyeb.com/docs/reference/apps
https://www.koyeb.com/docs/reference/services
https://www.koyeb.com/docs/reference/instances
https://www.koyeb.com/docs/build-and-deploy/troubleshooting-tips
https://github.com/koyeb/koyeb-api-client-go
