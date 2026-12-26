# syntax=docker/dockerfile:1
# Production image of this branch. Build it from a commit, so nothing else gets in:
#   mkdir <folder> && git archive HEAD | tar -x -C <folder>
#   docker build -f docker/production/Dockerfile -t <image> <folder>
# Left out of the usual Frappe image to keep it small: PDF printing (Chromium, wkhtmltopdf) and
# the Postgres client.

FROM frappe/build:version-16 AS builder
ARG FRAPPE_VERSION=v16.68.0
RUN bench init --frappe-branch "$FRAPPE_VERSION" --no-procfile --no-backups \
        --skip-redis-config-generation /home/frappe/frappe-bench
WORKDIR /home/frappe/frappe-bench
COPY --chown=frappe:0 . apps/crm
RUN uv pip install --python env/bin/python --no-cache -e apps/crm \
    && printf 'frappe\ncrm\n' > sites/apps.txt \
    && printf '{"webserver_host": "crm-app", "webserver_port": 8000, "socketio_port": 9000}\n' \
        > sites/common_site_config.json \
    && yarn --cwd apps/crm/frontend install --frozen-lockfile \
    && bench build --production --app crm
# only what runs the site stays
RUN find apps -name node_modules -prune -exec rm -rf {} + \
    && rm -rf apps/crm/.github apps/crm/e2e apps/frappe/cypress \
    && mkdir /tmp/realtime \
    && node -e 'const d = require("./apps/frappe/package.json").dependencies; \
        const keep = ["@redis/client", "cookie", "socket.io"]; \
        console.log(JSON.stringify({ private: true, \
          dependencies: Object.fromEntries(keep.map((k) => [k, d[k]])) }))' > /tmp/realtime/package.json \
    && cp apps/frappe/yarn.lock /tmp/realtime/ \
    && yarn --cwd /tmp/realtime install --production \
    && mv /tmp/realtime/node_modules apps/frappe/node_modules \
    && find apps -name .git -prune -exec rm -rf {} + \
    && find . -name __pycache__ -prune -exec rm -rf {} + \
    && cp -rL sites/assets assets && rm -rf sites/assets \
    && mkdir -p logs

FROM frappe/base:version-16 AS frappe-base

FROM python:3.14-slim-trixie
# bench loads a git library when it starts; there is no git here and none is needed
ENV GIT_PYTHON_REFRESH=quiet
RUN apt-get update \
    && apt-get install --no-install-recommends -y \
        nginx gettext-base mariadb-client libmariadb3 file media-types tzdata-legacy \
        libpango-1.0-0 libpangoft2-1.0-0 libpangocairo-1.0-0 libharfbuzz0b \
    && rm -rf /var/lib/apt/lists/* /etc/nginx/sites-enabled/default \
    && useradd -u 1000 -g 0 -d /home/frappe -ms /bin/bash frappe \
    && pip install --no-cache-dir frappe-bench \
    && sed -i '/user www-data/d' /etc/nginx/nginx.conf \
    && ln -sf /dev/stdout /var/log/nginx/access.log \
    && ln -sf /dev/stderr /var/log/nginx/error.log \
    && mkdir -p /etc/nginx/snippets /backups && touch /run/nginx.pid \
    && chown -R frappe:0 /etc/nginx /var/lib/nginx /run/nginx.pid /backups
COPY --from=frappe-base /home/frappe/.nvm/current/bin/node /usr/local/bin/node
COPY --from=frappe-base /templates/nginx/frappe.conf.template /templates/nginx/frappe.conf.template
COPY --from=frappe-base /usr/local/bin/nginx-entrypoint.sh /usr/local/bin/nginx-entrypoint.sh
COPY --from=frappe-base /etc/nginx/snippets/security_headers.conf /etc/nginx/snippets/security_headers.conf
COPY --from=builder --chown=frappe:0 /home/frappe/frappe-bench /home/frappe/frappe-bench
COPY --chmod=755 docker/production/entrypoint.sh docker/production/create-site.sh \
     docker/production/backup.sh /usr/local/bin/
USER frappe
WORKDIR /home/frappe/frappe-bench
VOLUME ["/home/frappe/frappe-bench/sites", "/home/frappe/frappe-bench/logs", "/backups"]
ENTRYPOINT ["entrypoint.sh"]
