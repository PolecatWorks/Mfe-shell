# Architecture Contract: MFE Shell Keycloak OIDC Authentication & Client Claims Distribution

> [!NOTE]
> **Canonical Ecosystem Contract**: `PolecatWorks/Mfe-shell` is the canonical owner of the ecosystem OIDC/PKCE authentication and realm-group contract. Downstream repositories (`Angry-agent`, `Graphrag`, `data-engine`, `agent-as-data`) link here rather than duplicating this specification.

## Overview
This architecture contract defines how **Mfe-shell (`mfe-shell-container` and `@polecatworks/mfe-shared`)** acts as the single authentication authority for the entire PolecatWorks ecosystem.

It specifies:
1. **Public OIDC Client Integration**: Running Authorization Code flow with PKCE using `angular-oauth2-oidc` against Keycloak client `polecatworks-portal-ui`.
2. **Independent Per-Backend Audience Scopes**: Each backend API owns an independent `KeycloakClientScope` (`angry-agent-api-scope`, `graphrag-api-scope`, `data-engine-api-scope`, `agent-as-data-api-scope`) mapping its `aud` claim. `polecatworks-portal-ui` attaches all 4 as `defaultClientScopes` so portal JWTs can access all 4 backends, while any standalone or restricted client can be granted only 1 or 2 scopes to strictly limit its JWT audiences.
3. **Reactive Token Lifecycle in `@polecatworks/mfe-shared`**: Silent refresh of access tokens and broadcast via `SharedContextService` to all mounted federated microfrontends.
4. **Zero Mock/Fake Fallback Policy**: Enforcing genuine OIDC login across development, staging, and production clusters.

---

## Architecture Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Shell as Mfe-shell (mfe-shell-container)
    participant Keycloak as Keycloak (auth.svc)
    participant SharedCtx as SharedContextService (@polecatworks/mfe-shared)
    participant ChildMFE as Child MFE (e.g. agent-ui, de-fe)
    participant Backend as Backend API (e.g. agent-be)

    User->>Shell: Navigates to Portal
    Shell->>Keycloak: Check Session / PKCE Auth Redirect
    Keycloak-->>User: Present Login Screen
    User->>Keycloak: Authenticate (Credentials / SSO)
    Keycloak-->>Shell: Return Auth Code + Exchange for Tokens
    Shell->>SharedCtx: setContext({ user, roles, accessToken, claims })
    Shell->>ChildMFE: Mounts Remote Microfrontend
    ChildMFE->>SharedCtx: getAccessToken()
    ChildMFE->>Backend: Request with Bearer AccessToken
    Backend-->>ChildMFE: 200 OK (Validated via JWKS)

    Note over Shell,Keycloak: Background Silent Refresh
    Shell->>Keycloak: Refresh Token Exchange
    Keycloak-->>Shell: New Access Token
    Shell->>SharedCtx: setContext(updatedAccessToken)
    ChildMFE->>SharedCtx: Next HTTP request gets fresh AccessToken
```

---

## Specification Details

### 1. Keycloak Client Configuration (`KeycloakClient: polecatworks-portal-ui`)
- **Type**: Public client (`public: true`)
- **Protocol**: OpenID Connect (OIDC)
- **Grant Types**: Authorization Code with PKCE (`standardFlowEnabled: true`, `pkceCodeChallengeMethod: "S256"`)
- **Redirect URIs**:
  - `https://ai.dev.polecatworks.com/*`
  - `http://localhost:4200/*`
- **Default Client Scopes** *(independent per-API scopes; attach any subset to other clients for least-privilege access)*:
  - `openid`, `profile`, `email`, `roles`, `web-origins`, `role_list`
  - `angry-agent-api-scope` → adds `aud: angry-agent-api`
  - `data-engine-api-scope` → adds `aud: data-engine-api`
  - `graphrag-api-scope` → adds `aud: graphrag-api`
  - `agent-as-data-api-scope` → adds `aud: agent-as-data-api`

### 2. `@polecatworks/mfe-shared` Integration Contract
`SharedContextService` provides reactive observables and synchronous accessors:
```typescript
export interface UserContext {
  userId: string;          // Extracted from 'sub'
  username: string;        // 'preferred_username'
  email: string;           // 'email'
  roles: string[];         // Global realm roles
  clientRoles: Record<string, string[]>; // Map of clientId -> roles[]
  accessToken: string;     // Active Bearer JWT
}
```
All federated child MFEs (`agent-ui`, `de-fe`, `mfe1`, `agent-as-data`) must query `SharedContextService` rather than establishing their own auth flows or using local mock credentials.

### 3. Ecosystem Realm Groups & Roles Distribution
To grant coherent, end-to-end access across all ecosystem backends, Keycloak provides standard realm groups (`KeycloakRealmGroup`):

#### A. `DataAgentAdmins` (`metadata.name: data-agent-admins`)
Grants full administrative privileges across all 4 ecosystem backend APIs:
- `angry-agent-api`: `["agent:execute", "agent:create", "agent:admin"]`
- `graphrag-api`: `["graph:read", "graph:write", "graph:admin"]`
- `data-engine-api`: `["profile:run", "query:run", "compute:execute", "dataset:admin"]`
- `agent-as-data-api`: `["agent:read", "agent:author", "agent:publish", "governance:admin"]`

#### B. `DataAgentUsers` (`metadata.name: data-agent-users`)
Grants standard operational and authoring privileges for daily workflows:
- `angry-agent-api`: `["agent:execute", "agent:create"]`
- `graphrag-api`: `["graph:read", "graph:write"]`
- `data-engine-api`: `["profile:run", "query:run", "compute:execute"]`
- `agent-as-data-api`: `["agent:read", "agent:author"]`

