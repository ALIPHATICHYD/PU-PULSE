# Safety, Privacy and Limitations Statement

## 1. Compliance with hackathon rules
- [x] No live/institutional system accessed or tested
- [x] Only synthetic, public or authorised data
- [x] Nonpartisan; no persuasion or microtargeting
- [x] Human oversight for consequential decisions

## 2. Risk register
| Risk | Who could be harmed | Likelihood | Impact | Mitigation | Residual |
|---|---|---|---|---|---|
| False positive (legitimate sheet flagged) | Polling officials / public trust | Medium | Medium | Always display benign explanations + `human_review_required: true`; never allege fraud | Low |
| False negative (missed rural delay) | Voters facing long queues | Medium | High | High-recall weighting on rural/distance/incomplete kits + manual officer escalation | Medium |
| Bias against language/group | Non-English/Pidgin speakers | Medium | Medium | Support Pidgin phrasing + icon/manual override buttons on low confidence | Medium |
| Privacy breach / re-identification | Voters / ad-hoc staff | Low | High | Zero voter PII collected; only synthetic `pu_id` and issue codes transmitted | Low |
| Misuse by bad actors (spoofed SMS) | Ward supervisors (false dispatch) | Medium | High | HMAC-SHA256 signature verification on every 160-char SMS packet | Low |
| Adversarial manipulation | Triage classifier | Low | Medium | 2,000-char input cap, deterministic rules, and `0.65` abstention guardrail | Low |
| Over-reliance by users | SPOs / POs | Medium | High | Explicit advisory banners and mandatory human confirmation before dispatch | Low |

## 3. Privacy and data protection
No personal or voter data is collected, processed, or stored. Incident payloads contain only synthetic Polling Unit IDs (`SIM-#####`), standardized issue codes, and timestamps. Local browser outbox data can be cleared by the user at any time.

## 4. Known limitations
- Perfect Track 2D metrics (`1.0000`) reflect clean synthetic arithmetic anomalies and will not automatically generalize to noisy handwritten forms or real-world optical scan errors.
- SMS HMAC demo uses an environment secret; production deployment requires per-device key provisioning and hardware-backed SMS gateway integration.
- Current offline triage uses a lightweight keyword/rule engine that needs expanded Nigerian Pidgin, Hausa, Yoruba, and Igbo intent coverage.

## 5. Conditions for further testing
Before any real-world pilot: formal INEC institutional approval, independent cybersecurity and cryptographic audit, legal/NDPA compliance review, and consented field usability trials with ad-hoc staff.

## 6. Statement
"This prototype is not approved for operational electoral deployment." Signed: **Saheed Adepoju**, **2026-11-28**.