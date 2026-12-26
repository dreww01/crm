#!/bin/bash
# Backs up the database and site settings at 02:00 UTC each day, and keeps BACKUP_DAYS days.
# "backup.sh now" makes one backup and stops.
set -uo pipefail

backup() {
    bench --site "$SITE_NAME" backup --backup-path /backups &&
        find /backups -type f -mtime "+$((BACKUP_DAYS - 1))" -delete
}

if [ "${1:-}" = now ]; then
    backup
    exit
fi

while true; do
    sleep $(($(date -d 'tomorrow 02:00' +%s) - $(date +%s)))
    backup || echo "Backup failed" >&2
done
