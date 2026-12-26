#!/bin/bash
# Local trial setup. Same steps as init.sh, with these differences:
# - Frappe version-16, to match this branch
# - the app is linked from the local clone (/src/crm) instead of downloaded
# - the optional whatsapp app is not fetched
# - server scripts are not switched on
# - until .local-setup-done exists, each start reruns the site setup and recreates the site
set -e

if [ ! -e "$HOME/.my.cnf" ]; then
    printf '[client]\nskip-ssl\n' > "$HOME/.my.cnf"
fi
git config --global --get-all safe.directory | grep -qx /src/crm ||
    git config --global --add safe.directory /src/crm

# The CRM frontend reads Frappe's UI source from the folder beside the app.
[ -L /src/frappe ] || sudo ln -s "$HOME/frappe-bench/apps/frappe" /src/frappe

cd "$HOME"
if [ ! -d frappe-bench/apps/frappe ]; then
    bench init --skip-redis-config-generation frappe-bench --version version-16
fi
cd frappe-bench

if [ ! -e .local-setup-done ]; then
    bench set-mariadb-host mariadb
    bench set-redis-cache-host redis://redis:6379
    bench set-redis-queue-host redis://redis:6379
    bench set-redis-socketio-host redis://redis:6379
    sed -i '/redis/d;/watch/d' ./Procfile

    if [ -L apps/crm ]; then
        bench build --app crm
    else
        bench get-app --soft-link /src/crm
    fi

    bench new-site crm.localhost \
        --force \
        --mariadb-root-password 123 \
        --admin-password admin \
        --no-mariadb-socket

    bench --site crm.localhost install-app crm
    bench --site crm.localhost set-config developer_mode 1
    bench --site crm.localhost set-config mute_emails 1
    bench --site crm.localhost clear-cache
    bench use crm.localhost
    touch .local-setup-done
fi

exec bench start
