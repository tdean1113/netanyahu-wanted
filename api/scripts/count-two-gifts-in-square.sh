#!/usr/bin/env bash
# Take 2 medals out of Square IN_STOCK (gifts) so shop tally is 28 of 1000.
# Does not print secrets.
set -euo pipefail

TOKEN="$(gcloud secrets versions access latest --secret=SQUARE_ACCESS_TOKEN)"
LOC="$(gcloud secrets versions access latest --secret=SQUARE_LOCATION_ID)"
VAR="$(gcloud secrets versions access latest --secret=SQUARE_MEDAL_VARIATION_ID)"
WHEN="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
KEY="$(python3 -c 'import uuid; print(uuid.uuid4())')"

body="$(python3 - "$KEY" "$VAR" "$LOC" "$WHEN" <<'PY'
import json, sys
key, var, loc, when = sys.argv[1:5]
print(json.dumps({
  "idempotency_key": key,
  "changes": [{
    "type": "ADJUSTMENT",
    "adjustment": {
      "from_state": "IN_STOCK",
      "to_state": "WASTE",
      "catalog_object_id": var,
      "location_id": loc,
      "quantity": "2",
      "occurred_at": when,
    },
  }],
}))
PY
)"

echo "Adjusting Square stock: IN_STOCK minus 2 (gifts)…"
resp="$(curl -sS https://connect.squareup.com/v2/inventory/changes/batch-create \
  -H "Authorization: Bearer ${TOKEN}" \
  -H "Square-Version: 2025-10-16" \
  -H "Content-Type: application/json" \
  -d "${body}")"
unset TOKEN

RESP="$resp" python3 - <<'PY'
import json, os, sys
raw = os.environ.get("RESP", "")
try:
    data = json.loads(raw)
except json.JSONDecodeError:
    print(raw)
    sys.exit(1)
if data.get("errors"):
    print(json.dumps(data["errors"], indent=2))
    sys.exit(1)
for count in data.get("counts") or []:
    if count.get("state") == "IN_STOCK":
        q = int(float(count.get("quantity") or 0))
        print(f"Square IN_STOCK now {q} (allocated {1000 - q} of 1000)")
        break
else:
    print(json.dumps(data, indent=2)[:2000])
PY
