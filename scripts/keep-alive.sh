#!/usr/bin/env sh
# Pings the API health endpoint so the Render free plan doesn't put it to sleep.
# Backup for .github/workflows/keep-alive.yml; run it from any always-on machine, e.g. the
# strativu server's crontab (every 10 minutes):
#
#   */10 * * * * /opt/strativu/keep-alive.sh >> /var/log/strativu-keep-alive.log 2>&1
#
# Override the URL with API_HEALTH_URL=... if the API moves.
set -eu
URL="${API_HEALTH_URL:-https://strativu-community-api.onrender.com/api/v1/health}"
code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 90 "$URL" || echo 000)
echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) $code $URL"
[ "$code" = "200" ]
