#!/usr/bin/env bash
# Runs two API servers and stops one while the site is in use. Needs a running `docker compose up`.
set -euo pipefail

api=http://localhost:8000
password=$(openssl rand -hex 16)
user=failover$RANDOM

step() { echo "== $*"; }
fail() { echo "$*" >&2; exit 1; }
status() { curl --silent --output /dev/null --max-time 30 --write-out '%{http_code}' "$@" || true; }
servers() { docker compose ps --quiet api; }
clear_limits() { docker compose exec -T redis redis-cli -n 1 flushdb > /dev/null; }

# The servers that answered the last health checks, from the gateway's log.
answering() {
  local since; since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  for _ in $(seq 20); do status "$api/health/" > /dev/null; done
  sleep 1
  docker compose logs --no-log-prefix --since "$since" gateway | grep '/health/.* 200 ' | grep -oE 'server=[0-9.:]+' | sort -u | wc -l
}
wait_for() {
  for _ in $(seq 30); do [ "$(answering)" = "$1" ] && return; sleep 1; done
  docker compose logs --tail 20 gateway
  fail "Expected $1 servers to answer"
}

# Reads a real profile again and again. Prints each status and time.
visit() {
  for _ in $(seq "$1"); do
    curl --silent --output /dev/null --max-time 30 --write-out '%{http_code} %{time_total}\n' \
      -H "Authorization: Bearer $token" "$api/api/v1/profile/$user/" || true
  done
}
report() {
  awk '{n++; if ($1 != 200) bad++; if ($2 > max) max = $2} END {printf "%d requests, %d failed, slowest %.2f s\n", n, bad, max}' "$1"
  if grep -qv '^200 ' "$1"; then
    docker compose logs --no-log-prefix --tail 400 gateway | grep -E '\[error\]|" 50[0-9] ' | tail -5
    fail "Visitors saw errors"
  fi
}

step "Two servers share the work"
docker compose up --detach --scale api=2
wait_for 2

step "They share the sign-in limit"
clear_limits
codes=$(for _ in $(seq 14); do status "$api/api/v1/accounts/login/" --json '{"username": "nobody", "password": "wrong"}'; echo; done | sort | uniq -c | xargs)
[ "$codes" = "10 401 4 429" ] || fail "Expected 10 tries and 4 refusals, got: $codes"
clear_limits

step "A server crashes while the site is in use, then comes back"
token=$(curl --fail --silent --show-error "$api/api/v1/accounts/register/" --json "{\"username\": \"$user\", \"email\": \"$user@example.com\", \"full_name\": \"Failover Test\", \"password\": \"$password\", \"password_confirm\": \"$password\"}" | jq -er .tokens.access)
log=$(mktemp)
# Several times, because a mistake here only shows up now and then.
for round in $(seq 6); do
  clear_limits
  visit 250 > "$log" &
  visitor=$!
  sleep 1
  crashed=$(servers | sed -n "$((round % 2 + 1))p")
  docker kill "$crashed" > /dev/null
  kill -0 $visitor || fail "The visitor finished before the crash"
  wait $visitor
  report "$log"
  wait_for 1
  docker start "$crashed" > /dev/null
  wait_for 2
done

step "Redis stops, and the site keeps working"
clear_limits
docker compose stop redis
visit 40 > "$log"
report "$log"
docker compose start redis

docker compose up --detach --scale api=1
echo "All checks passed."
