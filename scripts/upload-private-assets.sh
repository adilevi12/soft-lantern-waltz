#!/bin/zsh

set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <firebase-project-id>"
  exit 1
fi

PROJECT_ID="$1"
BUCKET="gs://${PROJECT_ID}.firebasestorage.app"
ROOT="/Users/adi.levi/Documents/wedding"

gcloud storage cp "${ROOT}/assets/greeting.mp3" "${BUCKET}/private/audio/greeting.mp3"
gcloud storage cp "${ROOT}/assets/greeting.m4a" "${BUCKET}/private/audio/greeting.m4a"
gcloud storage cp "${ROOT}/assets/us-placeholder.svg" "${BUCKET}/private/images/cover.svg"
gcloud storage buckets update "${BUCKET}" --cors-file="${ROOT}/cors.json"

echo "Uploaded private assets to ${BUCKET}"
