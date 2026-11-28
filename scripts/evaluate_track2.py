import csv
import os
from collections import Counter

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data", "synthetic")


def load_csv(filename):
    path = os.path.join(DATA_DIR, filename)
    with open(path, mode="r", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def to_bool(val):
    return str(val).strip().lower() in ("true", "1", "yes")


def evaluate_track2d_anomalies():
    results = load_csv("results_synthetic.csv")
    labels_rows = load_csv("anomaly_labels_HELD_OUT.csv")

    if not labels_rows:
        print("ERROR: anomaly_labels_HELD_OUT.csv is empty.")
        return

    # Auto-detect the ground-truth anomaly column in anomaly_labels_HELD_OUT.csv
    headers = list(labels_rows[0].keys())
    label_col = None
    for candidate in ["is_anomaly", "anomaly", "has_anomaly", "anomaly_type", "label"]:
        if candidate in headers:
            label_col = candidate
            break

    if not label_col:
        print(f"Could not auto-detect label column. Found headers: {headers}")
        return

    ground_truth = {}
    for row in labels_rows:
        pu_id = row["pu_id"].strip()
        raw_val = str(row[label_col]).strip().lower()
        is_anom = raw_val not in ("", "false", "0", "none", "normal", "clean", "no")
        ground_truth[pu_id] = is_anom

    # Run the exact same Track 2D detector logic used in src/lib/track2-engines.ts
    predicted_flags = {}
    flag_reasons = Counter()

    for i, r in enumerate(results):
        pu_id = r["pu_id"].strip()
        reg = int(float(r["registered_voters"]))
        acc = int(float(r["accredited_voters"]))
        vA, vB, vC, vD, vE = (
            int(float(r["votes_A"])),
            int(float(r["votes_B"])),
            int(float(r["votes_C"])),
            int(float(r["votes_D"])),
            int(float(r["votes_E"])),
        )
        rej = int(float(r["rejected_votes"]))
        total_cast = vA + vB + vC + vD + vE + rej
        prev = results[i - 1] if i > 0 else None

        flagged_reason = None
        if acc > reg:
            flagged_reason = "accredited_exceeds_registered"
        elif total_cast != acc:
            flagged_reason = "sum_mismatch"
        elif prev and (
            vA == int(float(prev["votes_A"]))
            and vB == int(float(prev["votes_B"]))
            and vC == int(float(prev["votes_C"]))
            and vD == int(float(prev["votes_D"]))
            and vE == int(float(prev["votes_E"]))
        ):
            flagged_reason = "duplicated_from_previous_unit"
        elif all(v > 0 and v % 10 == 0 for v in [vA, vB, vC, vD, vE]):
            flagged_reason = "suspicious_round_numbers"

        predicted_flags[pu_id] = flagged_reason is not None
        if flagged_reason:
            flag_reasons[flagged_reason] += 1

    tp = fp = tn = fn = 0
    for pu_id, truth in ground_truth.items():
        pred = predicted_flags.get(pu_id, False)
        if pred and truth:
            tp += 1
        elif pred and not truth:
            fp += 1
        elif not pred and not truth:
            tn += 1
        else:
            fn += 1

    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0
    alerts_per_1000 = ((tp + fp) / len(results)) * 1000

    print("\n=== TRACK 2D: ANOMALY EXPLAINER EVALUATION (HELD-OUT) ===")
    print(f"Held-out label column : {label_col}")
    print(f"Total records         : {len(results)}")
    print(f"TP: {tp} | FP: {fp} | TN: {tn} | FN: {fn}")
    print(f"Precision             : {precision:.4f}")
    print(f"Recall                : {recall:.4f}")
    print(f"F1 Score              : {f1:.4f}")
    print(f"Alerts per 1,000 recs : {alerts_per_1000:.1f}")
    print(f"Breakdown by rule     : {dict(flag_reasons)}")


def evaluate_track2c_logistics():
    deliveries = load_csv("logistics_deliveries_synthetic.csv")
    pus = {r["pu_id"].strip(): r for r in load_csv("polling_units_synthetic.csv")}

    tp = fp = tn = fn = 0
    for d in deliveries:
        pu = pus.get(d["pu_id"].strip(), {})
        dist = float(d["distance_km"])
        settlement = d["settlement"].strip().lower()
        vehicle = d["vehicle"].strip().lower()
        dispatch_hr = int(float(d["dispatch_hour"]))
        transit_hrs = float(d["transit_hours"])
        mat_complete = to_bool(d["materials_complete"])
        net = pu.get("network_coverage", "none").strip()

        # Ground truth operational delay/disruption: transit >= 4.0 hrs OR incomplete materials
        actual_issue = (transit_hrs >= 4.0) or (not mat_complete)

        # Model risk score (matches src/lib/track2-engines.ts)
        score = 0.1
        if dist >= 45:
            score += 0.3
        elif dist >= 25:
            score += 0.15
        if settlement == "rural":
            score += 0.18
        if vehicle in ("boat", "motorcycle"):
            score += 0.12
        if dispatch_hr >= 8:
            score += 0.15
        if not mat_complete:
            score += 0.25
        if net in ("none", "2G"):
            score += 0.08

        pred_high_risk = score >= 0.65

        if pred_high_risk and actual_issue:
            tp += 1
        elif pred_high_risk and not actual_issue:
            fp += 1
        elif not pred_high_risk and not actual_issue:
            tn += 1
        else:
            fn += 1

    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0

    print("\n=== TRACK 2C: LOGISTICS DELAY PREDICTOR EVALUATION ===")
    print(f"Total deliveries      : {len(deliveries)}")
    print(f"TP: {tp} | FP: {fp} | TN: {tn} | FN: {fn}")
    print(f"Precision             : {precision:.4f}")
    print(f"Recall                : {recall:.4f}")
    print(f"F1 Score              : {f1:.4f}")


if __name__ == "__main__":
    evaluate_track2d_anomalies()
    evaluate_track2c_logistics()