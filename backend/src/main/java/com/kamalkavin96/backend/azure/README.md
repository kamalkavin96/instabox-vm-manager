# Microsoft Azure — Cloud Manager

## Setup (standard Azure public cloud)

1. Create an application under Microsoft Entra ID > App registrations. Record
   its Directory (tenant) ID and Application (client) ID.
2. Under Certificates & secrets, create a client secret. Copy the secret **value**,
   not the secret ID. Store it securely.
3. Assign the application's service principal Azure RBAC permissions on the
   subscriptions or resource groups you intend to manage. Reader is appropriate
   for read-only discovery; grant narrowly scoped write/action/delete roles
   for the operations you need. Role assignment propagation may take time.
4. Generate a persistent encryption key once:
   `openssl rand -base64 32`
   Set `AZURE_MANAGER_ENCRYPTION_KEY` to that value in the backend environment or
   secret store. Losing this key means stored Azure client secrets cannot be
   decrypted. Do not generate a new key on each startup.
5. Set `AZURE_MANAGER_ENABLED=true` in the backend's environment and restart it.
   The module is disabled by default. Enable only behind your existing
   authenticated, trusted-admin boundary. This module does not add a new
   application login or per-user authorization layer.
6. In Azure > Accounts, add the connection, verify, then Sync. Select a
   subscription, then resource group, then an individual resource.

The backend uses Java's HTTP client, Microsoft Entra client credentials,
and Azure Resource Manager REST APIs; no Azure SDK or runtime Python packages
are required. React uses existing RTK Query, shadcn components and Monaco.
Credentials are encrypted with AES-GCM and never returned in account responses.
Avoid enabling request-body logging on routes that receive secrets or templates.

## Hierarchy and operations

* Account = local connection to a service principal in one Entra tenant.
* Account -> subscriptions -> resource groups -> resources and deployments.
* Storage account -> blob containers; Web/Function App -> deployment slots.
* Other nested operations depend on whether ARM exposes the child in inventory.
* Sync all, per account, subscription, group, and resource scope. A resource
  sync refreshes its parent group. Provider pagination is followed only on
  the Azure management origin. Failed lists preserve previous records;
  successfully scanned absent records become MISSING, not silently deleted.
* Create groups, deploy/import ARM JSON, validate and request What-if before
  an Incremental deployment. The input editor includes storage, web app and
  container examples. Review regions, names, SKUs, billing and dependencies.
* Generic live metadata, tags, provider-specific PATCH, deletion, definitions
  and metrics. Azure RBAC and the specific provider schema determine which
  operations can succeed. Not all resource types support tags or PATCH.
* Create private blob containers. Container deletion is destructive.
* VM start, power off, deallocate, restart, instance view and noninteractive
  Run Command; App Service/Function App lifecycle; Container App start/stop.
* Asynchronous task status on the Activity page. Long-running responses are
  retrieved from ARM when available; not every operation retains a response.
* Unlink account only removes local account and inventory; never deletes a
  tenant or remote subscription. Deleting an Azure resource group is explicitly
  destructive and cascades to its Azure resources.

## Database and limitations

Uses new independent tables: azure_manager_accounts, azure_manager_nodes,
azure_manager_tasks. There are no JPA relationships to existing provider
entities. Apply schema through your project's database migration policy
before enabling. For local development, existing Hibernate schema-update
configuration can create the new tables. No automatic destructive migration
is installed. No changes to other provider modules. Account unlink keeps task
history for audit; it cannot fetch remote results after the account is removed.

One Cloud Manager backend instance should own Azure sync and asynchronous
operation polling. Background execution is bounded and sync transactions are
scoped to inventory batches. Multiple replicas require distributed locks and
a durable job queue before enabling this module on them.

This integrates public-cloud ARM management, not every Azure data plane.
Tenant/user/group administration, subscription purchase/cancellation,
billing, interactive SSH, VM filesystem access, secret values, blob contents
and Azure-native streaming application logs are not included. VM Run Command
is not a terminal. Azure location/role/plan availability is not assumed.
Resource-specific deployment templates and documented ARM operations should be
used for specialized resources. Use Azure portal links as fallback.

## Official references

* https://learn.microsoft.com/en-us/rest/api/resources/subscriptions/list
* https://learn.microsoft.com/en-us/rest/api/resources/resourcegroups/list
* https://learn.microsoft.com/en-us/rest/api/resources/resources/listbyresourcegroup
* https://learn.microsoft.com/en-us/rest/api/resources/deployments/create-or-update
* https://learn.microsoft.com/en-us/rest/api/resources/deployments/what-if
* https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/async-operations
* https://learn.microsoft.com/en-us/rest/api/storagerp/blob-containers/list?view=rest-storagerp-2023-05-01
* https://learn.microsoft.com/en-us/rest/api/appservice/web-apps/list-slots?view=rest-appservice-2024-11-01
