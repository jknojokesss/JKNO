#!/bin/sh
# Jerky Munch connector tests. No network, no real data. `npm run test:jerky-connector`
set -e
cd "$(dirname "$0")/../.."
export NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co SUPABASE_SERVICE_ROLE_KEY=test-main JERKY_SUPABASE_SERVICE_ROLE_KEY=test-jerky
export JERKY_CONNECTOR_SECRET=test-secret-0123456789abcdef0123456789abcdef
OUT=node_modules/.cache/jerky-connector-tests; rm -rf $OUT; mkdir -p $OUT
for t in jerkyVisit jerkyChecks jerkyInvoices jerkyInvoiceSend jerkyQboInvoices jerkyUndo jerkyReminder jerkyOAuth botBooks botDoor; do
  [ -f tests/unit/$t.test.mjs ] || continue
  npx esbuild tests/unit/$t.test.mjs --bundle --packages=external --platform=node --format=esm --outfile=$OUT/$t.mjs --log-level=error
  node $OUT/$t.mjs
done
node tests/unit/waTexting.mjs
echo "ALL JERKY CONNECTOR TESTS PASSED"
