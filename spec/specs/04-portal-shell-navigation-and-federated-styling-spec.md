# Spec 04: Portal Shell Navigation, Studio Launchpad & Federated Visual Cohesion

- **Status**: `complete`
- **Derived From PRD**: [portal-shell-navigation-and-styling-prd.md](../prds/portal-shell-navigation-and-styling-prd.md)
- **Target Repo**: `PolecatWorks/Mfe-shell`

---

## 1. Scope & Files to Modify

| File | Responsibility |
| :--- | :--- |
| `mfe-shell-container/src/index.html` | Remove destructive `borderRadius` override in Tailwind config so standard radii (`rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-full`) render cleanly; set portal `<title>` to `PolecatWorks Portal`. |
| `mfe-shell-container/src/styles.scss` | Switch Material prebuilt theme from `deeppurple-amber.css` to `indigo-pink.css`; add non-destructive Angular Material + Tailwind compatibility resets (`mdc-notched-outline`, `.mat-mdc-form-field` input border/focus reset, `mat-icon` inline-flex centering, full-height `.main-viewport .content router-outlet + *` container rule). |
| `mfe-shell-container/src/app/components/home/home.component.html` | Replace static 4-tile dashboard with responsive Studio Launchpad grid (AI Chat, Agents Registry, Skills Registry, Traits & Guardrails, Tools & MCP, Agent Studio, Data Explorer, Data Topology, Settings); remove dead `Favorites` and `Share` footer buttons; wire brand logo to `/home`; wire footer shortcuts for Home, Profile, Settings, and Reload. |
| `mfe-shell-container/src/app/components/home/home.component.ts` | Define typed `LaunchpadCard` array for the Studio Launchpad and `isRouteExact(route: string)` helper so nav-rail active indicators highlight accurately on nested routes. |
| `mfe-shell-container/src/app/components/home/home.component.scss` | Polish navigation rail spacing, scrollable link list, active indicator bar, and responsive launchpad grid styling. |
| `mfe-shell-container/public/assets/contents/shell-config.json` | Register `aad` remote (`http://localhost:4201/remoteEntry.json`) and `mfeRoutes` entry; ensure every `menu` item has an explicit, distinct Material `icon` and direct shortcuts to Agents, Skills, Traits, Tools, AI Chat, Data Explorer, and Data Topology. |
| `fluxcd-dev/mfe-shell.yaml` | Add missing `data-engine` remote (`/mfe/data-engine/remoteEntry.json`); add explicit, distinct Material `icon`s on every `menu` item and direct Agent-as-Data editor shortcuts (`/home/aad/agents`, `/home/aad/skills`, `/home/aad/traits`, `/home/aad/tools`, `/home/aad/home`) matching local config. |
| `mfe-shell-container/src/app/components/home/home.component.spec.ts` | New Vitest unit test suite verifying launchpad cards, direct editor links, zero dead footer buttons, and active-route matching. |
| `mfe-shell-container/src/app/mfe-config.spec.ts` | Extend config validation tests to verify `public/assets/contents/shell-config.json` includes `aad` remote/route and 100% explicit icon coverage across all menu items. |

---

## 2. Detailed Engineering Contracts

### 2.1 Non-Destructive Host Styling (`index.html` & `styles.scss`)
- Preserve all custom M3/Angry-Agent Tailwind color tokens and font families (`Manrope`, `Inter`, `Material Icons`, `Material Symbols Outlined`) in `index.html`.
- Remove the `borderRadius: { "DEFAULT": "0.125rem", "lg": "0.25rem", "xl": "0.5rem", "full": "0.75rem" }` override so standard Tailwind border radii work across all remotes (`aad`, `angry-agent`, `data-engine`).
- In `styles.scss`, apply:
  - `@import '@angular/material/prebuilt-themes/indigo-pink.css';`
  - `.main-viewport .content > router-outlet + * { display: block; height: 100%; width: 100%; min-height: 0; }`
  - Angular Material MDC notched outline & input reset rules (`border-right: none`, `border-left: none`, `box-shadow: none` inside `.mat-mdc-form-field`) so `@tailwindcss/forms` does not draw double borders or bisect outlined labels.
  - `mat-icon, .mat-icon` inline-flex centering alignment rules.

### 2.2 Navigation Rail & Studio Launchpad (`HomeComponent`)
- `LaunchpadCard` interface: `{ title: string; subtitle: string; icon: string; route: string; accentClass: string; }`.
- Launchpad exposes direct 1-click navigation to:
  - `/home/angry-agent/chat` (AI Chat)
  - `/home/aad/agents` (Agents Registry)
  - `/home/aad/skills` (Skills Registry)
  - `/home/aad/traits` (Traits & Guardrails)
  - `/home/aad/tools` (Tools & MCP)
  - `/home/aad/home` (Agent Studio)
  - `/home/data-engine/explore` (Data Explorer)
  - `/home/data-engine/topology` (Data Topology)
  - `/home/settings` (Settings)
- Footer contains only real working controls: Home (`/home`), Profile (`/home/profile`), Settings (`/home/settings`), Reload (`reload()`). Zero dead buttons (`Favorites`, `Share` removed).

---

## 3. TDD Test Strategy

1. **`mfe-config.spec.ts`**:
   - Assert `public/assets/contents/shell-config.json` parses via `parseShellConfig(...)` with zero errors.
   - Assert `remotes['aad']` and `mfeRoutes` entry for `aad` exist.
   - Assert every entry in `menu` defines a non-empty `icon` string (0 fallback `radio_button_unchecked` items).
2. **`home.component.spec.ts`**:
   - Assert launchpad cards include direct routes to `/home/aad/agents`, `/home/aad/skills`, `/home/aad/traits`, `/home/aad/tools`, `/home/angry-agent/chat`, `/home/data-engine/explore`, `/home/data-engine/topology`, and `/home/settings`.
   - Assert `isRouteExact('/home')` is `true` and `isRouteExact('/home/aad/agents')` is `false`.
   - Assert `home.component.html` does not render dead `Favorites` or `Share` buttons.
3. **Verification Command**: `make mfe-shell-test` and `make mfe-shell-build`.
