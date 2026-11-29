# Spec 03: Keycloak OIDC Authentication, Audience Scopes & Claims Distribution

- **Status**: `complete`
- **Derived From**: [keycloak-oidc-and-claims-contract.md](../architecture/keycloak-oidc-and-claims-contract.md)
- **Dependencies**: [01-shared-canvas-service-spec.md](./01-shared-canvas-service-spec.md), [02-mfe1-canvas-wrappers-and-shell-config-spec.md](./02-mfe1-canvas-wrappers-and-shell-config-spec.md)

---

## 1. Objective

Formally specify and test the end-to-end OIDC authentication, token lifecycle, and claims distribution architecture in `Mfe-shell`:
1. **Public Keycloak Client Integration (`polecatworks-portal-ui`)**: Execute Authorization Code Flow with PKCE using `angular-oauth2-oidc`.
2. **Independent Per-Backend Audience Scopes**: Guarantee tokens minted by Keycloak for `polecatworks-portal-ui` contain audiences for all 4 backend microservices via 4 independent `KeycloakClientScope`s (`angry-agent-api-scope`, `graphrag-api-scope`, `data-engine-api-scope`, `agent-as-data-api-scope`), so other clients can be scoped to any 1 or 2 backends independently.
3. **Ecosystem Realm Groups Mapping**: Verify and surface roles granted via `DataAgentAdmins` and `DataAgentUsers` realm groups.
4. **Reactive Token Lifecycle in `@polecatworks/mfe-shared`**: Silent token renewal and reactive propagation across mounted child MFEs via `SharedContextService`.
5. **Zero Mock/Fake Auth Policy**: Enforce authenticated user sessions across all portal views with zero fallback mock identities.

---

## 2. Authentication & Claims Architecture

```mermaid
sequenceDiagram
    autonumber
    actor User as Portal User
    participant Shell as Mfe-shell (mfe-shell-container)
    participant Keycloak as Keycloak (auth.svc:8080)
    participant Shared as SharedContextService (@polecatworks/mfe-shared)
    participant Child as Child MFE (agent-ui / de-fe / aad-fe)
    participant Backend as Backend API (Axum / Rust)

    User->>Shell: Access Portal Root (/)
    Shell->>Keycloak: Discover /.well-known/openid-configuration & check session
    alt Not Logged In
        Shell->>Keycloak: Initiate PKCE Auth Redirect
        Keycloak-->>User: Present Login Form
        User->>Keycloak: Submit Credentials / MFA
        Keycloak-->>Shell: Authorization Code Redirect
        Shell->>Keycloak: Token Exchange (code + code_verifier)
    end
    Keycloak-->>Shell: Return JWTs (Access Token + ID Token + Refresh Token)
    Shell->>Shared: setContext({ userId, username, email, roles, clientRoles, accessToken })
    Shell->>Child: Mount Remote MFE Component
    Child->>Shared: getAccessToken() / context$
    Child->>Backend: HTTP Request + Bearer <accessToken>
    Backend-->>Child: 200 OK (Validated via JWKS)

    Note over Shell,Keycloak: Background Silent Refresh via Refresh Token
    Shell->>Keycloak: Refresh Token Grant
    Keycloak-->>Shell: Fresh Access Token
    Shell->>Shared: setContext(updatedContext)
    Child->>Shared: Next request receives renewed token
```

---

## 3. Detailed Component Contracts

### 3.1 Keycloak Client & Scope Definitions (`fluxcd-dev/`)
- **Client `polecatworks-portal-ui`** (`fluxcd-dev/keycloak-ui.yaml`):
  - `public: true`, `standardFlowEnabled: true`, `pkceCodeChallengeMethod: "S256"`
  - `defaultClientScopes`: includes `angry-agent-api-scope`, `graphrag-api-scope`, `data-engine-api-scope`, `agent-as-data-api-scope`, `profile`, `email`, `roles`
- **Independent Per-API `KeycloakClientScope`s**:
  - `angry-agent-api-scope` → audience `angry-agent-api`
  - `graphrag-api-scope` → audience `graphrag-api`
  - `data-engine-api-scope` → audience `data-engine-api`
  - `agent-as-data-api-scope` → audience `agent-as-data-api`
- **Realm Groups `data-agent-admins` & `data-agent-users`** (`fluxcd-dev/keycloak-service-capture.yaml`):
  - Map complete matrix of client roles across all 4 APIs.

### 3.2 `mfe-shell-container` Auth Configuration (`src/app/auth.config.ts`) & Lifecycle (`src/app/app.ts`)
- `initializeAuthConfig(httpClient, oauthService)` loads and fail-fast validates `/assets/contents/auth-config.json` via `validateAuthConfig()` (requiring non-empty `issuer`, `clientId`, `redirectUri`, `scope`).
- `parseOidcClaims(idClaims, accessToken)` merges ID-token identity fields (`sub`, `preferred_username`, `email`, `name`) with decoded JWT payload claims from the **Access Token** (`realm_access.roles`, `resource_access.<clientId>.roles`, `groups`), since Keycloak maps backend audience/client roles to the access token.
- `App` (`src/app/app.ts`) subscribes to `oauthService.events` with `OnDestroy` cleanup:
  - `token_received` / `token_refreshed` → updates `SharedContextService.setContext(...)`.
  - `logout` / `session_terminated` / `token_expires` → clears `SharedContextService.clearContext()`.
- `authInterceptor` (`src/app/interceptors/auth.interceptor.ts`) attaches `Authorization: Bearer <token>` **only** to configured API paths (default `/api/`) and never leaks tokens to external origins or static config fetches.

### 3.3 `SharedContextService` (`@polecatworks/mfe-shared`)
```typescript
export interface UserContext {
  userId?: string;
  username: string;
  name: string;
  email?: string;
  roles: string[];
  groups?: string[];
  clientRoles?: Record<string, string[]>;
  claims?: Record<string, unknown>;
  accessToken?: string;
}

export class SharedContextService {
  readonly context$: Observable<UserContext | null>;

  setContext(context: UserContext): void;
  clearContext(): void;
  getContext(): UserContext | null;
  getAccessToken(): string | undefined;
  getClientRoles(clientId: string): string[];
  hasRole(clientId: string, role: string): boolean;
  hasClientRole(clientId: string, role: string): boolean;
  isDataAgentAdmin(): boolean;
}
```

### 3.4 `SharedHttpService` (`@polecatworks/mfe-shared`)
- Provides the ecosystem's shared HTTP and SSE client for mounted and standalone MFE remotes:
  - Automatically injects `Authorization: Bearer <token>` from `SharedContextService.getAccessToken()` **only** when the request URL matches configured API prefixes (default `['/api/']`), never leaking credentials to external origins or static assets.
  - Propagates W3C `traceparent` header when an active OpenTelemetry span exists.
  - Surfaces typed `401`/`403` auth errors via an observable (`authError$`) without swallowing errors or hardcoding absolute shell redirects.
  - Exposes `streamSse<T>(url, options)` built on native `fetch()` with scoped Bearer injection, `AbortSignal` support, and incremental `data:` SSE frame parsing for AG-UI streaming (`POST /api/agent/run`).

---

## 4. Test Strategy

### 4.1 Unit Tests (`mfe-shell-container` & `@polecatworks/mfe-shared`)
- **`shared-context.service.spec.ts`**:
  - Verify context initialization, `clearContext()`, token retrieval, and reactive observable updates.
  - Verify `hasRole(clientId, role)` / `hasClientRole(clientId, role)` across multiple client role definitions.
  - Verify `isDataAgentAdmin()` returns `true` when `DataAgentAdmins` / `data-agent-admins` group or admin client roles are present, and `false` otherwise.
- **`shared-http.service.spec.ts`**:
  - Verify Bearer header is attached for `/api/*` requests and **omitted** for external URLs or `/assets/*`.
  - Verify `401`/`403` responses emit on `authError$` and re-throw the error.
  - Verify `streamSse()` sends scoped Bearer header and parses multi-chunk SSE `data:` frames cleanly.
- **`auth.interceptor.spec.ts`**:
  - Verify `authInterceptor` scopes Bearer injection to API URLs only.
- **`config-parser.spec.ts` & `app.spec.ts`**:
  - Verify `parseOidcClaims` extracts `resource_access` client roles and `groups` from the access token JWT payload.
  - Verify `App` updates `SharedContextService` on `token_received`/`token_refreshed` and clears it on `logout`/`session_terminated`.

### 4.2 Integration Tests (`integration-tests/`)
- Robot Framework tests asserting that unauthenticated requests to portal trigger login flow.
- Verified JWT tokens minted by Keycloak contain all 4 audiences (`aud`) and correct `resource_access` blocks.
