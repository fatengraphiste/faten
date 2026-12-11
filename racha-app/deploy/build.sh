#!/bin/bash
# Régénère deploy/site/app à partir de ../www (l'application vendeur/livreur).
cd "$(dirname "$0")" && cp ../www/index.html ../www/sw.js ../www/manifest.webmanifest ../www/icon-*.png site/app/ && echo "OK : site/app mis à jour depuis www/"
