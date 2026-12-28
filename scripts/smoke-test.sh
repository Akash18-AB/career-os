#!/usr/bin/env sh
set -eu
base_url=${1:-http://localhost:3000}
attempt=1
while ! curl -fsS --max-time 5 "$base_url/actuator/health" 2>/dev/null | grep -q '"status":"UP"'; do
  if [ "$attempt" -ge 20 ]; then
    printf '%s\n' 'Backend did not become healthy. Inspect service logs.' >&2
    exit 1
  fi
  attempt=$((attempt + 1))
  sleep 2
done
curl -fsS --max-time 5 "$base_url/api/v1/system" | grep -q '"service":"CareerOS"'
curl -fsS --max-time 5 "$base_url/" | grep -q 'CareerOS'
printf '%s\n' 'Smoke check passed: UI, API, and backend health.'
