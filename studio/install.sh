#!/bin/bash
# Makes "Faceless Studio.app" in ~/Applications. Run again if the faceless-shorts folder moves.
set -e; H="$(cd "$(dirname "$0")" && pwd)"; A="$HOME/Applications/Faceless Studio.app"; mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources"
T="$(mktemp -d)/icon.iconset"; mkdir "$T"; for s in 16 32 128 256 512; do sips -z $s $s "$H/web/icon.png" --out "$T/icon_${s}x${s}.png" >/dev/null; done; iconutil -c icns "$T" -o "$A/Contents/Resources/icon.icns"
cat > "$A/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleName</key><string>Faceless Studio</string><key>CFBundleIdentifier</key><string>local.faceless.studio</string><key>CFBundleExecutable</key><string>studio</string><key>CFBundleIconFile</key><string>icon</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>1.0</string><key>NSHighResolutionCapable</key><true/><key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict></dict></plist>
P
cat > "$A/Contents/Resources/start.sh" <<P
#!/bin/bash
export PATH=/opt/homebrew/bin:/usr/local/bin:\$PATH; U=http://127.0.0.1:4977; cd "$H" || exit 1
curl -s -o /dev/null \$U && exit 0
nohup node server.mjs > studio.log 2>&1 & for i in \$(seq 40); do curl -s -o /dev/null \$U && exit 0; sleep 0.25; done; exit 1
P
chmod +x "$A/Contents/Resources/start.sh"; swiftc -O "$H/window.swift" -o "$A/Contents/MacOS/studio"   # swiftc comes with Apple's command line tools, which Homebrew installs
plutil -lint "$A/Contents/Info.plist"; codesign --force -s - "$A"; touch "$A"; echo "Installed: $A"
