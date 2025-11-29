#!/usr/bin/env sh

set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
REPO_ROOT=$(cd "$SCRIPT_DIR/.." && pwd)

cd "$REPO_ROOT"

if ! command -v bun >/dev/null 2>&1; then
  printf '%s\n' "Error: bun is not installed or not on PATH." >&2
  printf '%s\n' "Hint: run 'mise install' to install the pinned Bun version." >&2
  exit 1
fi

exec bun run web:dev

