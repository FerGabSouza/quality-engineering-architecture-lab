#!/usr/bin/env bash
# Downloads the Sauce Labs "My Demo App" (React Native) Android build used by the device tests.
set -euo pipefail
VERSION="${DEMO_APP_VERSION:-1.3.0}"
BUILD="${DEMO_APP_BUILD:-244}"
TARGET="$(dirname "$0")/../apps/my-demo-app.apk"
URL="https://github.com/saucelabs/my-demo-app-rn/releases/download/v${VERSION}/Android-MyDemoAppRN.${VERSION}.build-${BUILD}.apk"
mkdir -p "$(dirname "$TARGET")"
curl -fsSL "$URL" -o "$TARGET"
echo "Downloaded $URL -> $TARGET"
