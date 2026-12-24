# Spec 04: Local Dev Proxy & `aad` Remote Registration

**Status:** `complete`  
**Derived From:** [local-dev-port-registry.md](../architecture/local-dev-port-registry.md)  
**Last Updated:** 2026-12-24  

## Objective

Enable `mfe-shell-container` (`http://localhost:4200`) to act as the unified local development entry point for all federated MFEs (`mfe1`, `angry-agent`, `data-engine`, `aad`) and proxy all `/api/<service>/*` calls to their respective live local Rust dev servers without CORS or port collisions.

## Changes

1. **Add `mfe-shell-container/proxy.conf.json`**:
   - `/api/aad` → `http://localhost:8080`
   - `/api/graphrag` → `http://localhost:8081`
   - `/api/angry-agent` → `http://localhost:8082`
   - `/api/data-engine` → `http://localhost:8083`
2. **Wire `proxyConfig` in `mfe-shell-container/angular.json`**:
   - Configure `serve-original.options.proxyConfig` to `"proxy.conf.json"`.
3. **Register `aad` remote in `mfe-shell-container/public/assets/contents/shell-config.json`**:
   - `remotes.aad`: `"http://localhost:3004/remoteEntry.json"`
   - `mfeRoutes`: `{ path: "aad", displayName: "Agent as Data", remoteName: "aad", exposedModule: "./routes", componentName: "remoteRoutes" }`
   - `menu`: `{ name: "Agent as Data", route: "/home/aad", icon: "psychology" }`
4. **Harden `Makefile` dev targets**:
   - Use `?=` for `mfe-shell_PORT` (`4200`) and `mfe1_PORT` (`3000`).
   - Invoke `npx ng serve --port ...` in `mfe-shell-dev` and `mfe1-dev`.

## Test & Verification Strategy

- Run `make test` (`mfe-shell-test`) to verify all Vitest unit tests (including `mfe-config.spec.ts` and `mfe-prefix.spec.ts`) pass with the updated `shell-config.json`.
- Validate `proxy.conf.json`, `angular.json`, and `shell-config.json` JSON syntax.
