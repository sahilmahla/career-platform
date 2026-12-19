# Infrastructure (OpenTofu) — career-platform

Only add resources here when a real cloud resource exists to manage.

## Safety rules
- **Never commit** `*.tfstate`, `*.tfstate.*`, `.terraform/`, or real `*.tfvars`.
- Use an encrypted, access-controlled remote state backend before managing staging/production.
- Always run and inspect `tofu plan` before `tofu apply`.
- Never run `tofu destroy` on production without explicit human approval.

## Local checks (no credentials required)
```bash
cd infrastructure
tofu fmt -check -recursive
tofu init -backend=false
tofu validate
```

## Example staging workflow (after configuring backend & provider)
```bash
tofu plan -var-file=envs/staging.tfvars -out=staging.tfplan
tofu show staging.tfplan
# Inspect carefully, then only after approval:
# tofu apply staging.tfplan
```
