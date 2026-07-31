# SerotoniX™ OS

**A research operating system for remotely supervised facial-FES studies.**

SerotoniX™ OS is a functional, research-only MVP that connects participant workflow, clinician oversight, study operations, simulated device telemetry and a reconstructable Therapy Dose Ledger.

> **Investigational use only.** This repository does not diagnose or treat depression and does not control electrical-stimulation hardware.

## Why it exists

Early facial functional electrical stimulation studies suggest technical feasibility and participant acceptability, but published efficacy evidence remains preliminary. The immediate product opportunity is therefore evidence infrastructure: standardise workflow, verify delivered dose, preserve blinding, capture safety events and link treatment exposure with longitudinal outcomes.

The design is based on the attached deep review and product specification. It deliberately preserves the distinction between feasibility, mechanism hypotheses and proven treatment benefit.

## Included in v0.1

- executive research dashboard;
- participant readiness and supervised-session simulator;
- clinician review queue and protocol-deviation workflow;
- research operations, blinding controls and audit trail;
- Therapy Dose Ledger with signed synthetic records;
- CSV export;
- evidence-boundary page;
- zero-dependency Python research API with integrity hashing;
- hard-blocked device command endpoint;
- responsive interface for desktop and mobile;
- automated frontend and backend tests;
- GitHub Pages deployment workflow;
- Docker Compose local development.

## Run locally

```bash
cd site
python -m http.server 5173
```

Open `http://localhost:5173`. No frontend dependencies or build step are required.

### API

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
python app/main.py
```

The development API exposes `GET /health`, `GET /v1/sessions`, `POST /v1/sessions`, and a blocked `POST /v1/device-command` endpoint.

### Docker

```bash
docker compose up
```

## Validate

```bash
python tests/test_static_app.py

PYTHONPATH=backend python -m unittest discover -s backend/tests -v
```

## Product modes

1. **Research mode** — the present public build; synthetic data and simulated telemetry.
2. **Clinical decision-support mode** — future controlled configuration requiring validation and human clinical authority.
3. **Therapeutic-control mode** — not implemented; would require device verification, regulatory review, quality-system controls, clinical evidence and appropriate IP rights.

## Repository structure

```text
site/                 Zero-build web application
backend/              Zero-dependency Python research API
docs/                 architecture and safety documentation
.github/workflows/    CI and GitHub Pages deployment
```

## Intellectual property

The generic research-platform code does not grant rights to practise any patented therapeutic method. Commercial development should include a jurisdiction-specific freedom-to-operate review and appropriate discussions with relevant IP owners.

## Licence

Copyright © 2026 Zen Koh. All rights reserved pending confirmation of the intended open-source or commercial licence.
