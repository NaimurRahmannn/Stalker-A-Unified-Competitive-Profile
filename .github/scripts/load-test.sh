#!/usr/bin/env bash
# Compares one and two API servers with 16 visitors at once. Only for your own computer or CI.
set -euo pipefail

api=http://localhost:8000
password=$(openssl rand -hex 16)
compose() { docker compose -f docker-compose.yml -f .github/scripts/load-test.compose.yml "$@"; }

compose up --detach gateway visitors
curl --fail --silent --show-error --retry 30 --retry-delay 2 --retry-all-errors --output /dev/null "$api/health/"
curl --fail --silent --show-error --output /dev/null "$api/api/v1/accounts/register/" --json "{\"username\": \"load\", \"email\": \"load@example.com\", \"full_name\": \"Load Test\", \"password\": \"$password\", \"password_confirm\": \"$password\"}"
compose exec -T visitors sh -c "printf '%s' '{\"username\": \"load\", \"password\": \"$password\"}' > /tmp/login.json"

measure() {
  local servers=$1 name=$2; shift 2
  local since; since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  compose exec -T visitors ab -q -l -s 60 -t 15 -n 1000000 -c 16 -H "Host: localhost" "$@" > result.txt
  awk -v servers="$servers" -v name="$name" '
    /^Requests per second/ {rate = $4} /^Failed requests/ {failed = $3} /^Non-2xx/ {failed += $3}
    /^ +50%/ {half = $2} /^ +95%/ {most = $2}
    END {printf "| %s | %s | %.0f | %d ms | %d ms | %d |\n", name, servers, rate, half, most, failed}' result.txt | tee -a "$table"
  # Explain any failure.
  grep -E '^Failed requests: +[1-9]|^ +\(Connect|^Non-2xx' result.txt || true
  compose logs --no-log-prefix --since "$since" gateway > gateway.txt
  grep -oE '" [45][0-9][0-9] server=' gateway.txt | grep -v 499 | sort | uniq -c || true
  grep '\[error\]' gateway.txt | sed -E 's/^.*\*[0-9]+ //; s/, client.*//' | sort | uniq -c || true
}

table=$(mktemp)
printf '| Page | Servers | Requests a second | Half within | 95%% within | Failed |\n| --- | --- | --- | --- | --- | --- |\n' > "$table"
for servers in 1 2; do
  compose up --detach --scale api="$servers" gateway visitors
  # Time for the new server to start and for nginx to find it.
  sleep 25
  [ "$(compose ps --quiet api | wc -l)" = "$servers" ]
  measure "$servers" "Public profile" http://gateway/api/v1/profile/load/
  measure "$servers" "Sign-in" -p /tmp/login.json -T application/json http://gateway/api/v1/accounts/login/
done
compose exec -T gateway nginx -v
cat "$table" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
echo; cat "$table"
