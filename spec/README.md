# Specifications & Architecture Documentation

This directory is the canonical source of truth for **MFE-Shell (`Mfe-shell`)** architecture, Product Requirements Documents (PRDs), and Test-Driven Development (TDD) build specifications.

## Directory Structure

```text
spec/
├── README.md                                       # This file — navigation and documentation index
├── ARCHITECTURE.md                                 # System architecture overview with Mermaid diagrams
├── architecture/                                   # Canonical ecosystem contracts & platform/CI standards
│   ├── README.md                                   # Architecture & canonical contract registry
│   ├── ci-cd-pipeline-improvements.md              # CI/CD pipeline modernization & quality gates
│   ├── keycloak-oidc-and-claims-contract.md        # Canonical Keycloak OIDC & IAM claims contract
│   └── shared-canvas-protocol.md                   # Canonical Shared Canvas Protocol & ecosystem federation
├── prds/                                           # Product Requirements Documents (product capabilities)
│   ├── README.md                                   # PRD registry and hierarchy
│   └── PRD_TEMPLATE.md                             # Canonical PRD authoring template
└── specs/                                          # Ordered TDD build specifications
    ├── README.md                                   # Build specification index and lifecycle rules
    ├── 01-shared-canvas-service-spec.md            # SharedCanvasService & MfeCanvasController (complete)
    ├── 02-mfe1-canvas-wrappers-and-shell-config-spec.md # MFE1 canvas wrappers & shell-config (complete)
    └── 03-keycloak-oidc-auth-and-claims-spec.md    # Keycloak OIDC auth & claims distribution (complete)
```

## Workflow

1. **Product Requirements (`prds/`)**: Define user-facing product capabilities using [spec/prds/PRD_TEMPLATE.md](./prds/PRD_TEMPLATE.md) and index them in [spec/prds/README.md](./prds/README.md).
2. **Architecture & Contracts (`architecture/`)**: Maintain cross-cutting ecosystem contracts and CI/CD standards in [spec/architecture/README.md](./architecture/README.md).
3. **TDD Build Specifications (`specs/`)**: Derive ordered implementation specifications with clear contracts and test strategies in [spec/specs/README.md](./specs/README.md).
   - Spec statuses follow the lifecycle: `draft` → `complete` → `deprecated`.
   - Completed specs are preserved as immutable historical records.
3. **Architecture Overview**: Reference [spec/ARCHITECTURE.md](./ARCHITECTURE.md) for high-level system diagrams, Native Federation topology, Kubernetes `VirtualService` routing, and shared library patterns.

## Quick Navigation

| Area | Document | Description |
| :--- | :--- | :--- |
| **PRDs** | [prds/README.md](./prds/README.md) | Registry of all active Product Requirements Documents. |
| **TDD Specs** | [specs/README.md](./specs/README.md) | Ordered TDD build specifications and implementation status. |
| **Architecture** | [ARCHITECTURE.md](./ARCHITECTURE.md) | High-level system architecture, federation flow, and Kubernetes composition. |
| **MFE1 PRD** | [../mfe1-container/spec/PRD.md](../mfe1-container/spec/PRD.md) | Container-specific PRD for `mfe1-container`. |
