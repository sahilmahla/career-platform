#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "=== 1. Go format, vet, race tests, build ==="
UNFORMATTED="$(gofmt -l services/api)"
if [[ -n "$UNFORMATTED" ]]; then
  echo "Unformatted Go files:"
  echo "$UNFORMATTED"
  exit 1
fi
go -C services/api vet ./...
go -C services/api test -race ./...
go -C services/api build ./...

echo "=== 2. Web typecheck, unit tests, production build ==="
cd "$ROOT/apps/web"
npm run check

echo "=== 3. Secret scan ==="
if [[ -x "$HOME/Developer/shared/scripts/security-scan.sh" ]]; then
  "$HOME/Developer/shared/scripts/security-scan.sh" "$ROOT"
elif command -v gitleaks >/dev/null 2>&1; then
  gitleaks detect --source="$ROOT" --no-banner
else
  echo "INFO: gitleaks not installed locally; CI runs it on every PR."
fi

echo "=== ALL CHECKS PASSED ==="
