### File 5: `MODEL_CARD.md`
```markdown
# Model / System Card — PO-Pulse

## Summary
**PO-Pulse** (v0.1.0, November 2026, Author: Saheed Adepoju) is a hybrid rule-based and risk-scoring decision-support system for offline Polling Unit incident triage, Track 2C logistics delay forecasting, and Track 2D result-sheet anomaly explanation.

## Intended use
- **Primary users:** Polling Unit officials (PO, APO I–III), SPOs, and RATECHs.
- **Intended tasks:** Offline troubleshooting lookup, RATECH vs. SPO escalation routing over 2G SMS, logistics delay prioritization, and flagging arithmetic/consistency anomalies for human verification.
- **Out-of-scope uses:** Declaring election results, alleging fraud, profiling voters, or political persuasion.

## Training and data
Built and evaluated exclusively on the #AI4Elections synthetic data pack (100% synthetic, 0% real/personal data). See `DATASHEET.md`.

## Evaluation
| Slice (Task) | n | Precision | Recall | F1 | Notes |
|---|---|---|---|---|---|
| Track 2D (Held-out Anomalies) | 900 | 1.0000 | 1.0000 | 1.0000 | 46.7 alerts / 1,000 records; synthetic arithmetic injections |
| Track 2C (Logistics Delays) | 300 | 0.6941 | 0.6629 | 0.6782 | Threshold 0.65; prioritizes high-voter rural units |

## Error analysis
- **False positives:** Unnecessary SPO/RATECH dispatch or manual sheet re-check (minor operational overhead borne by Ward supervisors).
- **False negatives:** Delayed response to an urban delivery bottleneck or unmapped local phrasing (borne by voters waiting in queues; mitigated by manual override buttons).

## Fairness and bias
Tested across synthetic rural/urban settlements and `none`/`2G`/`3G`/`4G` network tiers. Rural and low-connectivity units are intentionally protected from silent drop-offs via 2G SMS fallback and voter-weighted priority scoring.

## Uncertainty and abstention
Field triage computes a bounded confidence score (`0.42–0.96`). Any score below **`0.65`** triggers abstention (`label: "needs_review"`), requiring the officer to tap **RATECH** or **SPO** manually.

## Human oversight
Every API output sets `human_review_required: true`. Supervisors review plain-language and benign explanations before taking action.

## Ethical and legal considerations
Strictly nonpartisan, aligned with NDPA 2023 data-minimization principles (zero voter PII collected), and operates completely out-of-band from live INEC/BVAS systems.

## Maintenance
Rule weights, Pidgin/local-language vocabularies, and logistics thresholds are version-controlled in `src/lib/` and re-benchmarked via `scripts/evaluate_track2.py` on every change.