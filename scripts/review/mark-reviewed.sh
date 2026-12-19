#!/usr/bin/env bash
# Records that the currently staged diff passed lab-review (used by require-review.sh).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
git diff --cached | sha256sum | cut -d' ' -f1 > "$(git rev-parse --git-dir)/lab-review.ok"
echo "Staged diff marked as reviewed."
