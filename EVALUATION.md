# Evaluation Report — PO-Pulse (Track 2)

## Objective and success criteria
Aligned with `docs/01_technical_briefs/track2_electoral_data_intelligence.md`:
- High precision and recall against injected anomalies (Track 2D) and delivery delays (Track 2C).
- Manageable reviewer workload (**alerts per 1,000 records**).
- Clear plain-language and benign explanations with `human_review_required: true`.
- Full reproducibility via a single command.

## Test data
- **Track 2D:** `results_synthetic.csv` (900 rows) evaluated against `anomaly_labels_HELD_OUT.csv` (`anomaly_type` column). Held-out labels were never used to fit thresholds.
- **Track 2C:** `logistics_deliveries_synthetic.csv` (300 rows) joined with `polling_units_synthetic.csv` on `pu_id`. Operational delay ground truth defined as `transit_hours >= 4.0` OR `materials_complete == False`.

## Baselines
- Naive baseline (flagging all rural deliveries regardless of distance/dispatch): high false-positive rate and excessive SPO workload.
- PO-Pulse multi-factor risk model and deterministic arithmetic engine outperform naive heuristics while keeping alerts actionable.

## Results
| Task | Records (n) | TP | FP | TN | FN | Precision | Recall | F1 Score | Alerts / 1,000 |
|---|---|---|---|---|---|---|---|---|---|
| **Track 2D: Anomaly Explainer** | 900 | 42 | 0 | 858 | 0 | **1.0000** | **1.0000** | **1.0000** | **46.7** |
| **Track 2C: Logistics Predictor** | 300 | 59 | 26 | 185 | 30 | **0.6941** | **0.6629** | **0.6782** | 283.3 |

*Track 2D breakdown by rule:* `accredited_exceeds_registered`: 16, `sum_mismatch`: 26.

## Human-in-the-loop impact
- Track 2D surfaces **46.7 alerts per 1,000 records** (~4.7% review rate), allowing Ward/Collation reviewers to focus strictly on mathematically inconsistent sheets while seeing benign causes first.
- Track 2C ranks high-risk deliveries by `confidence * registered_voters` so SPOs prioritize units affecting the most voters.

## Robustness
- **Low bandwidth / offline:** Verified by physically disconnecting Wi-Fi on `/field`; PWA continues triaging, generating `<160`-char HMAC SMS packets, and persisting the local outbox.
- **Code-switching / phrasing:** Initial keyword baseline misclassified `"BVAS is off"` to biometric capture due to shared `"bvas"` token; scheduled for intent-weighting and Pidgin vocabulary upgrade in the next iteration.

## Usability/accessibility testing
Internal walkthrough conducted on desktop and mobile viewport emulation; dark high-contrast palette and single-column touch layout verified. Formal field usability testing with consented INEC ad-hoc staff is required before any pilot.

## Failure cases with examples and fixes attempted
- **Track 2C False Negatives (30):** Urban or moderate-distance units that experienced unexpected transit delays (`>= 4.0 hrs`) without late dispatch or incomplete kits. Mitigation: lower threshold or incorporate road/weather signals in future iterations.
- **Field Triage Ambiguity:** Generic `"bvas"` keyword triggered biometric rule on power-off complaints. Mitigation: enforce abstention (`< 0.65`) and separate hardware-power vs. biometric intent weights.

## Reproducibility
```bash
python scripts/evaluate_track2.py