#!/usr/bin/env bash
set -euo pipefail

# Creates a compressed PostgreSQL backup from DATABASE_URL.
# Usage: DATABASE_URL="postgres://..." ./scripts/backup-pg.sh [output_dir]
# Never commit backup files to Git.

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL must be set." >&2
  exit 1
fi

OUT_DIR="${1:-./backups}"
mkdir -p "$OUT_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${OUT_DIR}/career_platform_${STAMP}.sql.gz"

pg_dump --no-owner --no-privileges "$DATABASE_URL" | gzip -9 > "$OUT_FILE"
chmod 600 "$OUT_FILE"
echo "Backup created: $OUT_FILE ($(du -h "$OUT_FILE" | cut -f1))"
echo "Restore test:   gunzip -c \"$OUT_FILE\" | psql \"\$RESTORE_DATABASE_URL\""
