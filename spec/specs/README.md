# MFE-Shell TDD Build Specifications Index

This directory contains the ordered Test-Driven Development (TDD) build specifications derived from [spec/prds/README.md](../prds/README.md).

## Specification Lifecycle Rules
- **`draft`**: Spec is actively being authored or refined prior to implementation.
- **`complete`**: Marked once the spec features and tests are fully implemented and verified.
- **`deprecated`**: Marked when a historical spec is superseded by a newer spec.

---

## Ordered Build Specifications

| Order | Spec File | Status | Derived From PRD | Summary |
| :--- | :--- | :--- | :--- | :--- |
| **01** | [01-shared-canvas-service-spec.md](./01-shared-canvas-service-spec.md) | `complete` | [shared-canvas-protocol.md](../architecture/shared-canvas-protocol.md) | `SharedCanvasService`, `MfeCanvasController`, RFC 6902 JSON Patch engine, and active-focus lock in `@polecatworks/mfe-shared`. |
| **02** | [02-mfe1-canvas-wrappers-and-shell-config-spec.md](./02-mfe1-canvas-wrappers-and-shell-config-spec.md) | `complete` | [shared-canvas-protocol.md](../architecture/shared-canvas-protocol.md) | Upgrading `PersonalDataForm` & `mfe1` wrappers to `MfeCanvasController` (live `applyPatch`, `getState`, `getSchema`, `onStateChange`, `onSelectionChange`, AI attributions) and `shell-config.json` registration. |
| **03** | [03-keycloak-oidc-auth-and-claims-spec.md](./03-keycloak-oidc-auth-and-claims-spec.md) | `complete` | [keycloak-oidc-and-claims-contract.md](../architecture/keycloak-oidc-and-claims-contract.md) | Public Keycloak client (`polecatworks-portal-ui`), PKCE OIDC login, 4 independent per-API audience scopes, `DataAgentAdmins`/`DataAgentUsers` realm groups, reactive token lifecycle in `SharedContextService`, and scoped Bearer/SSE client in `SharedHttpService`. |
| **04** | [04-local-dev-proxy-and-aad-remote-spec.md](./04-local-dev-proxy-and-aad-remote-spec.md) | `complete` | [local-dev-port-registry.md](../architecture/local-dev-port-registry.md) | Local dev proxy (`proxy.conf.json`) for all 4 Rust backends, `aad` (`:3004`) remote registration in `shell-config.json`, and overridable Makefile dev ports. |
| **05** | [04-portal-shell-navigation-and-federated-styling-spec.md](./04-portal-shell-navigation-and-federated-styling-spec.md) | `complete` | [portal-shell-navigation-and-styling-prd.md](../prds/portal-shell-navigation-and-styling-prd.md) | Non-destructive federated Tailwind/Material styling baseline, explicit nav-rail iconography, Studio Launchpad with direct Agents/Skills/Traits/Tools links, and consistent local/FluxCD `shell-config.json`. |

