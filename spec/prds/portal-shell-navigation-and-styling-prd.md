# PRD: Portal Shell Navigation, Studio Launchpad & Federated Visual Cohesion

- **Status**: `active`
- **Owner**: `PolecatWorks Platform UI`
- **Last Updated**: `2026-12-07`
- **Related Specs**: `[04-portal-shell-navigation-and-federated-styling-spec.md](../specs/04-portal-shell-navigation-and-federated-styling-spec.md)`
- **Canonical Contracts**: [Keycloak OIDC & Claims Contract](../architecture/keycloak-oidc-and-claims-contract.md), [Shared Canvas Protocol](../architecture/shared-canvas-protocol.md)

> [!NOTE]
> **PRD Scope Rule**: This PRD defines **Why** and **What** (product intent, user journeys, behavioral invariants, and measurable outcomes). Implementation mechanics, stylesheet builds, and test plans live in `spec/specs/`.

---

## 1. Problem Statement & Why Now

The PolecatWorks portal shell is the single entry point for operators and analysts across Data Engine, Angry Agent (AI Chat), and Agent-as-Data Studio. Today, the portal feels rough and disconnected for two reasons:

1. **Broken visual cohesion across federated apps**: Remote applications rely on utility styling, typography, iconography, and form-field normalization that either collide with the host shell's theme defaults or fail to load cleanly inside the portal viewport. The result is clipped full-height layouts, distorted form borders, mismatched corner radii, and jarring visual transitions between the shell and embedded studios.
2. **Incomplete navigation and launchpad discovery**: Several navigation rail entries lack distinct icons and collapse into identical placeholder circles; Agent-as-Data Studio's core entity editors (Agents, Skills, Traits, Tools) have no direct shell shortcuts or home launchpad cards; and non-functional placeholder controls clutter the navigation footer.

Fixing the portal shell's visual foundation and navigation ergonomics now makes the entire multi-app ecosystem feel like one cohesive, production-grade workspace.

---

## 2. Target Personas & Access

| Persona | Goal / Job-to-be-Done | Role / Permission Boundary |
| :--- | :--- | :--- |
| **Platform Engineer / Agent Author** | Jump directly from the portal home or navigation rail into Agents, Skills, Traits, and Tools editors without losing context or fighting broken layouts. | `DataAgentAdmins` — full read/write access across registries and settings. |
| **Data Analyst / Business User** | Navigate smoothly between AI Chat, Data Explorer, Data Topology, and Agent-as-Data knowledge/registries in a visually consistent workspace. | `DataAgentUsers` — read & explore access; chat and data analysis workflows. |

---

## 3. Core Capabilities & User Journeys

```mermaid
sequenceDiagram
    actor User
    participant Shell as Portal Shell (Nav Rail & Launchpad)
    participant AAD as Agent-as-Data Studio Remote
    participant Chat as Angry Agent Remote

    User->>Shell: Opens Portal Home
    Shell-->>User: Renders cohesive launchpad cards (AI Chat, Agents, Skills, Data Explorer, Data Topology, Settings)
    User->>Shell: Clicks "Agents" or "Skills" in Nav Rail or Launchpad
    Shell->>AAD: Mounts Agent-as-Data remote at targeted editor route
    AAD-->>User: Renders full-height Master-Detail editor with clean typography, icons, and form fields
    User->>Shell: Switches to AI Chat or Data Topology via Nav Rail
    Shell->>Chat: Transitions cleanly without theme clashes or broken icons
```

### Key Capabilities
- **Direct Studio & Editor Navigation**: The navigation rail and home launchpad provide clear, distinct icons, tooltips, and direct links to the primary workspaces — including Agent-as-Data Studio (Agents, Skills, Traits, Tools), AI Chat, Data Explorer, Data Topology, and Settings — organized cleanly with no placeholder/dead buttons.
- **Unified Visual Foundation for Federated Remotes**: The host portal provides a consistent, self-contained styling baseline (typography, iconography, balanced spacing, standard border radii, and form-field compatibility) so embedded micro-frontends render with full fidelity and zero visual artifacts.
- **Polished Home Launchpad & Navigation Rail**: The navigation rail displays clear active-route state, readable iconography, and intentional grouping (workspaces vs. account/utilities); the home launchpad presents a clean, responsive grid of workspace cards with brief descriptions rather than four unlabelled static tiles.
- **Complete Remote Registration Consistency**: Local development and cluster deployment configurations register the same core remotes and icon metadata so the portal behaves identically across environments.

---

## 4. Product Invariants & UX Edge / Error States

### Behavioral Invariants
- **Zero Placeholder Icons**: Every configured navigation item displays an intentional, distinguishable icon; no production menu item falls back to an unconfigured blank-circle placeholder.
- **Zero Non-Functional Chrome**: Navigation rail controls must perform real user actions (no dead buttons).
- **Full-Height Viewport Fidelity**: Embedded remotes always fill the available main viewport cleanly without double scrollbars, collapsed heights, or clipped toolbars.
- **Non-Destructive Host Styling**: Host shell styling must not distort standard form controls, outlines, icons, or corner radii inside embedded remotes.
- **Fail-Fast Configuration Integrity**: Invalid or incomplete portal configuration continues to surface an explicit fatal error screen rather than silently falling back to defaults.

### Edge, Failure & Degraded States
| Scenario | Expected User / Caller Experience |
| :--- | :--- |
| **Empty / First-Run State** | Home launchpad presents all available workspaces clearly with short action descriptions so first-time users know where to start. |
| **Loading Remote MFE** | Smooth route transition into the remote viewport without unstyled-content flash or layout collapse. |
| **Unreachable Remote MFE** | Displays a clear, actionable remote-load error state within the main viewport while keeping the navigation rail functional so the user can switch to other apps. |
| **Auth / Permission Denied (`401` / `403`)** | Existing Keycloak OIDC login and unauthorized states remain enforced with zero silent fallback. |
| **Narrow / Small Viewport** | Home launchpad cards wrap cleanly into responsive columns without horizontal overflow; navigation rail remains accessible. |

---

## 5. Measurable Success Metrics & Benchmarks

| Metric / Benchmark | Target | How Measured |
| :--- | :--- | :--- |
| **Navigation Icon Coverage** | 100% of configured portal menu items have explicit, distinct icons (0 fallback circles) | Automated config/UI verification tests & visual inspection |
| **Direct Editor Reachability** | 1 click from Portal Home or Nav Rail to Agents, Skills, AI Chat, Data Explorer, and Data Topology | End-to-end navigation verification |
| **Federated Styling Fidelity** | 0 broken form outlines, 0 clipped full-height remote views, 0 external CDN style failures | Component/visual checks in standalone & embedded modes |
| **Dead Control Count** | 0 non-functional buttons in the navigation rail | UI audit & unit tests |

---

## 6. Explicit Non-Goals / Out of Scope

- Multi-tab or split-pane IDE window management inside the portal shell.
- Exposing Agent-as-Data editors as right-hand live canvas widgets inside Angry Agent chat.
- Rewriting or changing the Keycloak OIDC authentication flow or backend API contracts.
- Dark/light theme toggle across all five repositories.

---

## 7. Risks, Trade-offs & Open Questions

- **Risks & Mitigations**: Removing external CDN stylesheet dependencies or adjusting host utility configuration could inadvertently affect styles relied upon by Angry Agent or Data Engine. Mitigation: preserve all custom design tokens used by existing remotes while restoring standard border radii and form-field compatibility.
- **Key Trade-offs**: Keeping a compact, scannable navigation rail with tooltips vs. a wide collapsible sidebar. Keeping the compact rail (with optional polish and clear section dividers) maximizes horizontal space for Master-Detail editor windows inside embedded remotes.
- **Open Questions**:
  - None blocking; scope confirmed with user.

---

## 8. Cross-Repo Boundaries

| Dependency / Consumer | Direction | Canonical Contract |
| :--- | :--- | :--- |
| `PolecatWorks/agent-as-data` | Downstream remote | Relative embedded routing & Master-Detail editors (`agent-as-data/spec/prds/mfe-shell-embedded-navigation-prd.md`) |
| `PolecatWorks/Angry-agent` | Downstream remote | [Shared Canvas Protocol](../architecture/shared-canvas-protocol.md) |
| `PolecatWorks/data-engine` | Downstream remote | [Shared Canvas Protocol](../architecture/shared-canvas-protocol.md) |

---

## PRD Quality Gate (Pre-Review Checklist)

- [x] Metadata header (`Status`, `Owner`, `Last Updated`, `Related Specs`) is complete.
- [x] Problem statement, personas, measurable metrics, explicit non-goals, and risks are filled in.
- [x] Contains **zero** source code, structs/interfaces, SQL DDL, CSS/Tailwind classes, CI/CD YAML, or file paths.
- [x] Indexed in [`spec/prds/README.md`](./README.md) with relative Markdown links.
