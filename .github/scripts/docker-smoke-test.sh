#!/usr/bin/env bash
# Uses the running containers the way a visitor would. Needs a fresh `docker compose up`.
set -euo pipefail

site=http://localhost:3000
api=http://localhost:8000/api/v1
work=$(mktemp -d)
password=$(openssl rand -hex 16)

step() { echo "== $*"; }
get() { curl --fail --silent --show-error --max-time 30 "$@"; }
ready() { get --retry 30 --retry-delay 2 --retry-all-errors --output /dev/null "$1"; }
status() { curl --silent --output /dev/null --write-out '%{http_code}' "$@"; }
expect() { [ "$2" = "$3" ] || { echo "$1: expected $2, got $3" >&2; exit 1; }; }
login() {
  get "$api/accounts/login/" --json "{\"username\": \"smoke\", \"password\": \"$password\"}" | jq -er .access
}

step "Pages and images load"
ready "$site/"
ready "http://localhost:8000/admin/login/"
for page in /login /register; do get --output /dev/null "$site$page"; done
image=$(get "$site/" | grep -oE '/_next/image\?url=[^" ]+' | head -1 | sed 's/&amp;/\&/g')
get --output /dev/null "$site$image"
get --output /dev/null http://localhost:8000/static/admin/css/base.css

step "The site was built with the API address"
docker compose exec -T frontend grep -rqF "$api" .next/static

step "Sign up and log in"
get --output /dev/null "$api/accounts/register/" --json "{\"username\": \"smoke\", \"email\": \"smoke@example.com\", \"full_name\": \"Smoke Test\", \"password\": \"$password\", \"password_confirm\": \"$password\"}"
token=$(login)
expect "Signed-out request" 401 "$(status "$api/accounts/me/")"

step "The browser may call the API from the site"
get --dump-header - --output /dev/null -H "Origin: $site" -H "Authorization: Bearer $token" "$api/accounts/me/" \
  | grep -i "access-control-allow-origin: $site"

step "Uploaded pictures are public"
get --output /dev/null -X PATCH -H "Authorization: Bearer $token" -F "avatar_image=@docs/assets/logo-light.png" "$api/accounts/me/update/"
avatar=$(get -H "Authorization: Bearer $token" "$api/accounts/me/" | jq -er .avatar)
echo "$avatar"
get --output "$work/avatar" "$avatar"

step "Certificates are not"
docker compose exec -T api sh -c 'echo secret > /data/private_media/probe.txt'
for path in /private_media/probe.txt /media/probe.txt /media../private_media/probe.txt; do
  expect "$path" 404 "$(status --path-as-is "http://localhost:8000$path")"
done

step "The worker runs scheduled jobs"
for _ in $(seq 45); do
  docker compose logs worker > "$work/worker.log"
  grep -q "dispatch_pending_kaggle_runs.*succeeded" "$work/worker.log" && break
  sleep 1
done
grep "dispatch_pending_kaggle_runs.*succeeded" "$work/worker.log"

step "Containers don't run as root, and no .env file is in the images"
for service in api frontend; do
  [ "$(docker compose exec -T "$service" id -u)" != 0 ]
  expect "$service .env files" "" "$(docker compose exec -T "$service" find /app -name '.env*' -not -path '*/node_modules/*')"
done

step "Password guessing is limited, even with made-up addresses"
for n in $(seq 12); do
  code=$(status "$api/accounts/login/" -H "X-Forwarded-For: 203.0.113.$n" --json '{"username": "smoke", "password": "wrong"}')
done
expect "Sign-in limit" 429 "$code"
for _ in $(seq 8); do code=$(status -X POST http://localhost:8000/admin/login/); done
expect "Admin sign-in limit" 429 "$code"
expect "Reading while sign-in is limited" 200 "$(status -H "Authorization: Bearer $token" "$api/accounts/me/")"

step "Data survives a restart"
docker compose down
docker compose up --detach
ready "http://localhost:8000/admin/login/"
# The limits survive too, so clear them before signing in.
docker compose exec -T redis redis-cli -n 1 flushdb
login > /dev/null
get --output /dev/null "$avatar"

echo "All checks passed."
