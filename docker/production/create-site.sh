#!/bin/bash
# Creates the site once, with the buyers board. Does nothing when the site is already there.
# Passwords come from files, so they are not in the settings of any container.
set -euo pipefail

if [ -e "sites/$SITE_NAME/site_config.json" ]; then
    echo "$SITE_NAME is already there"
    exit 0
fi

bench new-site "$SITE_NAME" \
    --mariadb-user-host-login-scope='%' \
    --db-root-username root \
    --db-root-password "$(cat /run/secrets/db_root_password)" \
    --admin-password "$(cat /run/secrets/admin_password)" \
    --install-app crm
bench --site "$SITE_NAME" set-config host_name "https://$SITE_NAME"
bench --site "$SITE_NAME" execute crm.buyers_board.setup
bench --site "$SITE_NAME" execute frappe.db.set_single_value \
    --args '["Website Settings", "disable_signup", 1]'
bench --site "$SITE_NAME" execute frappe.db.set_single_value \
    --args "[\"System Settings\", \"time_zone\", \"$TIME_ZONE\"]"
bench --site "$SITE_NAME" enable-scheduler
bench --site "$SITE_NAME" clear-cache
