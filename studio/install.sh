#!/bin/bash
# Makes "Faceless Studio.app" in ~/Applications. Run again if the faceless-shorts folder moves.
set -e; H="$(cd "$(dirname "$0")" && pwd)"; A="$HOME/Applications/Faceless Studio.app"; mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources"
T="$(mktemp -d)/icon.iconset"; mkdir "$T"; for s in 16 32 128 256 512; do sips -z $s $s "$H/web/icon.png" --out "$T/icon_${s}x${s}.png" >/dev/null; done; iconutil -c icns "$T" -o "$A/Contents/Resources/icon.icns"
cat > "$A/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>CFBundleName</key><string>Faceless Studio</string><key>CFBundleIdentifier</key><string>local.faceless.studio</string><key>CFBundleExecutable</key><string>studio</string><key>CFBundleIconFile</key><string>icon</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>1.0</string><key>LSUIElement</key><true/></dict></plist>
P
cat > "$A/Contents/MacOS/studio" <<P
#!/bin/bash
export PATH=/opt/homebrew/bin:/usr/local/bin:\$PATH; U=http://127.0.0.1:4977; cd "$H" || exit 1
if ! curl -s -o /dev/null \$U; then nohup node server.mjs > studio.log 2>&1 & for i in \$(seq 40); do curl -s -o /dev/null \$U && break; sleep 0.25; done; fi
curl -s -o /dev/null \$U || { osascript -e 'display alert "Faceless Studio could not start" message "See studio.log in the faceless-shorts/studio folder."'; exit 1; }
if [ -d "/Applications/Google Chrome.app" ]; then open -na "Google Chrome" --args --app=\$U; else open \$U; fi
P
chmod +x "$A/Contents/MacOS/studio"; plutil -lint "$A/Contents/Info.plist"; echo "Installed: $A"
