# HEC-IPAD-002 — Dedicated iPad training laboratory

Status: isolated candidate, not deployed. Owner reported two successful HEC-IPAD-001 runs labeled iPad A16, Chrome and Safari. Physical identity of second device assumed from label; Safari desktop UA is not hardware proof. Both reports have identical trained weights and losses. Training elapsed 16 and 12 ms, respectively. Matrix timing resolution is inadequate for ranking backends.

Candidate retains original diagnostic and training algorithm, separate checkpoint key, three batches of 128 matrices per backend, exact per-matrix verification, and 30 seconds sustained CPU (three windows). GPU measurements include dispatch and readback; not peak throughput. No production, memory, Firebase or model changes. Static source checks only; real browser execution pending. No physical temperature, RAM or battery measurements. Original page preserved.

## Training roadmap
- HEC-IPAD-003: bounded synthetic scaling, independently held-out data, fixed seeds, compare loss and accuracy, latency and estimated allocation. Start small; do not assume capacity. Separate CPU/GPU tests.
- HEC-IPAD-004: checkpoint weights, optimizer state, dataset fingerprint and reproducibility; validate interruption and reload.
- HEC-IPAD-005: controlled scientific learning with Knowledge & Memory; provenance, leakage checks, uncertainty, independent test sets. No private data in public repository.
- Natural feedback: collect owner-approved corrections locally as proposed evidence or preference records; distinguish facts from preferences, review provenance, and use separate approved training sets. Reuse Knowledge & Memory safeguards. No automatic retraining or synchronization.
- Local language model inference and adapter training remain feasibility studies, not promises. Owner approval required before integration or publication. iPad research remains independent of home laboratory; share only approved summaries.

Next gate: review candidate, approve isolated publication, then run on iPad. No training of Hecate's underlying language model has occurred.
