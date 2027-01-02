#!/usr/bin/env bash
# Contrôle juste après une mise en ligne : pages servies, serveur en marche, espace client fermé sans connexion.
set -uo pipefail
site="$1"
failed=0

check() {
  local path="$1" expected="$2" status=''
  for attempt in 1 2 3; do
    status="$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 -H 'Accept: application/json' "$site$path")"
    [ "$status" = "$expected" ] && break
    sleep 5
  done
  echo "$path : $status (attendu $expected)"
  [ "$status" = "$expected" ] || failed=1
  sleep 1
}

check / 200
check /tarifs 200
check /login 200
check /up 200
check /api/client/me 401
check /api/coach/me 401

if [ "$failed" -ne 0 ]; then
  echo '::error::Le site ne répond pas comme prévu après la mise en ligne. Retour arrière : docs/deploiement-planethoster.md'
  exit 1
fi
