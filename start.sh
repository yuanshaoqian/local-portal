#!/bin/sh
set -eu
CDPATH='' cd -P "$(dirname "$0")"
: "${PORTAL_HOST:=127.0.0.1}"
export PORTAL_HOST
node -e "process.exit(process.versions.node.split('.')[0] === '24' ? 0 : 1)" || { echo 'Install Node.js 24 LTS and try again.' >&2; exit 1; }
exec node server.js "$@"
