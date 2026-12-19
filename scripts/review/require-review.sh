#!/usr/bin/env bash
# Claude Code PreToolUse hook: blocks `git commit` until the staged diff went through lab-review.
# The lab-review skill records the reviewed diff with scripts/review/mark-reviewed.sh.
set -euo pipefail
command="$(python3 -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("command",""))')"
case "$command" in
  *"git commit"*) ;;
  *) exit 0 ;;
esac
cd "$(git rev-parse --show-toplevel)"
current="$(git diff --cached | sha256sum | cut -d' ' -f1)"
marker="$(git rev-parse --git-dir)/lab-review.ok"
if [ -f "$marker" ] && [ "$(cat "$marker")" = "$current" ]; then
  exit 0
fi
echo "The staged changes have not been reviewed. Run the lab-review skill, fix blockers, then scripts/review/mark-reviewed.sh." >&2
exit 2
