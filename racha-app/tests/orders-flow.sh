#!/bin/sh
# Lance le serveur PHP local (SQLite), exécute le test de commandes puis vérifie le registre SQL.
set -e
cd "$(dirname "$0")/.."; D=$(mktemp -d); export RACHA_DATA=$D RASHA_MAIL_FILE=$D/mail.txt
cat > $D/router.php <<'PHP'
<?php
$p = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('#^/api(/|$)#', $p)) { require $_SERVER['DOCUMENT_ROOT'].'/api.php'; return true; }
return false;
PHP
(cd ovh/www && php -S 127.0.0.1:3101 $D/router.php >$D/php.log 2>&1 & echo $! > $D/pid)
sleep 2; BASE=http://127.0.0.1:3101 node tests/orders-flow.js | tee $D/out.txt; RC=$?
kill $(cat $D/pid) 2>/dev/null || true
DB=$(ls $D/*.db | head -1)
python3 - "$DB" "$D/out.txt" <<'PY'
import sqlite3,sys,re
db=sqlite3.connect(sys.argv[1]); q=lambda s:db.execute(s).fetchall()
ids=re.search(r'OIDS (\S+) (\S+) (\S+)',open(sys.argv[2]).read()).groups()
ck=lambda c,m:print(('OK    ' if c else 'ECHEC ')+m)
ck(q('select count(*) from orders')[0][0]==2,'orders : 2 commandes parentes (la commande refusée n\'a rien écrit)')
ck(q('select count(*) from sub_orders')[0][0]==3,'sub_orders : 3 colis (1 par boutique)')
ck(q("select unit_price_snapshot from order_items where product_id like 'pA%' limit 1")[0][0]==10000,'order_items : prix unitaire figé = 10000')
ck(q('select count(*) from commissions')[0][0]==1 and q('select reversed from commissions')[0][0]==1,'commissions : 1 seule (colis livré), annulée au retour')
ck(q("select count(*) from commissions where sub_id=?",(ids[1],))[0][0]==0 if False else q("select count(*) from commissions where sub_id='%s'"%ids[1])[0][0]==0,'aucune commission pour le colis annulé')
ck(q("select count(*) from commissions where sub_id='%s'"%ids[2])[0][0]==0,'aucune commission pour le colis en échec/retourné')
ck(q("select status from sub_orders where id='%s'"%ids[0])[0][0]=='returned','sub_orders.status synchronisé')
PY
exit $RC
