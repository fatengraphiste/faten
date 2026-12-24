#!/bin/sh
# Prépare ovh/www/ : site + application + admin (server/public) + api.php + .htaccess
set -e
cd "$(dirname "$0")"
python3 - <<'PY'
import shutil, os
here=os.getcwd(); out=os.path.join(here,'www')
if os.path.isdir(out): shutil.rmtree(out)
shutil.copytree(os.path.join(here,'..','server','public'), out)
shutil.copy('api.php', os.path.join(out,'api.php'))
shutil.copy('htaccess', os.path.join(out,'.htaccess'))
shutil.copy('htaccess-admin', os.path.join(out,'connexion-admin','.htaccess'))
PY
echo "www/ prêt : $(du -sh www | cut -f1)"
