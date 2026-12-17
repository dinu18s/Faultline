# AegisDeploy — Autonomous DevOps Pipeline Memory & Risk Agent

> **An agent that remembers every deployment failure and what caused it can predict risks before they hit production.**

AegisDeploy is a **Closed-Loop, Memory-Driven Pre-Deployment Gate**. Before any pull request, infrastructure plan (Terraform/Bicep), Kubernetes Helm chart, or database migration reaches production, AegisDeploy queries its persistent episodic and procedural memory, traverses downstream blast-radius dependencies, cites exact historical incidents, calculates a transparent weighted Risk Score (`0–100`), and routes the change through a governed human-in-the-loop approval flow.

---

## Architecture Overview

```mermaid
flowchart LR
  PR["GitHub PR / Terraform / Bicep / SQL Diff"] -->|"MCP Ingestion + Injection Sanitizer"| AP["Agent Framework: 4-Stage Pipeline"]
  AP -->|"1. Change Parser"| TK["Files, Resources & Blast Tags"]
  TK -->|"2. Memory Retrieval"| MV["Foundry Agent Memory Vault (Episodic + Patterns + Rules)"]
  MV -->|"3. Graph Traversal"| BR["Dependency Blast-Radius BFS (11 Nodes, 17 Edges)"]
  BR -->|"4. Verdict & Gate"| GT{"Risk Score 0-100"}
  GT -->|"0-34"| PASS["Pass"]
  GT -->|"35-69"| CAN["Deploy to 5% Canary"]
  GT -->|"70-100"| BLK["Block Deployment"]
  BLK & CAN & PASS -->|"Entra Agent ID + Audit Log"| AUD["Immutable Governance Audit Trail"]
  AUD -->|"Azure Monitor Outcome Feedback"| MV
```

### Microsoft AI & DevOps Stack Integration
- **Reasoning & Memory Layer**: Designed for **Microsoft Foundry Agent Service** (persistent episodic + procedural memory with `90 days` / `Permanent` TTL & full CRUD) and **Microsoft Agent Framework** (`src/engine/foundryAdapter.ts`, configurable via `VITE_AZURE_FOUNDRY_ENDPOINT` and `VITE_MODEL_DEPLOYMENT` with deterministic local fallback).
- **Tooling & Ingestion Layer**: **Model Context Protocol (MCP)** connectors for GitHub Actions (`aegis-gate.yml`), Azure DevOps Pipelines, Azure Monitor / Application Insights telemetry, and Terraform/Bicep diffs.
- **Security & Governance Layer**: **Microsoft Entra Agent ID** least-privilege RBAC (`Read-Only`, `Review Gate`, `Autonomous Canary`), prompt-injection sanitization, and an append-only Governance Audit Log.

---

## Local Quickstart

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

Optional environment variables for Live Foundry API mode:
- `VITE_AZURE_FOUNDRY_ENDPOINT` — Foundry Agent endpoint URL
- `VITE_MODEL_DEPLOYMENT` — Model deployment identifier

---

## 3-Minute Live Demo Script

1. **0:00 – 0:35 | Command Center Overview**
   - Point out the live KPIs (**Outages Prevented**, **Mean Prediction Precision**, **Active Memory Patterns**, **Avg. Pre-Flight Latency**), the two Recharts visualizations showing failure rate dropping as memory grows, and the **Live Deployment Pipeline Stream**.
   - Click `"Run Pre-Flight Risk Simulation"`.

2. **0:35 – 1:35 | Pre-Flight Risk Simulator & Blast-Radius Topology**
   - Select **DB Connection Pool Change** (`max_connections` lowered without PgBouncer tuning) and click **"Analyze Before Production"**.
   - Watch the animated **4-Stage Reasoning Trace** output a critical Risk Score (`> 85/100`), transparent 5-factor breakdown, clickable citation (`DEP-1042` / `INC-881`), and ready-to-copy Terraform rollback command.
   - Click **Safe CSS / Docs Hotfix** and analyze to demonstrate low false-positive precision (`< 15/100`).
   - Switch back to **API Gateway Timeout Tightening** or **DB Connection Pool Change**, then open **Blast-Radius Graph** (`Simulated Blast Radius` overlay) and click `PgBouncer` or `Checkout` to inspect downstream SLA exposure.

3. **1:35 – 2:30 | Closed-Loop Learning in the Memory Vault**
   - Open **Agent Memory Vault** (`Episodic`, `Consolidated Patterns`, `Procedural Rules`).
   - Click **"Teach Agent a New Failure"**, enter a custom failure signature (e.g., keyword `badge-spacing` or `max_pending_requests`), and save.
   - Return to **Pre-Flight Simulator**, test a snippet containing that keyword, and show the Risk Score, citation, and newly synthesized rule immediately fire.

4. **2:30 – 3:00 | Enterprise Governance & Webhook Contract**
   - Open **Microsoft Architecture**, send a live JSON payload in the **Webhook Tester (`POST /api/preflight/analyze`)**, show the drop-in `aegis-gate.yml` workflow, and scroll to the **Immutable Governance Audit Log**.
