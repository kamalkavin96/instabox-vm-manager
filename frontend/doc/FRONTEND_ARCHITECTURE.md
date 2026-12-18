# Frontend Architecture

## Instabox Manager — React + TypeScript

Architecture Style: Feature-Based Architecture

Application Architecture: Modular Monolith Frontend

## 1. Architecture Overview

```text
React + TypeScript
        │
Feature-Based Architecture
        │
        ├── Dashboard
        ├── Machines
        ├── Organizations
        ├── Ports
        ├── Docker
        ├── SSH
        ├── SFTP
        ├── Monitoring
        ├── Authentication
        └── Settings
        │
Shared Infrastructure
        │
        ├── React Router      → Routing
        ├── Redux Toolkit     → Client state
        ├── RTK Query         → Server state and REST API
        ├── React Redux       → Store integration
        ├── React Context     → Modal and theme
        ├── React Hook Form   → Forms
        ├── Zod               → Validation
        ├── shadcn/ui         → UI components
        ├── Radix UI          → UI primitives
        ├── Tailwind CSS v4   → Styling
        ├── TanStack Table    → Data tables
        ├── Lucide React      → Icons
        └── Sonner            → Notifications
```

## 2. Technology Stack

| Technology      | Responsibility                          |
| --------------- | --------------------------------------- |
| Vite            | Development server and build tooling    |
| React           | UI development                          |
| TypeScript      | Type safety                             |
| React Router    | Navigation and routing                  |
| Redux Toolkit   | Global client state management          |
| RTK Query       | Server state, API caching and mutations |
| React Redux     | React and Redux integration             |
| React Context   | Global modal and theme management       |
| fetchBaseQuery  | Shared HTTP client                      |
| Axios           | Optional specialized HTTP integration   |
| React Hook Form | Form state management                   |
| Zod             | Schema validation                       |
| shadcn/ui       | Customizable UI components              |
| Radix UI        | Accessible UI primitives                |
| Tailwind CSS v4 | Styling and responsive layouts          |
| Lucide React    | Icons                                   |
| Geist           | Typography                              |
| Sonner          | Toast notifications                     |
| TanStack Table  | Advanced data tables                    |

## 3. UI Configuration

- Component library: shadcn/ui
- Component primitives: Radix UI
- Preset: Nova
- Icons: Lucide React
- Font: Geist
- Styling: Tailwind CSS v4
- Theme: Light and Dark
- Import alias: @/
- Responsive design: Required
- Accessibility: Required

## 4. Project Structure

```text
frontend/
├── public/
│
├── src/
│   ├── assets/
│   │
│   ├── components/
│   │   ├── ui/
│   │   │   ├── button.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── input.tsx
│   │   │   ├── table.tsx
│   │   │   ├── card.tsx
│   │   │   └── sidebar.tsx
│   │   │
│   │   ├── common/
│   │   │   ├── AppModal.tsx
│   │   │   ├── AppConfirmDialog.tsx
│   │   │   ├── AppDataTable.tsx
│   │   │   ├── AppPageHeader.tsx
│   │   │   ├── AppStatusBadge.tsx
│   │   │   ├── AppLoading.tsx
│   │   │   ├── AppEmptyState.tsx
│   │   │   └── AppErrorState.tsx
│   │   │
│   │   └── layout/
│   │       ├── AppLayout.tsx
│   │       ├── AppSidebar.tsx
│   │       ├── AppHeader.tsx
│   │       └── AppFooter.tsx
│   │
│   ├── features/
│   │   ├── dashboard/
│   │   │
│   │   ├── machines/
│   │   │   ├── pages/
│   │   │   ├── components/
│   │   │   ├── services/
│   │   │   ├── hooks/
│   │   │   ├── store/
│   │   │   ├── types/
│   │   │   ├── schemas/
│   │   │   ├── utils/
│   │   │   ├── constants/
│   │   │   ├── routes.tsx
│   │   │   └── index.ts
│   │   │
│   │   ├── organizations/
│   │   ├── ports/
│   │   ├── docker/
│   │   ├── ssh/
│   │   ├── sftp/
│   │   ├── monitoring/
│   │   ├── authentication/
│   │   └── settings/
│   │
│   ├── store/
│   │   ├── store.ts
│   │   ├── hooks.ts
│   │   ├── api/
│   │   │   └── baseApi.ts
│   │   └── slices/
│   │       ├── appSlice.ts
│   │       └── preferenceSlice.ts
│   │
│   ├── providers/
│   │   ├── AppProviders.tsx
│   │   ├── ReduxProvider.tsx
│   │   ├── ModalProvider.tsx
│   │   └── ThemeProvider.tsx
│   │
│   ├── contexts/
│   │   ├── ModalContext.ts
│   │   └── ThemeContext.ts
│   │
│   ├── hooks/
│   │   ├── useModal.ts
│   │   ├── useTheme.ts
│   │   ├── useDebounce.ts
│   │   └── useLocalStorage.ts
│   │
│   ├── services/
│   │   ├── websocketService.ts
│   │   └── storageService.ts
│   │
│   ├── routes/
│   │   ├── AppRoutes.tsx
│   │   └── ProtectedRoute.tsx
│   │
│   ├── config/
│   │   ├── env.ts
│   │   └── appConfig.ts
│   │
│   ├── constants/
│   │   ├── apiConstants.ts
│   │   └── appConstants.ts
│   │
│   ├── types/
│   │   ├── api.types.ts
│   │   └── common.types.ts
│   │
│   ├── utils/
│   │   ├── dateUtils.ts
│   │   ├── formatUtils.ts
│   │   └── errorUtils.ts
│   │
│   ├── lib/
│   │   └── utils.ts
│   │
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── .env
├── .env.example
├── .gitignore
├── components.json
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── vite.config.ts
├── FRONTEND_ARCHITECTURE.md
└── README.md
```

## 5. Feature Module Architecture

Each feature must own its business-specific implementation.

Example: Machines feature.

```text
features/machines/
├── pages/
│   ├── MachinesPage.tsx
│   └── MachineDetailsPage.tsx
│
├── components/
│   ├── MachineCard.tsx
│   ├── MachineTable.tsx
│   ├── MachineActions.tsx
│   ├── AddMachineForm.tsx
│   ├── EditMachineForm.tsx
│   └── MachineStatusBadge.tsx
│
├── services/
│   └── machineApi.ts
│
├── store/
│   ├── machineSlice.ts
│   └── machineSelectors.ts
│
├── hooks/
│   ├── useMachines.ts
│   └── useMachineActions.ts
│
├── types/
│   └── machine.types.ts
│
├── schemas/
│   └── machine.schema.ts
│
├── utils/
│   └── machineUtils.ts
│
├── constants/
│   └── machineConstants.ts
│
├── routes.tsx
└── index.ts
```

### Folder Responsibilities

| Folder     | Responsibility                    |
| ---------- | --------------------------------- |
| pages      | Complete feature-specific screens |
| components | Feature-specific UI components    |
| services   | RTK Query endpoint definitions    |
| store      | Redux slices and selectors        |
| hooks      | Reusable feature-specific logic   |
| types      | TypeScript interfaces and types   |
| schemas    | Zod validation schemas            |
| utils      | Feature-specific helper functions |
| constants  | Feature-specific constants        |
| routes.tsx | Feature routing configuration     |
| index.ts   | Public exports of the feature     |

Create folders only when they are required.

## 6. Component Architecture

Components are organized into three levels.

```text
Feature Components
        │
        ▼
Shared Reusable Components
        │
        ▼
shadcn/ui Components
        │
        ▼
Radix UI + Tailwind CSS
```

### Level 1: Base UI Components

Location: `src/components/ui/`

Examples:

- Button
- Input
- Dialog
- Card
- Table
- Select
- Checkbox
- Switch
- Tooltip
- DropdownMenu
- Sidebar
- Sheet
- Tabs
- Popover

These components are generated by shadcn/ui.

### Level 2: Shared Reusable Components

Location: `src/components/common/`

Examples:

- AppModal
- AppConfirmDialog
- AppDataTable
- AppPageHeader
- AppStatusBadge
- AppLoading
- AppEmptyState
- AppErrorState

Shared components must not depend on feature-specific
business logic.

Avoid creating wrappers around shadcn/ui components
unless the wrapper provides meaningful reusable behavior.

### Level 3: Feature Components

Location: `src/features/{feature}/components/`

Examples:

- MachineCard
- OrganizationForm
- PortTable
- DockerContainerCard
- SshTerminal
- SftpFileExplorer

Feature components may use shared components and
shadcn/ui components directly.

## 7. Redux Architecture

Use Redux Toolkit for centralized client state management.

Use RTK Query for backend data fetching, caching,
mutations and synchronization.

```text
React Application
        │
Redux Provider
        │
Redux Store
        │
        ├── Redux Toolkit
        │   ├── App Slice
        │   ├── Authentication Slice
        │   ├── Machine Slice
        │   ├── Organization Slice
        │   ├── Terminal Slice
        │   ├── SFTP Slice
        │   └── Preference Slice
        │
        └── RTK Query
            ├── Base API
            ├── Machine API
            ├── Organization API
            ├── Port API
            ├── Docker API
            ├── SSH API
            ├── SFTP API
            └── Monitoring API
```

### Redux Store Rules

1. Maintain one global Redux store.
2. Use Redux Toolkit configureStore.
3. Use createSlice for client state.
4. Use typed Redux hooks.
5. Keep feature-specific slices inside features.
6. Keep application-wide slices inside src/store/slices.
7. Use selectors to access Redux state.
8. Keep Redux state and actions serializable.
9. Do not store React elements in Redux.
10. Do not store WebSocket connections in Redux.
11. Do not store terminal instances in Redux.
12. Do not duplicate RTK Query data in Redux slices.
13. Use Redux DevTools during development.
14. Do not store credentials or API keys in Redux.

### Global Redux Store

Location: `src/store/store.ts`

Responsibilities:

- Register Redux reducers.
- Register RTK Query reducer.
- Register RTK Query middleware.
- Configure Redux middleware.
- Export RootState.
- Export AppDispatch.
- Configure RTK Query listeners.

### Typed Redux Hooks

Location: `src/store/hooks.ts`

Required hooks:

- useAppDispatch
- useAppSelector
- useAppStore

Use typed hooks instead of directly using
useDispatch and useSelector throughout the application.

## 8. RTK Query Architecture

Maintain a centralized base API for the Spring Boot backend.

Location: `src/store/api/baseApi.ts`

```text
Page
  │
  ▼
Feature Component
  │
  ▼
RTK Query Generated Hook
  │
  ▼
Feature API
  │
  ▼
Shared Base API
  │
  ▼
fetchBaseQuery
  │
  ▼
Spring Boot REST API
```

### Base API Responsibilities

- API base URL configuration.
- Common request headers.
- Authentication integration.
- Request timeout.
- Common error handling.
- Cache configuration.
- Cache tag definitions.
- Shared HTTP configuration.

### Feature API Structure

```text
features/
├── machines/
│   └── services/
│       └── machineApi.ts
├── organizations/
│   └── services/
│       └── organizationApi.ts
├── ports/
│   └── services/
│       └── portApi.ts
├── docker/
│   └── services/
│       └── dockerApi.ts
├── ssh/
│   └── services/
│       └── sshApi.ts
├── sftp/
│   └── services/
│       └── sftpApi.ts
└── monitoring/
    └── services/
        └── monitoringApi.ts
```

### RTK Query Rules

- Use createApi to configure the shared base API.
- Use injectEndpoints for feature-specific endpoints.
- Use builder.query for data retrieval.
- Use builder.mutation for data modifications.
- Use providesTags for cache identification.
- Use invalidatesTags for cache invalidation.
- Use generated React hooks.
- Use polling only where necessary.
- Use optimistic updates where appropriate.
- Use lazy queries for on-demand requests.
- Use skip or skipToken for conditional requests.
- Use TypeScript request and response types.
- Do not duplicate API responses in Redux slices.
- Do not make direct HTTP calls inside presentation components.
- Do not introduce TanStack Query.
- Use Axios only when a specialized requirement justifies it.

### Generated Hook Examples

```typescript
useGetMachinesQuery();
useGetMachineQuery(machineId);
useCreateMachineMutation();
useStartMachineMutation();
useStopMachineMutation();
useSuspendMachineMutation();
useResumeMachineMutation();
useDeleteMachineMutation();
```

## 9. State Management Strategy

| State Type              | Technology      |
| ----------------------- | --------------- |
| Server data             | RTK Query       |
| API caching             | RTK Query       |
| API mutations           | RTK Query       |
| API polling             | RTK Query       |
| Global client state     | Redux Toolkit   |
| Feature client state    | Redux Toolkit   |
| Authentication metadata | Redux Toolkit   |
| Selected machine        | Redux Toolkit   |
| Selected organization   | Redux Toolkit   |
| Terminal tab metadata   | Redux Toolkit   |
| User preferences        | Redux Toolkit   |
| Modal state             | React Context   |
| Theme state             | React Context   |
| Form state              | React Hook Form |
| Local component state   | React useState  |
| URL state               | React Router    |
| Form validation         | Zod             |

### State Management Decision Flow

```text
Does the data come from the backend?
        │
        ├── Yes → RTK Query
        │
        └── No
             │
             ├── Shared across features?
             │       └── Redux Toolkit
             │
             ├── Modal or theme?
             │       └── React Context
             │
             ├── Form data?
             │       └── React Hook Form
             │
             ├── Shareable navigation/filter?
             │       └── React Router
             │
             └── Component-specific?
                     └── useState
```

Do not use Redux for every piece of application state.

Use the simplest suitable state management mechanism.

## 10. Global Modal Architecture

Use one centralized modal provider across the application.

```text
Application
    │
ModalProvider
    │
ModalContext
    │
useModal()
    │
AppModal
    │
shadcn/ui Dialog
    │
Radix UI
```

### Required Modal Features

- Dynamic title.
- Dynamic description.
- Dynamic content.
- Dynamic footer.
- Predefined sizes.
- Custom width.
- Custom height.
- Full-screen mode.
- Responsive design.
- Scrollable content.
- Disable close option.
- Escape key handling.
- Outside click handling.
- Accessible focus management.
- Light and dark theme support.

### Modal Sizes

```text
xs
sm
md
lg
xl
2xl
3xl
4xl
5xl
6xl
7xl
full
custom
```

### Example Usage

```tsx
const { openModal, closeModal } = useModal();

openModal({
  title: 'Add Machine',
  size: 'lg',
  children: <AddMachineForm />,
});
```

### Custom Size

```tsx
openModal({
  title: 'SSH Terminal',
  width: '95vw',
  height: '85vh',
  children: <SshTerminal />,
});
```

### Full-Screen Modal

```tsx
openModal({
  title: 'File Manager',
  size: 'full',
  children: <SftpFileExplorer />,
});
```

Modal content must remain outside Redux because React
elements are not serializable.

The default global modal implementation supports one
active modal at a time.

## 11. Provider Architecture

```text
Application
    │
ReduxProvider
    │
BrowserRouter
    │
ThemeProvider
    │
ModalProvider
    │
App
    │
AppRoutes
    │
AppLayout
    │
Feature Pages
```

### Global Providers

Location: `src/providers/`

- AppProviders.tsx
- ReduxProvider.tsx
- ThemeProvider.tsx
- ModalProvider.tsx

AppProviders is responsible for combining all global providers.

Do not repeatedly register providers inside individual pages.

## 12. Routing Architecture

Use React Router for application navigation.

```text
AppRoutes
    │
AppLayout
    │
    ├── Dashboard Routes
    ├── Machine Routes
    ├── Organization Routes
    ├── Port Routes
    ├── Docker Routes
    ├── SSH Routes
    ├── SFTP Routes
    ├── Monitoring Routes
    └── Settings Routes
```

### Example Routes

| Route          | Page              |
| -------------- | ----------------- |
| /              | Dashboard         |
| /machines      | Virtual Machines  |
| /machines/:id  | Machine Details   |
| /organizations | Organizations     |
| /ports         | Ports             |
| /docker        | Docker Management |
| /ssh           | SSH Management    |
| /sftp          | File Manager      |
| /monitoring    | Monitoring        |
| /settings      | Settings          |
| /login         | Login             |

### Routing Rules

- Each feature owns its route definitions.
- AppRoutes combines all feature routes.
- Use lazy loading for feature pages.
- Use Suspense for lazy-loaded components.
- Use AppLayout for shared navigation.
- Use React Router Outlet for nested routes.
- Use protected routes for authenticated pages.
- Use URL parameters for resource identifiers.
- Use search parameters for shareable filters.
- Handle unknown routes using a Not Found page.

## 13. Form Architecture

Use React Hook Form and Zod.

```text
Feature Form
      │
React Hook Form
      │
Zod Schema
      │
RTK Query Mutation
      │
Spring Boot REST API
```

### Form Rules

- Maintain feature-specific Zod schemas.
- Use TypeScript types for form values.
- Use shadcn/ui form components.
- Display field-level validation errors.
- Disable submission while processing.
- Handle backend validation errors.
- Display success and failure notifications.
- Close modal only after successful submission.
- Do not store temporary form values in Redux.
- Reset forms when appropriate.

## 14. Data Table Architecture

Use TanStack Table with shadcn/ui Table components.

Create one reusable AppDataTable component.

Required capabilities:

- Dynamic columns.
- Dynamic data.
- Sorting.
- Filtering.
- Pagination.
- Column visibility.
- Row selection.
- Row actions.
- Loading state.
- Empty state.
- Error state.
- Server-side pagination.
- Server-side sorting.
- Server-side filtering.
- Responsive layout.

Feature-specific column definitions must remain inside
their corresponding feature directories.

## 15. Notification Architecture

Use Sonner for application notifications.

Supported notification types:

- Success
- Error
- Warning
- Information
- Loading
- Promise-based notifications

Display notifications for important user actions.

Examples:

- Machine started successfully.
- Machine stopped successfully.
- Organization created successfully.
- Port renamed successfully.
- Docker container removed.
- SSH connection failed.
- File uploaded successfully.

Avoid displaying repeated notifications for background
polling failures.

## 16. Real-Time Communication

Use WebSocket or Server-Sent Events when real-time
communication is required.

Applicable features:

- SSH terminal.
- Docker logs.
- Machine metrics.
- File transfer progress.
- Machine lifecycle events.
- Monitoring dashboards.

### Real-Time Rules

- Keep live connections outside Redux state.
- Store only serializable connection metadata in Redux.
- Close connections when no longer required.
- Implement reconnection with backoff.
- Handle connection errors.
- Clean up subscriptions.
- Avoid excessive Redux updates for high-frequency data.
- Update RTK Query cache when appropriate.

## 17. Error Handling

Handle errors consistently across the application.

Error categories:

- Network errors.
- Authentication errors.
- Authorization errors.
- Validation errors.
- Resource not found.
- Conflict errors.
- Server errors.
- Request timeout.
- WebSocket connection errors.

### Error Handling Rules

- Centralize common HTTP error handling.
- Display meaningful user-friendly messages.
- Do not expose sensitive backend details.
- Handle HTTP 401 and 403 appropriately.
- Handle HTTP 404 and 409 appropriately.
- Use error boundaries for unexpected rendering errors.
- Provide retry actions when appropriate.
- Do not automatically retry destructive operations
  without considering idempotency.

## 18. Naming Conventions

| File Type           | Convention                | Example             |
| ------------------- | ------------------------- | ------------------- |
| React component     | PascalCase                | MachineCard.tsx     |
| Page                | PascalCase + Page         | MachinesPage.tsx    |
| Provider            | PascalCase + Provider     | ReduxProvider.tsx   |
| Context             | PascalCase + Context      | ModalContext.ts     |
| Hook                | camelCase with use prefix | useMachines.ts      |
| API service         | camelCase + Api           | machineApi.ts       |
| Redux slice         | camelCase + Slice         | machineSlice.ts     |
| Redux selector      | camelCase + Selectors     | machineSelectors.ts |
| Types               | feature.types.ts          | machine.types.ts    |
| Schema              | feature.schema.ts         | machine.schema.ts   |
| Utility             | camelCase                 | formatBytes.ts      |
| Constants           | UPPER_SNAKE_CASE          | API_BASE_URL        |
| Feature directory   | lowercase                 | machines            |
| Route configuration | routes.tsx                | routes.tsx          |
| Public exports      | index.ts                  | index.ts            |

## 19. Import Guidelines

Use the @/ alias for shared modules.

```typescript
import { Button } from '@/components/ui/button';
import { useModal } from '@/hooks/useModal';
import { baseApi } from '@/store/api/baseApi';
import { useAppDispatch } from '@/store/hooks';
```

Use relative imports within the same feature.

```typescript
import MachineCard from '../components/MachineCard';
import { useGetMachinesQuery } from '../services/machineApi';
import type { Machine } from '../types/machine.types';
```

Use public feature exports for cross-feature imports.

Avoid importing another feature's private implementation.

## 20. Dependency Direction

```text
Application
    │
    ▼
Features
    │
    ▼
Shared Components / Shared Infrastructure
    │
    ▼
Base UI / External Libraries
```

### Allowed Dependencies

- Features can import shared components.
- Features can import shared services.
- Features can import shared hooks.
- Features can import the shared Redux store hooks.
- Feature APIs can import baseApi.
- Shared components can import base UI components.
- Features can use another feature's public interface.

### Disallowed Dependencies

- Shared components importing feature components.
- Shared services depending on feature pages.
- Base UI components depending on business logic.
- Circular dependencies between features.
- Direct imports from another feature's private files.
- Redux slices depending on React components.

The application composition layer may register
feature reducers and feature routes.

## 21. Environment Configuration

Use Vite environment variables for public configuration.

Example `.env`:

```env
VITE_APP_NAME=Instabox Manager
VITE_API_BASE_URL=http://localhost:8080/api
VITE_WS_BASE_URL=ws://localhost:8080/ws
```

### Environment Rules

- Maintain a .env.example file.
- Do not expose private API keys.
- Do not expose database credentials.
- Do not expose SSH credentials.
- Do not expose Instabox API tokens.
- Keep sensitive configuration in the Spring Boot backend.
- Treat all VITE_ variables as public browser configuration.

## 22. Required Dependencies

### Core Dependencies

```bash
npm install react-router-dom
npm install @reduxjs/toolkit react-redux
npm install react-hook-form zod @hookform/resolvers
npm install @tanstack/react-table
npm install lucide-react
npm install sonner
```

### Tailwind CSS

```bash
npm install tailwindcss @tailwindcss/vite
```

### Development Dependencies

```bash
npm install -D @types/node
```

### Optional Dependencies

Install only when required.

```bash
npm install axios
npm install @xterm/xterm
npm install @xterm/addon-fit
npm install recharts
```

### shadcn/ui Components

```bash
npx shadcn@latest add button dialog alert-dialog
npx shadcn@latest add input label select textarea
npx shadcn@latest add card table badge
npx shadcn@latest add sidebar sheet dropdown-menu
npx shadcn@latest add checkbox switch separator
npx shadcn@latest add tooltip tabs scroll-area
npx shadcn@latest add skeleton progress sonner
npx shadcn@latest add command popover
npx shadcn@latest add breadcrumb pagination avatar
```

### Dependencies Not Required

- Zustand
- TanStack Query
- Legacy Redux package setup
- Material UI

RTK Query is included in Redux Toolkit.

TanStack Table is independent of TanStack Query
and remains part of the architecture.

Remove existing dependencies only after migrating
all related application code.

## 23. Development Commands

```bash
# Start development server
npm run dev

# Production build
npm run build

# Preview production build
npm run preview

# Run ESLint
npm run lint

# TypeScript validation
npx tsc -b

# Add shadcn/ui component
npx shadcn@latest add button
```

## 24. Performance Guidelines

- Use lazy loading for feature pages.
- Avoid unnecessary component re-renders.
- Use selective Redux subscriptions.
- Use memoized selectors when necessary.
- Use RTK Query caching.
- Use appropriate polling intervals.
- Avoid storing duplicate data.
- Use pagination for large datasets.
- Use virtualization for large tables when required.
- Avoid unnecessary useEffect calls.
- Clean up timers and event listeners.
- Clean up WebSocket connections.
- Avoid unnecessary dependencies.
- Measure performance before introducing optimizations.

## 25. Security Guidelines

- Never expose backend secrets in frontend code.
- Never store passwords in Redux.
- Never store private API keys in localStorage.
- Prefer secure HttpOnly cookies for session authentication
  when supported by the backend.
- Validate user input.
- Sanitize untrusted HTML when rendering is necessary.
- Do not bypass backend authorization.
- Use HTTPS and WSS in production.
- Handle authentication expiration.
- Clear sensitive application state during logout.
- Reset relevant RTK Query caches during logout.
- Do not log sensitive information.

## 26. Architecture Rules

1. Follow Feature-Based Architecture.
2. Keep business logic inside the corresponding feature.
3. Keep shared components independent of business features.
4. Use TypeScript for all application code.
5. Avoid using the any type.
6. Use the @/ import alias for shared modules.
7. Use relative imports within the same feature.
8. Use shadcn/ui for base UI components.
9. Use Radix UI as the UI primitive library.
10. Use Tailwind CSS v4 for styling.
11. Do not introduce Material UI.
12. Use reusable components wherever appropriate.
13. Avoid unnecessary component wrappers.
14. Use Redux Toolkit for shared client state.
15. Use RTK Query for server state.
16. Maintain one global Redux store.
17. Maintain a shared RTK Query base API.
18. Use injectEndpoints for feature APIs.
19. Do not duplicate API data in Redux slices.
20. Use typed Redux hooks.
21. Keep Redux state serializable.
22. Use React Context for global modal and theme.
23. Use React Hook Form and Zod for forms.
24. Use Sonner for notifications.
25. Use Lucide React for icons.
26. Use TanStack Table for advanced data tables.
27. Support responsive layouts.
28. Support light and dark themes.
29. Handle loading, error and empty states.
30. Use lazy loading for feature pages.
31. Avoid circular dependencies.
32. Export public feature interfaces through index.ts.
33. Do not create unnecessary folders or abstractions.
34. Do not expose API keys or credentials.
35. Follow consistent naming conventions.
36. Do not introduce Zustand.
37. Do not introduce TanStack Query.
38. Prefer fetchBaseQuery for standard REST API integration.
39. Use Axios only when specifically required.
40. Keep application architecture modular and maintainable.

## 27. AI Coding Assistant Instructions

When generating or modifying code in this project:

- Read and follow FRONTEND_ARCHITECTURE.md.
- Preserve the existing technology stack.
- Follow Feature-Based Architecture.
- Reuse existing components before creating new ones.
- Place new files inside the appropriate feature directory.
- Generate strongly typed TypeScript code.
- Follow existing naming conventions.
- Use Redux Toolkit for shared client state.
- Use RTK Query for backend API integration.
- Use the existing baseApi and injectEndpoints.
- Use typed Redux hooks.
- Do not duplicate RTK Query data inside Redux slices.
- Use shadcn/ui and Tailwind CSS for UI development.
- Use Radix UI-compatible components.
- Use the Nova design preset conventions.
- Use the existing global modal provider.
- Do not create duplicate modal implementations.
- Do not introduce Zustand.
- Do not introduce TanStack Query.
- Do not introduce Material UI.
- Do not introduce unnecessary dependencies.
- Do not duplicate existing business logic.
- Keep components small and maintainable.
- Separate UI, business logic and API integration.
- Include loading, error and empty states.
- Ensure responsive design.
- Ensure dark mode compatibility.
- Ensure accessibility.
- Preserve existing functionality.
- Do not modify unrelated features.
- Do not invent backend endpoints.
- Match existing backend request and response contracts.
- Do not expose sensitive credentials.
- Validate TypeScript and build errors after changes.
- Run lint checks after implementation.
- Ask for clarification before major architectural changes.

## 28. Final Architecture Diagram

```text
                    React Application
                            │
                      AppProviders
                            │
          ┌─────────────────┼─────────────────┐
          │                 │                 │
    ReduxProvider     ThemeProvider     ModalProvider
          │                                   │
     Redux Store                           AppModal
          │                                   │
    ┌─────┴──────┐                       shadcn/ui
    │            │
Redux Toolkit  RTK Query
Client State   Server State
    │            │
    │         Base API
    │            │
    │       fetchBaseQuery
    │            │
    │      Spring Boot API
    │
Feature Slices
    │
    ├── Authentication
    ├── Machines
    ├── Organizations
    ├── Terminal
    ├── SFTP
    └── Settings
```

## 29. Architecture Objectives

Build a scalable, maintainable, modular and reusable
enterprise-grade frontend application.

Architecture Style:

- Feature-Based Architecture
- Modular Monolith Frontend
- Component-Based Architecture
- Centralized State Management

Primary Principles:

- Separation of Concerns
- Single Responsibility Principle
- Reusability
- Type Safety
- Feature Isolation
- Loose Coupling
- High Cohesion
- Maintainability
- Scalability
- Consistency
- Security
- Accessibility
- Performance

## 30. Architecture Status

This document defines the intended frontend architecture
and development standards for the Instabox Manager project.

Create folders, components, Redux slices and abstractions
only when required.

Not every listed component or feature is necessarily
implemented.

All future development should follow this architecture.

## 31. UI/UX Design Architecture

### Design Style

The entire application must follow an Atlassian
Jira-inspired enterprise UI design.

The application must provide a clean, compact,
professional and consistent infrastructure
management experience.

### Design Technology

- React
- TypeScript
- shadcn/ui
- Radix UI
- Tailwind CSS v4
- Lucide React
- Geist Font
- Redux Toolkit
- RTK Query

### Design Principles

- Enterprise-grade interface.
- Compact component density.
- Consistent spacing.
- Minimal shadows.
- Subtle borders.
- Neutral backgrounds.
- Blue primary accent.
- Accessible components.
- Responsive layouts.
- Light and dark theme support.
- Consistent typography.
- Reusable components.
- Minimal visual clutter.
- Predictable navigation.

### Application Layout

```text
Application
├── Global Header
│   ├── Application Logo
│   ├── Workspace Switcher
│   ├── Global Search
│   ├── Create Button
│   ├── Notifications
│   ├── Settings
│   └── User Profile
│
├── Collapsible Sidebar
│   ├── Workspace
│   ├── Infrastructure
│   ├── Operations
│   ├── Observability
│   └── Administration
│
└── Main Content
    ├── Breadcrumb
    ├── Page Header
    ├── Page Actions
    ├── Tabs
    ├── Search and Filters
    ├── Content
    └── Pagination
```

### Layout Specifications

| Property                | Value        |
| ----------------------- | ------------ |
| Header height           | 56px         |
| Sidebar width           | 240px        |
| Collapsed sidebar width | 56px         |
| Body font size          | 14px         |
| Table font size         | 13px         |
| Page title size         | 24px         |
| Table row height        | 40-44px      |
| Border radius           | 4-6px        |
| Font                    | Geist        |
| Icon library            | Lucide React |
| Component density       | Compact      |
| Shadow usage            | Minimal      |

### Colour System

| Design Token  | Light Mode   | Dark Mode    |
| ------------- | ------------ | ------------ |
| Primary       | 🔵 `#0C66E4` | 🔵 `#579DFF` |
| Primary hover | 🔵 `#0055CC` | 🔵 `#85B8FF` |
| Background    | ⬜ `#FFFFFF` | ⬛ `#1D2125` |
| Sidebar       | ⬜ `#F7F8F9` | ⬛ `#161A1D` |
| Surface       | ⬜ `#FFFFFF` | ⬛ `#22272B` |
| Border        | ◻️ `#DCDFE4` | ◼️ `#38414A` |
| Text          | ⬛ `#172B4D` | ⬜ `#DEE4EA` |
| Muted text    | ◼️ `#626F86` | ◻️ `#9FADBC` |
| Success       | 🟢 `#216E4E` | 🟢 `#7EE2B8` |
| Warning       | 🟠 `#974F0C` | 🟡 `#F5CD47` |
| Danger        | 🔴 `#AE2E24` | 🔴 `#F87168` |
| Selected      | 🔵 `#E9F2FF` | 🔵 `#1C2B41` |

### Colour System Rules

- Maintain all colours in src/index.css.
- Use centralized CSS variables.
- Map colours to shadcn/ui semantic tokens.
- Integrate tokens with Tailwind CSS v4.
- Support light, dark and system themes.
- Do not hardcode colours inside components.
- Use consistent semantic status colours.
- Maintain accessible colour contrast.

Define these colours using centralized CSS variables.

Map the design tokens to shadcn/ui theme variables.

Do not hardcode colours inside feature components.

### Shared Layout Components

- AppLayout
- AppHeader
- AppSidebar
- AppSidebarGroup
- AppSidebarItem
- AppContent
- AppWorkspaceSwitcher
- AppUserMenu
- AppNotificationPanel

### Shared UI Components

- AppModal
- AppDrawer
- AppConfirmDialog
- AppDataTable
- AppPageHeader
- AppBreadcrumb
- AppToolbar
- AppSearch
- AppFilterBar
- AppStatusBadge
- AppTabs
- AppDropdown
- AppPagination
- AppDetailPanel
- AppEmptyState
- AppErrorState
- AppLoading
- AppCommandPalette
- AppContextMenu

### Sidebar Requirements

- Collapsible sidebar.
- Grouped navigation.
- Active route highlighting.
- Icon-only collapsed mode.
- Tooltip support.
- Nested navigation.
- Scrollable navigation.
- Responsive mobile drawer.
- Persist sidebar preferences.
- Keyboard accessibility.

### Global Header Requirements

- Application branding.
- Workspace selector.
- Global search.
- Create action.
- Notification panel.
- Theme switcher.
- User profile menu.
- Settings shortcut.
- Keyboard shortcuts.

### Page Layout Standard

Every feature page should follow this structure
where applicable:

1. Breadcrumb.
2. Page title.
3. Page description.
4. Primary action.
5. Secondary actions.
6. Navigation tabs.
7. Search and filters.
8. Main content.
9. Pagination.

### Data Table Design

Data tables must follow a compact Jira-inspired style.

Required features where applicable:

- Compact rows.
- Sticky table header.
- Search.
- Filtering.
- Sorting.
- Pagination.
- Row selection.
- Bulk actions.
- Column visibility.
- Status badges.
- Row action menus.
- Loading skeletons.
- Empty states.
- Error states.
- Server-side pagination.
- Responsive horizontal scrolling.

Prefer data tables over large cards for
infrastructure resource management.

### Detail Panel Architecture

Use right-side detail panels for resource details
when appropriate.

Applicable features:

- Virtual machines.
- Organizations.
- Ports.
- Docker containers.
- SSH sessions.
- Monitoring events.
- Activity logs.

The detail panel should support:

- Dynamic title.
- Dynamic content.
- Configurable width.
- Tabs.
- Resource metadata.
- Action buttons.
- Scrollable content.
- Responsive full-screen mode.

Use a dedicated page when resource details
require a complex workspace.

### Modal Design

All modal windows must use the centralized
AppModal and ModalProvider architecture.

Supported modal sizes:

- xs
- sm
- md
- lg
- xl
- 2xl
- 3xl
- 4xl
- 5xl
- 6xl
- 7xl
- full
- custom

Modal styling must follow the application
design system.

Do not create duplicate modal implementations.

### Status Badge Design

Use consistent semantic status colours.

| Status       | Colour  |
| ------------ | ------- |
| Running      | Green   |
| Connected    | Green   |
| Healthy      | Green   |
| Stopped      | Neutral |
| Disconnected | Neutral |
| Suspended    | Amber   |
| Pending      | Amber   |
| Starting     | Blue    |
| Processing   | Blue    |
| Failed       | Red     |
| Error        | Red     |
| Unknown      | Neutral |

Do not communicate status using colour alone.
Always include readable status text.

### Interaction Design

- Use dropdown menus for secondary actions.
- Use confirmation dialogs for destructive actions.
- Use tooltips for icon-only buttons.
- Use toast notifications for action results.
- Use skeletons for initial loading.
- Use inline errors for form validation.
- Use empty states for unavailable data.
- Use detail panels for quick resource inspection.
- Use dedicated pages for complex workflows.
- Use keyboard-accessible controls.
- Use consistent focus indicators.

### Theme Architecture

Support both light and dark themes.

Use:

- CSS design tokens.
- Tailwind CSS theme variables.
- shadcn/ui semantic colour variables.
- Centralized ThemeProvider.

Persist the selected theme.

Supported theme modes:

- Light.
- Dark.
- System.

### Responsive Design

Desktop:

- Full sidebar.
- Compact data tables.
- Split detail panels.
- Multi-column layouts.

Tablet:

- Collapsible sidebar.
- Responsive content.
- Adjustable detail panels.

Mobile:

- Drawer-based navigation.
- Full-screen detail panels.
- Responsive tables.
- Stacked forms.
- Touch-friendly controls.

### UI Restrictions

- Do not use Material UI.
- Do not use Bootstrap.
- Do not introduce another UI framework.
- Do not use excessive gradients.
- Do not use excessive shadows.
- Do not use unnecessarily large border radii.
- Do not use oversized cards.
- Do not hardcode theme colours.
- Do not duplicate shared components.
- Do not introduce inconsistent page layouts.
- Do not create unnecessary animations.
- Do not use Atlassian logos or proprietary branding.

### AI UI Development Instructions

When generating any frontend UI:

1. Follow the Jira-inspired enterprise design.
2. Use shadcn/ui components.
3. Use Radix UI-compatible components.
4. Use Tailwind CSS v4.
5. Use Lucide React icons.
6. Use centralized design tokens.
7. Reuse existing layout components.
8. Reuse existing shared components.
9. Maintain compact component density.
10. Follow consistent spacing and typography.
11. Support light and dark themes.
12. Support responsive layouts.
13. Include accessible interactions.
14. Include loading, error and empty states.
15. Prefer tables for infrastructure resources.
16. Use detail panels for resource inspection.
17. Use the global modal provider.
18. Use Redux Toolkit for shared client state.
19. Use RTK Query for backend integration.
20. Preserve feature-based architecture.
21. Avoid unnecessary dependencies.
22. Maintain visual consistency across all pages.

### Final UI Objective

Build a professional enterprise infrastructure
management application inspired by Atlassian Jira,
using a consistent, reusable and accessible
design system.

The entire application should feel like one
unified product rather than independently
designed pages.

## 32. Application Layout Architecture

### Architecture Style

- Provider-Based Feature Architecture.
- Modular Monolith Frontend.
- Jira-inspired enterprise UI.
- Sidebar-only application layout.
- Configuration-driven navigation.

### Application Layout

The application must contain only two primary areas:

1. Global Sidebar.
2. Main Content Area.

Do not create a global AppBar, TopBar, Navbar,
or horizontal application header.

Every feature page must use the reusable
AppPageHeader component.

```text
Application
├── AppSidebar
│   ├── AppSidebarHeader
│   ├── AppSidebarContent
│   └── AppSidebarFooter
│
└── AppContent
    └── Feature Page
        ├── AppPageHeader
        ├── Feature Toolbar
        └── Feature Content
```

### Provider-Based Feature Structure

```text
features/
├── dashboard/
├── instabox/
│   ├── overview/
│   ├── machines/
│   ├── organizations/
│   ├── ports/
│   ├── docker/
│   ├── ssh/
│   ├── sftp/
│   ├── monitoring/
│   ├── shared/
│   ├── instabox.navigation.ts
│   ├── instabox.routes.tsx
│   └── index.ts
│
├── cloudflare/
│   ├── overview/
│   ├── accounts/
│   ├── workers/
│   ├── domains/
│   ├── dns/
│   ├── tunnels/
│   ├── r2/
│   ├── kv/
│   ├── d1/
│   ├── shared/
│   ├── cloudflare.navigation.ts
│   ├── cloudflare.routes.tsx
│   └── index.ts
│
├── huggingface/
│   ├── overview/
│   ├── accounts/
│   ├── models/
│   ├── datasets/
│   ├── spaces/
│   ├── buckets/
│   ├── shared/
│   ├── huggingface.navigation.ts
│   ├── huggingface.routes.tsx
│   └── index.ts
│
├── authentication/
├── profile/
└── settings/
```

Each provider owns its feature modules, routes,
navigation configuration and provider-specific
shared components.

Each individual feature may contain:

- pages/
- components/
- services/
- store/
- hooks/
- types/
- schemas/
- utils/
- constants/
- routes.tsx
- index.ts

Create folders only when required.

### Shared Layout File Structure

```text
components/
├── common/
│   ├── AppPageHeader.tsx
│   ├── AppPageContainer.tsx
│   ├── AppModal.tsx
│   ├── AppDrawer.tsx
│   ├── AppDataTable.tsx
│   ├── AppToolbar.tsx
│   ├── AppBreadcrumb.tsx
│   └── AppDetailPanel.tsx
│
└── layout/
    ├── AppLayout.tsx
    ├── AppContent.tsx
    └── sidebar/
        ├── AppSidebar.tsx
        ├── AppSidebarHeader.tsx
        ├── AppSidebarContent.tsx
        ├── AppSidebarFooter.tsx
        ├── AppSidebarProviderGroup.tsx
        ├── AppSidebarNavigationItem.tsx
        ├── AppSidebarToggle.tsx
        ├── AppSidebarUserMenu.tsx
        ├── sidebar.config.ts
        └── sidebar.types.ts
```

### Sidebar Header

The sidebar header must contain:

- Application logo.
- Application name.
- Application version.
- Sidebar collapse and expand button.

Application name and version must come from
centralized application configuration.

Do not hardcode the application version
inside layout components.

### Sidebar Content

The sidebar content must contain:

- General navigation.
- Dashboard navigation.
- Provider navigation groups.
- Provider-specific feature navigation.

Supported provider groups:

- Instabox.
- Cloudflare.
- Hugging Face.

Future providers must be added through
navigation configuration.

### Provider Accordion Behaviour

- Only one provider group may be expanded.
- Opening a provider closes the previous provider.
- Clicking an expanded provider closes it.
- Child navigation items appear below the provider.
- Active navigation items must be highlighted.
- Synchronize the expanded provider with the active route.
- Support direct URLs and browser refresh.
- Support keyboard navigation.
- Use subtle expansion animations.
- Do not maintain separate expansion booleans
  for every provider.

Use one Redux state property:

```typescript
expandedProvider: string | null;
```

### Sidebar Footer

The sidebar footer must remain at the bottom.

Required components:

- Application Settings.
- Theme Switcher.
- User Avatar.
- User Name.
- User Role.
- User Dropdown Menu.

User dropdown actions may include:

- Profile.
- Preferences.
- Application Settings.
- Sign Out.

### Sidebar Layout Specifications

| Property               | Value              |
| ---------------------- | ------------------ |
| Expanded width         | 248px              |
| Collapsed width        | 56px               |
| Height                 | 100dvh             |
| Header height          | 64px               |
| Navigation item height | 34-36px            |
| Navigation font size   | 13px               |
| Navigation icon size   | 16px               |
| Provider font weight   | 600                |
| Child indentation      | 28px               |
| Border radius          | 4-6px              |
| Transition duration    | 150-200ms          |
| Footer position        | Bottom             |
| Content overflow       | Independent scroll |
| Navigation type        | Single accordion   |
| Mobile navigation      | Overlay drawer     |

### Collapsed Sidebar

When the sidebar is collapsed:

- Display navigation icons only.
- Hide application name and version.
- Retain application logo.
- Retain sidebar expansion control.
- Display tooltips for navigation icons.
- Display provider child items through popovers.
- Retain user avatar.
- Retain application settings icon.
- Retain theme switcher icon.
- Maintain active navigation highlighting.

### Main Content Area

The main content area must:

- Occupy all remaining application width.
- Adjust automatically when the sidebar collapses.
- Render feature routes using React Router Outlet.
- Support independent vertical scrolling.
- Support responsive layouts.
- Prevent unnecessary horizontal overflow.
- Use consistent page padding.
- Support full-width feature pages.
- Support complex terminal and file manager layouts.

Recommended page padding:

- Desktop: 24px.
- Tablet: 16px.
- Mobile: 12px.

### Reusable Page Header

Location:

src/components/common/AppPageHeader.tsx

Every feature page must use AppPageHeader.

The component must provide two primary sections.

Left section:

- Breadcrumb.
- Page icon.
- Page title.
- Subtitle.
- Description.
- Status badge.
- Resource count.
- Additional metadata.

Right section:

- Primary action.
- Secondary actions.
- Refresh action.
- Export action.
- Create action.
- Dropdown actions.
- Custom React components.

All properties except title are optional.

```typescript
interface AppPageHeaderProps {
  title: string;
  subtitle?: string;
  description?: string;
  icon?: ReactNode;
  badge?: ReactNode;
  breadcrumb?: ReactNode;
  metadata?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  bordered?: boolean;
}
```

The PageHeader must not contain feature-specific
business logic or backend API calls.

Feature pages provide their own actions and metadata.

### Standard Page Layout

```text
Feature Page
├── AppPageHeader
│   ├── Left Section
│   │   ├── Breadcrumb
│   │   ├── Title
│   │   ├── Subtitle
│   │   └── Metadata
│   │
│   └── Right Section
│       ├── Secondary Actions
│       └── Primary Action
│
├── Optional Tabs
├── Optional Toolbar
├── Optional Filters
└── Main Feature Content
```

### Navigation Configuration

Every provider must define its own navigation file.

Examples:

- instabox.navigation.ts
- cloudflare.navigation.ts
- huggingface.navigation.ts

The global sidebar.config.ts must combine
all provider navigation configurations.

Do not hardcode provider-specific navigation
inside AppSidebar.tsx.

Use reusable navigation group and navigation
item components.

### Layout State Management

Use Redux Toolkit.

Location:

src/store/slices/layoutSlice.ts

```typescript
interface LayoutState {
  sidebarCollapsed: boolean;
  expandedProvider: string | null;
  mobileSidebarOpen: boolean;
}
```

Required actions:

- toggleSidebar
- setSidebarCollapsed
- toggleProvider
- setExpandedProvider
- setMobileSidebarOpen

Persist sidebar collapse preference when appropriate.

Do not persist temporary mobile drawer state.

Derive active navigation items from React Router.

Do not duplicate active route state inside Redux.

### Responsive Layout

Desktop:

- Expanded or collapsed sidebar.
- Main content occupies remaining width.
- Page header actions aligned to the right.

Tablet:

- Collapsible sidebar.
- Responsive page content.
- Page header actions may wrap.

Mobile:

- Overlay sidebar drawer.
- Sidebar opening control inside page layout.
- No global AppBar.
- Page header actions may stack.
- Close mobile drawer after navigation.

### UI Design Requirements

- Follow the Jira-inspired colour system.
- Use centralized CSS design tokens.
- Use shadcn/ui components.
- Use Radix UI primitives.
- Use Tailwind CSS v4.
- Use Lucide React icons.
- Use Geist typography.
- Support light, dark and system themes.
- Maintain compact component density.
- Maintain consistent spacing.
- Use minimal shadows.
- Use subtle borders.
- Support accessible keyboard interactions.

### Architecture Restrictions

- Do not create a global AppBar.
- Do not create a global TopBar.
- Do not create duplicate sidebars.
- Do not create separate layouts for each provider.
- Do not hardcode provider navigation.
- Do not allow multiple provider groups to expand.
- Do not duplicate PageHeader components.
- Do not hardcode colours inside feature components.
- Do not introduce Material UI.
- Do not introduce Zustand.
- Do not introduce TanStack Query.
- Do not duplicate server state in Redux slices.

### AI Coding Assistant Instructions

When implementing the application layout:

1. Use one shared AppLayout.
2. Use one global AppSidebar.
3. Separate sidebar header, content and footer.
4. Implement single-provider accordion navigation.
5. Use provider-owned navigation configuration.
6. Use Redux Toolkit for shared layout state.
7. Synchronize provider expansion with React Router.
8. Use AppPageHeader for every feature page.
9. Align page titles and metadata to the left.
10. Align page actions to the right.
11. Support responsive page header actions.
12. Do not create a global application header.
13. Preserve the provider-based feature structure.
14. Reuse existing shadcn/ui components.
15. Follow centralized Jira-inspired design tokens.
16. Support light and dark themes.
17. Support collapsed sidebar navigation.
18. Support mobile overlay navigation.
19. Maintain independent sidebar and content scrolling.
20. Keep all layout components reusable.

### Final Layout Objective

Build a unified infrastructure management application
with a single sidebar, provider-based accordion
navigation and a reusable page header.

The application must provide consistent navigation
and visual design across Instabox, Cloudflare,
Hugging Face and all future infrastructure providers.
