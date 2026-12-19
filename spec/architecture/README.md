# Architecture, Contracts & Platform Standards (`Mfe-shell`)

This directory holds cross-cutting technical architecture documents, canonical ecosystem contracts, and CI/CD platform standards for **Mfe-shell**. Product capabilities belong in [`spec/prds/`](../prds/README.md); ephemeral TDD implementation plans live in [`spec/specs/`](../specs/README.md).

## Canonical Ecosystem Contracts (Owned by `Mfe-shell`)

Other PolecatWorks repositories (`Angry-agent`, `data-engine`, `Graphrag`, `agent-as-data`) link here rather than duplicating these contracts:

| Document | Scope |
| :--- | :--- |
| [keycloak-oidc-and-claims-contract.md](./keycloak-oidc-and-claims-contract.md) | **Canonical Ecosystem OIDC & IAM Claims Contract**: Authorization Code + PKCE login authority (`mfe-shell-container`), realm groups (`DataAgentAdmins`, `DataAgentUsers`), audience scopes, silent refresh, and `SharedContextService` token broadcast. |
| [shared-canvas-protocol.md](./shared-canvas-protocol.md) | **Canonical Shared Canvas Protocol (`@polecatworks/mfe-shared`)**: `SharedCanvasService`, `MfeCanvasController` (`applyPatch` RFC 6902 JSON Patch, `getState`, `getSchema`, `onStateChange`, `onSelectionChange`), active-focus locks, and ecosystem federation. |

## Platform & CI/CD Standards

| Document | Scope |
| :--- | :--- |
| [ci-cd-pipeline-improvements.md](./ci-cd-pipeline-improvements.md) | Multi-arch Docker Build Once Promote Everywhere (`check-image`), content-hash caching, smoke testing, and CI quality gates. |
| [ARCHITECTURE.md](../ARCHITECTURE.md) | High-level portal architecture overview. |
| [shell-ui-theme.md](./shell-ui-theme.md) | Single dark Material theme, shared CSS variable tokens, and simplified shell layout. |
