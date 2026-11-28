# PO-Pulse — Offline-First Electoral Field Copilot & Ward Decision Support

## Problem
On election day, Polling Unit (PU) officials (PO, APO I–III) rely on two external escalation channels: the **RATECH** (for BVAS hardware, biometric, and Smart EC8A scanner issues) and the **SPO** (for material shortages, voter register disputes, and conduct issues). In rural and peri-urban units with `none` or `2G` internet coverage, voice lines jam, escalations get misrouted, and Ward/RAC supervisors lack live visibility into high-impact delays or data anomalies.

This prototype addresses **#AI4Elections Track 2** (`docs/01_technical_briefs/track2_electoral_data_intelligence.md`), specifically **Problem Statement 2C** (Logistics modelling) and **Problem Statement 2D** (Anomaly explainer).

## What it does (and does not do)
**Does:**
- Provides an installable, **100% offline-first Mobile PWA** (`/field`) with a searchable INEC/BVAS procedure manual and local outbox persistence.
- Performs offline incident triage with a `0.65` confidence abstention guardrail and encodes escalations into **<160-character HMAC-SHA256 authenticated 2G GSM SMS packets** routed to **RATECH** or **SPO**.
- Provides a **Ward/RAC Command Dashboard** (`/dashboard`) to verify incoming SMS packets, generate 1-tap `ACK` replies, prioritize **Track 2C** logistics delay risks by registered voter impact, and surface **Track 2D** result-sheet anomalies with plain-language and benign explanations.
- Exposes Track 2-compliant REST endpoints (`GET /v1/health`, `POST /v1/triage`, `GET /v1/logistics/predict`, `GET /v1/anomalies/explain`, `POST /v1/sms/ingest`).

**Does NOT:**
- Declare election results, allege fraud, or replace legally authorised INEC processes.
- Connect to live BVAS devices, IReV, or any live institutional electoral server.
- Collect, store, or transmit any voter Personal Identifiable Information (PII).

## Demo
- **Local Web App:** `http://localhost:8000` (`/field` for Mobile PWA, `/dashboard` for Ward Command)
- **2-Minute Demo Video:** `<ADD_DEMO_VIDEO_LINK_BEFORE_SUBMISSION>`

## Quick start
```bash
git clone <repo-url> && cd po-pulse
npm install
npm run dev