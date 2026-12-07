# Product Requirements Documents (PRDs) Registry

This directory contains the Product Requirements Documents (PRDs) defining the Micro-Frontend host portal, `@polecatworks/mfe-shared` singleton state/canvas contract, authentication authority, and ecosystem federation architecture of **MFE-Shell (`Mfe-shell`)**.

> **Authoring Standard**: All new or refreshed PRDs must follow [`PRD_TEMPLATE.md`](./PRD_TEMPLATE.md) and the document taxonomy in [`AGENTS.md`](../../AGENTS.md).

## Document Hierarchy & Structure

`Mfe-shell`'s cross-cutting platform protocols, OIDC/IAM contract, and CI/CD standards have been reclassified into [`spec/architecture/`](../architecture/README.md). New user-facing portal product capabilities belong here using [`PRD_TEMPLATE.md`](./PRD_TEMPLATE.md).

## Product PRDs

| Document | Description |
| :--- | :--- |
| [portal-shell-navigation-and-styling-prd.md](./portal-shell-navigation-and-styling-prd.md) | **Portal Shell Navigation, Studio Launchpad & Federated Visual Cohesion PRD**: Direct portal navigation and launchpad access to Agent-as-Data editors (Agents, Skills, Traits, Tools), AI Chat, and Data Engine, plus a cohesive, non-destructive styling foundation for embedded micro-frontends. |

## Architecture & Canonical Ecosystem Contracts
- [Architecture, Contracts & Platform Standards (`spec/architecture/README.md`)](../architecture/README.md)
  - [Keycloak OIDC & Claims Distribution Contract](../architecture/keycloak-oidc-and-claims-contract.md) *(canonical ecosystem owner)*
  - [Shared Canvas Protocol (`@polecatworks/mfe-shared`)](../architecture/shared-canvas-protocol.md) *(canonical ecosystem owner)*
  - [CI/CD Pipeline Modernization & Automated Quality Gates](../architecture/ci-cd-pipeline-improvements.md)

## Related Specifications
- [TDD Build Specifications Index (`spec/specs/README.md`)](../specs/README.md)
- [Architecture Overview (`spec/ARCHITECTURE.md`)](../ARCHITECTURE.md)
- [MFE1 Container PRD (`mfe1-container/spec/PRD.md`)](../../mfe1-container/spec/PRD.md) *(deprecated)*
