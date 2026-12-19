# Shell UI Theme

**Status**: active · **Owner**: Mfe-shell · **Last Updated**: 2026-12-18

## Decision

The shell uses a single dark Angular Material theme, defined once in `mfe-shell-container/src/styles.scss` via `mat.theme`. Shell colours, borders and radius come from CSS variables (`--shell-bg`, `--shell-surface`, `--shell-border`, `--shell-text`, `--shell-text-muted`, `--shell-accent`, `--shell-radius`). Component styles must use these variables and never hard-code colours.

## Layout

```mermaid
flowchart LR
    Rail["Nav rail: logo, config menu, reset"] --- Viewport["Main viewport: router outlet or dashboard cards"]
```

- Navigation and dashboard cards are generated from the shell config menu.
- No placeholder actions (favorites, share) and no decorative gradients or glows.
