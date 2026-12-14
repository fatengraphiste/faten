#!/bin/bash
# Copie l'application (www/) dans server/public/app
cd "$(dirname "$0")/.." && cp www/index.html www/sw.js www/manifest.webmanifest www/icon-*.png server/public/app/ && echo OK
