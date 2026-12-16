#!/bin/sh
# One optional pre-ship check for dashboard-app (not a git hook):
#   1. pytest tests/
#   2. a secret scan of dashboard-app files git tracks or would track
#   3. 390 and 1280 screenshots of each named tab (default: today)
#
#   sh dashboard-app/scripts/check.sh [tab ...]      e.g.  sh dashboard-app/scripts/check.sh career money
#
# Runs every step, prints a summary, exits 1 if any step failed. Screenshots need the
# always-on server on 127.0.0.1:8000 (see screenshot.sh) and land in runs/shots/.
# A line that must keep a key-shaped fake (a test fixture) ends with "secret-scan: ignore".
set -u

app="$(cd "$(dirname "$0")/.." && pwd)"
cd "$app" || exit 2
failed=""

echo "== pytest"
venv/bin/python -m pytest tests/ -q || failed="$failed pytest"

echo "== secret scan"
# shortcut: regexes for the keys this workspace uses (OpenRouter, Anthropic, OpenAI, GitHub,
# AWS, PEM private keys, long quoted *_KEY/TOKEN/SECRET values); swap in gitleaks if it is installed later.
# .agents/ holds vendored third-party skills (example configs), so it is not scanned.
pattern='sk-or-v1-[A-Za-z0-9]{16,}|sk-ant-[A-Za-z0-9_-]{16,}|sk-(proj-)?[A-Za-z0-9]{32,}|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(KEY|TOKEN|SECRET)[A-Z_]*["'\'']?[[:space:]]*[:=][[:space:]]*["'\''][A-Za-z0-9_./+-]{24,}["'\'']'
hits="$(git ls-files -co --exclude-standard -- . ':!.agents/' | while IFS= read -r f; do
	[ -f "$f" ] || continue
	grep -IEn "$pattern" "$f" 2>/dev/null | grep -v 'secret-scan: ignore' | sed "s|^|$f:|" | cut -c1-160
done)"
if [ -n "$hits" ]; then
	echo "$hits" | sed -E 's/(sk-[A-Za-z0-9-]{6})[A-Za-z0-9_-]+/\1…/g; s/(AKIA[0-9A-Z]{4})[0-9A-Z]+/\1…/g'
	failed="$failed secret-scan"
else
	echo "no key-shaped strings found"
fi

echo "== screenshots"
[ $# -gt 0 ] || set -- today
for tab in "$@"; do
	for width in 390 1280; do
		sh scripts/screenshot.sh "$tab" "$width" || failed="$failed shot:$tab-$width"
	done
done

if [ -n "$failed" ]; then
	echo "== FAILED:$failed"
	exit 1
fi
echo "== all checks passed; look at the screenshots before shipping"
