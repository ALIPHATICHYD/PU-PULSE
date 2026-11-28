### File 3: `DATASHEET.md`
```markdown
# Datasheet — PO-Pulse Synthetic Evaluation Data

## Motivation
Created by Rise Networks AI Labs for the **#AI4Elections Hackathon (2026)** to allow teams to build and benchmark responsible electoral AI tools without touching live voter or institutional data.

## Composition
All records are 100% synthetic. No personal or sensitive data is present.
- `polling_units_synthetic.csv` (**900 rows**): `pu_id`, `zone`, `state`, `lga`, `ward`, `settlement`, `registered_voters`, `accessible_venue`, `has_grid_power`, `network_coverage`, `distance_to_lga_hq_km`.
- `logistics_deliveries_synthetic.csv` (**300 rows**): `pu_id`, `lga`, `distance_km`, `settlement`, `vehicle`, `dispatch_hour`, `transit_hours`, `materials_complete`.
- `results_synthetic.csv` (**900 rows**): `pu_id`, `registered_voters`, `accredited_voters`, `votes_A..E`, `rejected_votes` (~5% injected inconsistencies).
- `anomaly_labels_HELD_OUT.csv` (**900 rows**): Ground-truth `anomaly_type` column used strictly for held-out evaluation, never for training.

## Collection process
Provided directly in the official `#AI4Elections-Hackathon` repository (`data/synthetic/`). States and zones reflect real Nigerian geography for realism; LGAs, wards, and `SIM-#####` IDs are fictional.

## Preprocessing
Trimmed whitespace, parsed booleans (`True`/`False`) and numeric fields via `csv-parse/sync` in `src/lib/data-loader.ts` and Python's `csv.DictReader` in `scripts/evaluate_track2.py`. No records were dropped.

## Uses
- **Intended:** Prototyping offline field triage, logistics delay risk ranking (Track 2C), and result-sheet consistency checking with benign explanations (Track 2D).
- **Must NOT be used for:** Drawing conclusions about real Nigerian states/LGAs, alleging electoral fraud, or predicting real election outcomes.

## Distribution
Stored locally under `data/synthetic/` following the official hackathon repository licence and guidelines.

## Maintenance
Maintained by Rise Networks AI Labs for the duration of the hackathon; local copies are read-only.

## Known limitations and biases
Synthetic distributions are simplified (e.g., clean arithmetic mismatches in `results_synthetic.csv`). Real-world field reports include noisier handwriting, regional dialects, and unmodeled weather/security disruptions.