### File 2: `ARCHITECTURE.md`
```markdown
# Architecture and Technical Design

## 1. Overview
**Purpose:** Enable Polling Unit officials (PO, APO I–III) to troubleshoot routine BVAS/electoral issues offline and escalate critical emergencies over zero-data 2G SMS, while equipping Ward/RAC supervisors (SPO and RATECH) with logistics delay forecasting (Track 2C) and plain-language anomaly oversight (Track 2D).

**Users:** Polling Unit Officials (Field PWA), Supervisory Presiding Officers (SPO), Registration Area Technical Support Staff (RATECH).

```mermaid
flowchart LR
    A[PO / APO Mobile PWA<br/>Offline Guide + Triage] -->|Zero-Data 2G SMS<br/>HMAC-SHA256 <160ch| B[Ward SMS Gateway<br/>POST /v1/sms/ingest]
    A -.->|When Online at RAC| C[REST API<br/>POST /v1/triage]
    B --> D[Ward Command Dashboard<br/>SPO & RATECH]
    C --> D
    E[Synthetic CSVs<br/>PUs, Logistics, Results] --> F[Track 2C & 2D Engines<br/>/v1/logistics/predict & /v1/anomalies/explain]
    F --> D
    D -->|1-Tap ACK SMS| A