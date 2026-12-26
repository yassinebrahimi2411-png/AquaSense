# Status (2026-12-26)
## Done
Chemical classification, out-of-range handling, DPD1 → DPD3 checks, reading window,
reagent expiry, bleaching flag, alert acknowledge/resolve. Unit tested.
Added: concept illustration, Prisma schema (no migration yet), server-side recording rules (tested with an in-memory store).
Battery level needs a sensing circuit on an ADC pin, which the listed hardware does not include.
Added: web app (in memory only, own glass design, 3D pools, Web Bluetooth) and firmware (raw readings; not compiled or hardware-tested).
Added: Liquid Glass, animations, rounds, Web Bluetooth panel, ESP32-C3 sketch (not compiled, not hardware-tested).
Not done: calibration (device gives absorbance only), OLED, buttons, battery, QR, reports, dosage, 3D, guide.
Login and server storage dropped at the owner's request.
## Not started
UI and Liquid Glass port, running database, auth, HTTP API, pool management, rounds, CSV, i18n, themes,
BLE, firmware, calibration, ZERO quality check, QR codes, retest scheduling, Release 3.
## Assumptions
- Overall score is INCOMPLETE when data is missing and nothing is in warning or alert.
- DPD1 and DPD3 must be done by the same operator.
- Bleaching is flagged by the operator; no automatic detection yet.
## Needed later
Reagent documentation, technical illustrations, verified wiring, reference solutions.
No hardware testing has been done.
