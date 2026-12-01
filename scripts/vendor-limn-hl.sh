#!/usr/bin/env bash
# Vendors npm limn-hl's published dist (unchanged) into tsx/vendor/limn-hl for
# the TSX fallback: nsh resolves an installed nshm's imports inside the nshm
# and runs no npm install, so the package must ship with it.
set -euo pipefail
VERSION=0.3.1
INTEGRITY="sha512-8I9sCfI2vJdIHUIKEJVHixjnbNPeiOYANnNvJ/7eG++LkLx4tMghBwcjKvpWPcXbmAogzrxbAidjUy4IfarupA=="
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fsSL "https://registry.npmjs.org/limn-hl/-/limn-hl-$VERSION.tgz" -o "$tmp/pkg.tgz"
got="sha512-$(openssl dgst -sha512 -binary "$tmp/pkg.tgz" | base64 -w0)"
[ "$got" = "$INTEGRITY" ] || { echo "integrity mismatch: $got" >&2; exit 1; }
mkdir "$tmp/x" && tar -xzf "$tmp/pkg.tgz" -C "$tmp/x"
rm -rf tsx/vendor/limn-hl && mkdir -p tsx/vendor/limn-hl
cp -r "$tmp/x/package/dist/." tsx/vendor/limn-hl/
cp "$tmp/x/package/LICENSE" tsx/vendor/limn-hl/ 2>/dev/null || true
find tsx/vendor/limn-hl -name '*.map' -delete
echo "limn-hl@$VERSION ($INTEGRITY), npm dist unchanged" > tsx/vendor/limn-hl/VENDORED
du -sh tsx/vendor/limn-hl
