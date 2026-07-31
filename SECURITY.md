# Security policy

SerotoniX OS is an investigational research prototype. Do not store participant identifiers, clinical records, credentials, unblinded allocation data or device secrets in this public repository.

Report suspected vulnerabilities privately to the repository owner. Do not open public issues containing sensitive information.

## Explicit safety boundary

The public MVP does not provide device programming or stimulation control. The API returns HTTP 403 for device-command requests. Any future hardware integration requires separate risk management, verification, ethics approval, quality-system controls and regulatory assessment.
