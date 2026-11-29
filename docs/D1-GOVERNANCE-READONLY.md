# Read-only D1 governance
Use Node 22 and an existing Cloudflare token restricted to D1 read and Workers scripts read on the intended account. Supply CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN through the local environment, never a committed file or command-line token.
Create a local selection JSON outside the repository: {"mode":"read-only","account":"YOUR_ACCOUNT_ID","workers":[{"worker":"EXISTING_WORKER_NAME","owner":"EXPECTED_OWNER"}]}. Use existing Workers only; missing Workers fail closed. Optional quotaEvidence is operator asserted, not provider attestation.
Run: node scripts/d1-inventory-cli.mjs --read-only /path/to/selection.json
Output is JSON on stdout. Keep live inventory private. The repository is public: never commit live reports, tokens, or account identifiers.
Selected Worker coverage is not complete account binding coverage. Owner labels are operator assertions; name matches are not proof of ownership. The manifest is expected-only and includes 14 database names, including two proposed resources. Dependencies are review hypotheses. No consolidation, provisioning, migration, deployment or billing action is authorized.
