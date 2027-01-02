#!/usr/bin/env bash
# Copie de la base avant chaque mise à jour du site. Lancé sur le serveur par .github/workflows/deploy.yml :
# ssh … 'bash -s' < scripts/backup-database.sh
# S'arrête en erreur si la copie n'est pas sûre : la mise à jour n'a alors pas lieu.
# Les journaux de GitHub sont publics : aucun nom, chemin ni message de la base n'y est écrit.
set -euo pipefail
umask 077

app="${APP_DIR:-$HOME/cp-coaching-app}"
cd "$app"
mkdir -p storage/backups storage/logs
log=storage/logs/backup.log

fail() {
  echo "Copie de la base impossible : $1. Détail sur le serveur, dans storage/logs/backup.log." >&2
  exit 1
}

# Lu comme le fait Laravel, sans afficher ni évaluer le contenu.
mapfile -d '' -t db < <(php -r '
  require "vendor/autoload.php";
  $env = Dotenv\Dotenv::createArrayBacked(getcwd())->load();
  foreach (["DB_CONNECTION" => "", "DB_HOST" => "127.0.0.1", "DB_PORT" => "5432", "DB_DATABASE" => "", "DB_USERNAME" => "", "DB_PASSWORD" => ""] as $key => $default) {
      echo ($env[$key] ?? "") ?: $default, "\0";
  }' 2>>"$log")
[ "${#db[@]}" -eq 6 ] && [ "${db[0]}" = pgsql ] && [ -n "${db[3]}" ] || fail 'réglages de la base introuvables'
export PGHOST="${db[1]}" PGPORT="${db[2]}" PGDATABASE="${db[3]}" PGUSER="${db[4]}" PGPASSWORD="${db[5]}"

# Version la plus récente installée, PATH compris : un pg_dump plus ancien que la base refuse de la copier.
newest=0
for dir in "$(dirname "$(command -v pg_dump || echo /absent/x)")" /usr/pgsql-*/bin /usr/lib/postgresql/*/bin; do
  [ -x "$dir/pg_dump" ] && [ -x "$dir/pg_restore" ] || continue
  version="$("$dir/pg_dump" --version | grep -oE '[0-9]+' | head -n 1)"
  [ "$version" -gt "$newest" ] && newest="$version" && best="$dir"
done
PATH="${best:+$best:}$PATH"
command -v pg_dump >/dev/null && command -v pg_restore >/dev/null || fail 'pg_dump absent du serveur'

file="storage/backups/base-$(date -u +%Y%m%d-%H%M%S).dump"
trap 'rm -f "$file.part"' EXIT
pg_dump --no-password --format=custom --no-owner --no-privileges --file="$file.part" 2>>"$log" || fail 'pg_dump a échoué'

# Relue avant de continuer : elle doit contenir les clients et leurs programmes.
content="$(pg_restore --list "$file.part" 2>>"$log")" || fail 'copie illisible'
for table in clients client_programs workout_sessions_log migrations; do
  grep -q "TABLE DATA public $table " <<<"$content" || fail 'copie incomplète'
done
mv "$file.part" "$file"
echo 'Copie de la base faite et relue.'
