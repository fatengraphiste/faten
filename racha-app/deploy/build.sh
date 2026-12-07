#!/usr/bin/env bash
# Régénère app.racha.tn à partir de ../www (l'application). racha.tn est déjà prêt dans ce dossier.
set -e
cd "$(dirname "$0")"
rm -rf app.racha.tn/*.html app.racha.tn/*.png app.racha.tn/*.js app.racha.tn/*.webmanifest
cp ../www/index.html ../www/sw.js ../www/manifest.webmanifest ../www/icon-*.png app.racha.tn/
echo "OK : app.racha.tn mis à jour depuis www/"
