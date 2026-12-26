#!/bin/bash
# The sites folder is a volume, so point it at the assets of the image that is running.
set -e
ln -sfn /home/frappe/frappe-bench/assets /home/frappe/frappe-bench/sites/assets
exec "$@"
