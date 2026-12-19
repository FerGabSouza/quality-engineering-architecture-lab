#!/usr/bin/env bash
# Lists the review skills that apply to a change, one per line, with the files that triggered them.
#
#   scripts/review/changed-areas.sh              staged + unstaged changes against HEAD
#   scripts/review/changed-areas.sh origin/main  everything on this branch since origin/main
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
base="${1:-HEAD}"
files="$( { git diff --name-only "$base"; git ls-files --others --exclude-standard; } | sort -u)"
[ -z "$files" ] && { echo "No changes."; exit 0; }

declare -A hits
add() { hits[$1]+="  $2"$'\n'; }
while IFS= read -r f; do
  case "$f" in
    web/playwright/*|api/playwright-api/*)       add playwright "$f" ;;
    web/selenium/*)                              add selenium "$f" ;;
    web/robot-framework/*)                       add robot-framework "$f" ;;
    api/rest-assured/*)                          add rest-assured "$f" ;;
    api/karate/*)                                add karate "$f" ;;
    contracts/*|apps/shop-api/openapi.yaml)      add contracts "$f" ;;
    apps/*)                                      add vitest "$f" ;;
    integration/*)                               add pytest-integration "$f" ;;
    nfc/*)                                       add nfc "$f" ;;
    mobile/*)                                    add appium "$f" ;;
    performance/k6/*)                            add k6 "$f" ;;
    performance/jmeter/*)                        add jmeter "$f" ;;
    performance/locust/*)                        add locust "$f" ;;
    .github/*|Makefile|docker-compose.yml|scripts/*) add ci-pipeline "$f" ;;
  esac
  case "$f" in
    test-data/*|infrastructure/*|apps/shop-api/src/*) add shared-data-and-sut "$f" ;;
  esac
done <<< "$files"

if [ "${#hits[@]}" -eq 0 ]; then
  echo "No framework skill applies (docs or config only)."
  exit 0
fi
for skill in $(printf '%s\n' "${!hits[@]}" | sort); do
  echo "$skill"
  printf '%s' "${hits[$skill]}"
done
