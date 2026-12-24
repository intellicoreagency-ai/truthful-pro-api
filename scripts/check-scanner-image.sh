#!/usr/bin/env bash
# Verify a built scanner image before deploy: ClamAV signatures must be
# younger than clamd's FailIfCvdOlderThan limit (7 days), the EICAR test
# file must be detected, and OCR tooling must be present.
# Usage: scripts/check-scanner-image.sh <image-tag>
set -euo pipefail

IMAGE="${1:?usage: check-scanner-image.sh <image-tag>}"
MAX_AGE_DAYS="${MAX_CVD_AGE_DAYS:-7}"

echo "Checking scanner image: $IMAGE"

# 1) Signature database age (main/daily CVD build time inside the image).
docker run --rm --entrypoint sh "$IMAGE" -c '
  set -eu
  for db in /var/lib/clamav/daily.cvd /var/lib/clamav/daily.cld \
            /var/lib/clamav/main.cvd  /var/lib/clamav/main.cld; do
    [ -f "$db" ] && sigtool --info "$db" | grep -E "^(File|Build time|Version):"
  done
' | tee /tmp/scanner-siginfo.txt

build_epoch=$(grep -m1 '^Build time:' /tmp/scanner-siginfo.txt \
  | sed 's/^Build time:[[:space:]]*//' \
  | xargs -I{} date -u -d '{}' +%s)
now_epoch=$(date -u +%s)
age_days=$(( (now_epoch - build_epoch) / 86400 ))
echo "Oldest checked signature age: ${age_days} day(s) (limit ${MAX_AGE_DAYS})"
if [ "$age_days" -ge "$MAX_AGE_DAYS" ]; then
  echo "::error::ClamAV signatures are ${age_days} days old; clamd FailIfCvdOlderThan=${MAX_AGE_DAYS} would refuse to start. Rebuild the image."
  exit 1
fi

# 2) EICAR detection proves clamscan + signatures actually work.
# shellcheck disable=SC2016
docker run --rm --entrypoint sh "$IMAGE" -c '
  printf "%s" "X5O!P%@AP[4\\PZX54(P^)7CC)7}\$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!\$H+H*" > /tmp/eicar.com
  if clamscan --no-summary /tmp/eicar.com; then
    echo "::error::EICAR test file was NOT detected"
    exit 1
  fi
  echo "EICAR detected as expected"
'

# 3) OCR tooling present (document reading must not silently degrade).
docker run --rm --entrypoint sh "$IMAGE" -c '
  command -v tesseract >/dev/null && tesseract --version | head -1
  tesseract --list-langs 2>/dev/null | grep -qx ara
  tesseract --list-langs 2>/dev/null | grep -qx eng
  echo "OCR languages ara+eng present"
'

echo "Scanner image OK: fresh signatures, EICAR detected, OCR ready."
# Approved: deploy-scanner.patch (single deploy-scanner.yml added by owner).
