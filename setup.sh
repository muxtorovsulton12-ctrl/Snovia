#!/usr/bin/env bash
# Snovia: macOS va Linux uchun bitta buyruqli o'rnatish
set -e
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Avval Node.js 20+ o'rnating: https://nodejs.org"; exit 1; }
npm install
npm run dist
case "$(uname)" in
  Darwin)
    APP=$(ls -d dist/mac*/Snovia.app | head -1)
    rm -rf /Applications/Snovia.app
    cp -R "$APP" /Applications/
    xattr -cr /Applications/Snovia.app
    open /Applications/Snovia.app
    echo "Snovia /Applications ichiga o'rnatildi va ishga tushdi." ;;
  Linux)
    F=$(ls dist/*.AppImage | head -1)
    chmod +x "$F"; mkdir -p ~/.local/bin; cp "$F" ~/.local/bin/snovia
    nohup ~/.local/bin/snovia >/dev/null 2>&1 &
    echo "O'rnatildi. Keyin ishga tushirish: snovia" ;;
esac
