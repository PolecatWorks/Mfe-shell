# Local Development Port Registry & Dev-Server Topology

**Status:** `active`  
**Owner:** `PolecatWorks/Mfe-shell` (Canonical Ecosystem Contract)  
**Last Updated:** 2026-12-24  

## Purpose

This document is the **single canonical port registry** for running the full PolecatWorks ecosystem locally in parallel with live hot-reload / watch mode across all Angular Micro-Frontends (MFEs) and Rust backends.

Other repositories (`Angry-agent`, `agent-as-data`, `data-engine`, `Graphrag`) MUST link here from their `spec/architecture/README.md` rather than duplicating port tables.

---

## Local Dev Topology

```mermaid
flowchart LR
    Browser["Local Browser<br/>http://localhost:4200"]

    subgraph Frontends["Angular + Native Federation Dev Servers (HMR)"]
        Shell["mfe-shell-container<br/>:4200 (Portal Host + Dev Proxy)"]
        MFE1["mfe1-container<br/>:3000"]
        AngryUI["Angry-agent UI<br/>:3001"]
        DEUI["data-engine UI<br/>:3003"]
        AADUI["agent-as-data UI<br/>:3004"]
    end

    subgraph Backends["Rust Axum Dev Servers (cargo watch)"]
        AADBE["aad-be<br/>HTTP :8080 | HaMS :8090"]
        GRBE["graphrag<br/>HTTP :8081 | HaMS :8091"]
        AngryBE["agent-be<br/>HTTP :8082 | HaMS :8092"]
        DEBE["de-be<br/>HTTP :8083 | HaMS :8093"]
    end

    subgraph Infra["Shared Local Infrastructure"]
        PG["PostgreSQL (pgvector)<br/>:5432"]
        Ollama["Ollama<br/>:11434"]
        OTel["OTel Collector<br/>:4318"]
        KC["Keycloak<br/>http://keycloak.k8s"]
    end

    Browser --> Shell
    Shell -->|"remoteEntry.json"| MFE1 & AngryUI & DEUI & AADUI
    Shell -->|"/api/aad/*"| AADBE
    Shell -->|"/api/graphrag/*"| GRBE
    Shell -->|"/api/angry-agent/*"| AngryBE
    Shell -->|"/api/data-engine/*"| DEBE
    AADBE & GRBE & AngryBE & DEBE --> PG
    AADBE & GRBE --> Ollama
    Shell --> KC
    Shell --> OTel
```

---

## Canonical Port Allocation

> [!IMPORTANT]
> **Container / Kubernetes Invariant**: Internal Docker & Helm container ports remain **`8080`** (HTTP) and **`8079`** (HaMS) across all services. The ports below apply strictly to **local host development** (`Makefile`, local dev config files, `angular.json`, and `proxy.conf.json`).

### 1. Frontend Dev Servers (Angular + Native Federation HMR)

| Application | Repository | Local Port | Make Target | Dev Proxy Target |
| :--- | :--- | :---: | :--- | :--- |
| **mfe-shell** (`mfe-shell-container`) | `Mfe-shell` | **`4200`** | `make mfe-shell-dev` | Routes `/api/aad` → `:8080`, `/api/graphrag` → `:8081`, `/api/angry-agent` → `:8082`, `/api/data-engine` → `:8083` |
| **mfe1** (`mfe1-container`) | `Mfe-shell` | **`3000`** | `make mfe1-dev` | N/A (stateless canvas widgets) |
| **angry-agent** (`agent-ui-container`) | `Angry-agent` | **`3001`** | `make agent-ui-dev` | `/api` → `http://localhost:8082` |
| *(Reserved)* | — | `3002` | — | Reserved for future remote |
| **data-engine** (`de-fe-container`) | `data-engine` | **`3003`** | `make de-fe-dev` | `/api` → `http://localhost:8083` |
| **agent-as-data** (`aad-fe-container`) | `agent-as-data` | **`3004`** | `make aad-fe-dev` | `/api` → `http://localhost:8080` |

### 2. Backend Dev Servers (Rust Axum + `cargo watch` + HaMS)

Every backend follows the **`HaMS = HTTP + 10`** convention for local development so health/metrics probes never collide when running all services side-by-side:

| Service | Repository | HTTP Port | HaMS Port | Watch Target | API Prefix |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **agent-as-data** (`aad-be-container`) | `agent-as-data` | **`8080`** | **`8090`** | `make aad-be-watch` | `/api/aad/v1` |
| **Graphrag** (`graphrag-container`) | `Graphrag` | **`8081`** | **`8091`** | `make gr-be-watch` | `/api/graphrag/v1` |
| **Angry-agent** (`agent-be-container`) | `Angry-agent` | **`8082`** | **`8092`** | `make agent-be-watch` | `/api/angry-agent/v1` |
| **data-engine** (`de-be-container`) | `data-engine` | **`8083`** | **`8093`** *(reserved)* | `make de-be-watch` | `/api/data-engine/v1` |

### 3. Shared Local Infrastructure

| Service | Local Port / Endpoint | Notes |
| :--- | :--- | :--- |
| **PostgreSQL (`pgvector`)** | `localhost:5432` | Shared local instance with per-app databases (`aaddb`, `graphrag`, `agentdb`, `data_engine`). |
| **Ollama** | `localhost:11434` | Local LLM endpoint. |
| **OTel Collector** | `localhost:4318` | Frontend log/trace ingestion (`shell-config.json`). |
| **Keycloak** | `http://keycloak.k8s` | Whitelists `http://localhost:4200/*` in `home-k8s` Istio CORS and `polecatworks-portal-ui` client. |

---

## Development Standards & Invariants

1. **Relative API Paths + Dev Proxies**: All MFEs call relative `/api/<service>/v1` paths. When browsed via `http://localhost:4200` (`mfe-shell-container`), `proxy.conf.json` routes each `/api/<service>` prefix to its local Rust backend—preserving same-origin cookies/headers and eliminating CORS friction. Each standalone MFE also carries its own `proxy.conf.json` so standalone development works identically.
2. **Watch / Hot-Reload Parity**: Every Rust backend provides a `*-watch` Makefile target powered by `cargo watch`, and every Angular frontend provides a `*-dev` Makefile target powered by `ng serve` (Native Federation HMR).
3. **Scoped Port Cleanup**: Any `Makefile` port cleanup (`lsof` / `kill-ports`) MUST only target that repository's own port variables (`?=`) so starting one dev server never terminates another service in the ecosystem.
4. **No Helm Chart Mutation for Local Ports**: Local dev port overrides belong in local dev configs (e.g. `config/local.yaml`, `config/default.yaml`) or `Makefile` environment overrides (`AAD_BE__*`, `GRAPHRAG_BE__*`, `DE_BE__*`), never in `charts/*/configs/config.yaml`.
