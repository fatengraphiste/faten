#!/bin/sh
# 2 mois gratuits puis 1,750 DT, pause si impayé (serveur PHP local, SQLite)
cd "$(dirname "$0")/.."; D=$(mktemp -d); export RACHA_DATA=$D RASHA_MAIL_FILE=$D/mail.txt
printf '<?php\n$p=parse_url($_SERVER["REQUEST_URI"],PHP_URL_PATH);if(preg_match("#^/api(/|$)#",$p)){require $_SERVER["DOCUMENT_ROOT"]."/api.php";return true;}return false;' > $D/router.php
(cd ovh/www && php -S 127.0.0.1:3104 $D/router.php >$D/php.log 2>&1 & echo $! > $D/pid); sleep 2
BASE=http://127.0.0.1:3104 DB=$(ls $D/*.db 2>/dev/null | head -1) node -e "0" ; curl -s 127.0.0.1:3104/api/site >/dev/null
BASE=http://127.0.0.1:3104 DB=$(ls $D/*.db | head -1) node tests/commission-flow.js; RC=$?
kill $(cat $D/pid) 2>/dev/null; exit $RC
