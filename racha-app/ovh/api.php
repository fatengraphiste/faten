<?php
/* Racha رشّة — API en PHP + SQLite pour hébergement mutualisé (OVH, etc.).
   Même comportement que server/server.js. Aucune dépendance : PHP 7.4+ avec PDO SQLite. */
error_reporting(E_ALL);
ini_set('display_errors', '0');
mb_internal_encoding('UTF-8');

const TRIAL_DAYS = 60;
$PLANS = [
  'gratuit'   => ['prod' => 10,  'orders' => 10,  'regions' => null],
  'essence'   => ['prod' => 15,  'orders' => 50,  'regions' => [0, 1, 2, 3, 4]],
  'sillage'   => ['prod' => 40,  'orders' => 200, 'regions' => null],
  'signature' => ['prod' => 100, 'orders' => 600, 'regions' => null],
];

/* ---------- réponse / sécurité ---------- */
function secHeaders() {
  header('X-Content-Type-Options: nosniff');
  header('Referrer-Policy: strict-origin-when-cross-origin');
  header('X-Frame-Options: DENY');
  header("Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https://*.googleusercontent.com; connect-src 'self' https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/; frame-ancestors 'none'");
}
function J($v) { return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PARTIAL_OUTPUT_ON_ERROR); }
function send($code, $obj) {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  secHeaders();
  echo J($obj);
  exit;
}
function isHttps() {
  return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || stripos($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '', 'https') !== false;
}
function clientIp() {
  $x = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '';
  if ($x !== '') { $p = array_map('trim', explode(',', $x)); return substr(end($p), 0, 60); }
  return substr($_SERVER['REMOTE_ADDR'] ?? '', 0, 60);
}

/* ---------- journal d'erreurs (racha-data/erreurs.log) ---------- */
function errLog($msg) {
  global $DATA;
  if (!isset($DATA)) return;
  @file_put_contents($DATA . '/erreurs.log', date('Y-m-d H:i:s') . ' ' . ($_SERVER['REQUEST_METHOD'] ?? '') . ' ' . ($_SERVER['REQUEST_URI'] ?? '') . ' | ' . $msg . "\n", FILE_APPEND);
}
set_exception_handler(function ($e) { errLog(get_class($e) . ': ' . $e->getMessage() . ' @' . basename($e->getFile()) . ':' . $e->getLine()); if (!headers_sent()) send(500, ['error' => 'server']); });
register_shutdown_function(function () { $e = error_get_last(); if ($e && in_array($e['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) { errLog('FATAL ' . $e['message'] . ' @' . basename($e['file']) . ':' . $e['line']); if (!headers_sent()) { http_response_code(500); header('Content-Type: application/json'); echo '{"error":"server"}'; } } });

/* ---------- base de données ---------- */
$DATA = getenv('RACHA_DATA') ?: dirname(__DIR__) . '/racha-data';
if (!is_dir($DATA) && !@mkdir($DATA, 0700, true)) {
  $DATA = __DIR__ . '/data';
  @mkdir($DATA, 0700, true);
}
if (strpos(realpath($DATA) ?: $DATA, realpath(__DIR__) ?: __DIR__) === 0 && !is_file($DATA . '/.htaccess')) {
  @file_put_contents($DATA . '/.htaccess', "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nDeny from all\n</IfModule>\n");
  @file_put_contents($DATA . '/index.html', '');
}
$MYSQL = null;
if (is_file($DATA . '/config.php')) { $cfg = include $DATA . '/config.php'; if (is_array($cfg) && !empty($cfg['name'])) $MYSQL = $cfg; }
elseif (getenv('RASHA_DB_NAME')) $MYSQL = ['host' => getenv('RASHA_DB_HOST') ?: 'localhost', 'name' => getenv('RASHA_DB_NAME'), 'user' => getenv('RASHA_DB_USER'), 'pass' => getenv('RASHA_DB_PASS')];
try {
  if ($MYSQL) {
    $db = new PDO('mysql:host=' . ($MYSQL['host'] ?? 'localhost') . (isset($MYSQL['port']) ? ';port=' . $MYSQL['port'] : '') . ';dbname=' . $MYSQL['name'] . ';charset=utf8mb4', $MYSQL['user'] ?? '', $MYSQL['pass'] ?? '');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $db->exec("SET NAMES utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS kv(k VARCHAR(60) PRIMARY KEY, v LONGTEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS accounts(id INT AUTO_INCREMENT PRIMARY KEY, role VARCHAR(10) NOT NULL, email VARCHAR(190) NOT NULL UNIQUE, phone VARCHAR(20) NOT NULL UNIQUE, name VARCHAR(190), salt VARCHAR(64) NOT NULL DEFAULT '', hash VARCHAR(255) NOT NULL, status VARCHAR(20) NOT NULL DEFAULT 'pending', ref VARCHAR(60), plan VARCHAR(30) DEFAULT 'gratuit', period VARCHAR(20) DEFAULT 'month', extra LONGTEXT NOT NULL, created BIGINT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS clients(id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(190) NOT NULL, phone VARCHAR(20) NOT NULL UNIQUE, email VARCHAR(190) UNIQUE, salt VARCHAR(64) NOT NULL DEFAULT '', hash VARCHAR(255) NOT NULL, created BIGINT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS admins(id INT PRIMARY KEY, email VARCHAR(190) NOT NULL, salt VARCHAR(64) NOT NULL DEFAULT '', hash VARCHAR(255) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS sessions(th VARCHAR(64) PRIMARY KEY, kind VARCHAR(10) NOT NULL, uid INT NOT NULL, exp BIGINT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS contenu_site(cle VARCHAR(120) NOT NULL, langue VARCHAR(8) NOT NULL, valeur TEXT NOT NULL, PRIMARY KEY(cle, langue)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS journal(id INT AUTO_INCREMENT PRIMARY KEY, at BIGINT NOT NULL, who VARCHAR(190), action VARCHAR(120), detail TEXT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS rl(k VARCHAR(120) NOT NULL, t BIGINT NOT NULL, INDEX rl_k (k)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS paiements(ref VARCHAR(60) PRIMARY KEY, provider VARCHAR(20) NOT NULL, pid VARCHAR(120) NOT NULL DEFAULT '', amount BIGINT NOT NULL, status VARCHAR(16) NOT NULL, note VARCHAR(80) NOT NULL DEFAULT '', oid VARCHAR(40) NOT NULL DEFAULT '', payload MEDIUMTEXT NOT NULL, created BIGINT NOT NULL, mockpaid TINYINT NOT NULL DEFAULT 0) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS avis(k VARCHAR(80) PRIMARY KEY, pid VARCHAR(40) NOT NULL, shop VARCHAR(40) NOT NULL, rating TINYINT NOT NULL, txt VARCHAR(500) NOT NULL DEFAULT '', who VARCHAR(40) NOT NULL DEFAULT '', status VARCHAR(8) NOT NULL DEFAULT 'ok', created BIGINT NOT NULL, KEY avis_pid(pid)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS wa_queue(id BIGINT AUTO_INCREMENT PRIMARY KEY, phone VARCHAR(20) NOT NULL, tpl VARCHAR(60) NOT NULL, params VARCHAR(500) NOT NULL, ref VARCHAR(40) NOT NULL DEFAULT '', status VARCHAR(8) NOT NULL DEFAULT 'pending', tries INT NOT NULL DEFAULT 0, err VARCHAR(200) NOT NULL DEFAULT '', created BIGINT NOT NULL, KEY wa_st(status)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("CREATE TABLE IF NOT EXISTS pages(slug VARCHAR(80) PRIMARY KEY, title VARCHAR(190) NOT NULL, blocks LONGTEXT NOT NULL, published TINYINT NOT NULL DEFAULT 0, updated BIGINT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->exec("INSERT IGNORE INTO kv(k,v) VALUES('G','{}')");
  } else {
  $db = new PDO('sqlite:' . $DATA . '/racha.db');
  $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
  $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
  $db->exec('PRAGMA busy_timeout=8000');
  if ((int)$db->query('PRAGMA user_version')->fetchColumn() < 1) {
    $db->exec("CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS accounts(id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL CHECK(role IN('vendeur','livreur')),
  email TEXT NOT NULL UNIQUE, phone TEXT NOT NULL UNIQUE, name TEXT, salt TEXT NOT NULL DEFAULT '', hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', ref TEXT, plan TEXT DEFAULT 'gratuit', period TEXT DEFAULT 'month', extra TEXT NOT NULL DEFAULT '{}', created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS clients(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, email TEXT UNIQUE, salt TEXT NOT NULL DEFAULT '', hash TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS admins(id INTEGER PRIMARY KEY, email TEXT NOT NULL, salt TEXT NOT NULL DEFAULT '', hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(th TEXT PRIMARY KEY, kind TEXT NOT NULL, uid INTEGER NOT NULL, exp INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS contenu_site(cle TEXT NOT NULL, langue TEXT NOT NULL, valeur TEXT NOT NULL DEFAULT '', PRIMARY KEY(cle, langue));
CREATE TABLE IF NOT EXISTS journal(id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, who TEXT, action TEXT, detail TEXT);
CREATE TABLE IF NOT EXISTS rl(k TEXT NOT NULL, t INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS rl_k ON rl(k);
PRAGMA user_version=1;");
  }
  $db->exec("CREATE TABLE IF NOT EXISTS paiements(ref TEXT PRIMARY KEY, provider TEXT NOT NULL, pid TEXT NOT NULL DEFAULT '', amount INTEGER NOT NULL, status TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', oid TEXT NOT NULL DEFAULT '', payload TEXT NOT NULL, created INTEGER NOT NULL, mockpaid INTEGER NOT NULL DEFAULT 0)");
  $db->exec("CREATE TABLE IF NOT EXISTS avis(k TEXT PRIMARY KEY, pid TEXT NOT NULL, shop TEXT NOT NULL, rating INTEGER NOT NULL, txt TEXT NOT NULL DEFAULT '', who TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'ok', created INTEGER NOT NULL)");
  $db->exec("CREATE TABLE IF NOT EXISTS wa_queue(id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT NOT NULL, tpl TEXT NOT NULL, params TEXT NOT NULL, ref TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pending', tries INTEGER NOT NULL DEFAULT 0, err TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL)");
  $db->exec("CREATE TABLE IF NOT EXISTS pages(slug TEXT PRIMARY KEY, title TEXT NOT NULL, blocks TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL)");
  }
  /* registre relationnel : orders (parent) > sub_orders (1 par boutique) > order_items (prix figé), commissions, mouvements de stock */
  { $S = $MYSQL ? 'VARCHAR(60)' : 'TEXT'; $I = $MYSQL ? 'BIGINT' : 'INTEGER'; $AI = $MYSQL ? 'BIGINT AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT'; $T = $MYSQL ? 'VARCHAR(255)' : 'TEXT'; $ENG = $MYSQL ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : '';
    $db->exec("CREATE TABLE IF NOT EXISTS orders(id $S PRIMARY KEY, buyer_name $T NOT NULL, buyer_phone $S NOT NULL, gov $I NOT NULL, address $T NOT NULL, cid $I NULL, total $I NOT NULL, disc $I NOT NULL DEFAULT 0, pay $S NOT NULL, created $I NOT NULL)$ENG");
    $db->exec("CREATE TABLE IF NOT EXISTS sub_orders(id $S PRIMARY KEY, order_id $S NOT NULL, shop_id $S NOT NULL, driver_id $S NULL, status $S NOT NULL, fee $I NOT NULL, subtotal $I NOT NULL, created $I NOT NULL, updated $I NOT NULL, delivered_at $I NULL" . ($MYSQL ? ', INDEX so_order (order_id), INDEX so_shop (shop_id)' : '') . ")$ENG");
    $db->exec("CREATE TABLE IF NOT EXISTS order_items(id $AI, sub_id $S NOT NULL, product_id $S NOT NULL, name $T NOT NULL, qty $I NOT NULL, unit_price_snapshot $I NOT NULL, line_total $I NOT NULL" . ($MYSQL ? ', INDEX oi_sub (sub_id)' : '') . ")$ENG");
    $db->exec("CREATE TABLE IF NOT EXISTS commissions(sub_id $S PRIMARY KEY, shop_id $S NOT NULL, amount $I NOT NULL, at $I NOT NULL, reversed $I NOT NULL DEFAULT 0)$ENG");
    $db->exec("CREATE TABLE IF NOT EXISTS stock_movements(id $AI, product_id $S NOT NULL, sub_id $S NOT NULL, delta $I NOT NULL, reason $S NOT NULL, at $I NOT NULL)$ENG");
    foreach (['paid' => "$I NOT NULL DEFAULT 0", 'paid_at' => "$I NULL"] as $col => $def) { try { $db->exec("ALTER TABLE commissions ADD COLUMN $col $def"); } catch (Throwable $e0) { /* déjà présente */ } }
    if (!$MYSQL) { $db->exec('CREATE INDEX IF NOT EXISTS so_order ON sub_orders(order_id)'); $db->exec('CREATE INDEX IF NOT EXISTS so_shop ON sub_orders(shop_id)'); $db->exec('CREATE INDEX IF NOT EXISTS oi_sub ON order_items(sub_id)'); }
  }
} catch (Throwable $e) {
  errLog('db: ' . $e->getMessage());
  send(500, ['error' => 'db']);
}
function q($sql, $p = []) {
  global $db, $MYSQL;
  if ($MYSQL) $sql = preg_replace('/ON CONFLICT\([^)]*\) DO UPDATE SET (\w+)=excluded\.\w+/', 'ON DUPLICATE KEY UPDATE $1=VALUES($1)', $sql);
  $s = $db->prepare($sql); $s->execute($p); return $s;
}
function row($sql, $p = []) { $r = q($sql, $p)->fetch(); return $r === false ? null : $r; }
function rows($sql, $p = []) { return q($sql, $p)->fetchAll(); }
function nowms() { return (int)floor(microtime(true) * 1000); }

/* ---------- état partagé G (boutiques, produits, livreurs, colis…) ---------- */
function emptyG() { return ['seq' => 100, 'shops' => [], 'products' => [], 'drivers' => [], 'partners' => [], 'subs' => [], 'notes' => [], 'subpay' => []]; }
function loadG($lock = false) { global $MYSQL; $r = row('SELECT v FROM kv WHERE k=?' . ($lock && $MYSQL ? ' FOR UPDATE' : ''), ['G']); $g = $r ? json_decode($r['v'], true) : null; return is_array($g) ? array_merge(emptyG(), $g) : emptyG(); }
function saveG() { global $G; q('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', ['G', J($G)]); }
/* exécute $fn avec G chargé sous verrou d'écriture, puis enregistre */
function withG($fn) {
  global $db, $G;
  global $MYSQL;
  $db->exec($MYSQL ? 'START TRANSACTION' : 'BEGIN IMMEDIATE');
  try { $G = loadG(true); $r = $fn(); saveG(); $db->exec('COMMIT'); return $r; }
  catch (Throwable $e) { if ($db->inTransaction()) $db->exec('ROLLBACK'); throw $e; }
}
function logj($who, $action, $detail = '') { q('INSERT INTO journal(at,who,action,detail) VALUES(?,?,?,?)', [nowms(), $who, $action, mb_substr((string)$detail, 0, 300)]); }
function nid($p) { global $G; $G['seq']++; return $p . $G['seq']; }

/* ---------- registre des commandes (écrit dans la MÊME transaction que le stock : voir withG) ---------- */
const RASHA_COMMISSION = 1750; /* millimes par colis livré */
const RASHA_FREE_DAYS = 60;    /* 2 mois gratuits à partir de l'activation de la boutique */
const RASHA_PAUSE_DAYS = 7;    /* après la période gratuite : boutique mise en pause si une commission reste impayée plus de 7 jours */
function shopFree(&$sh) { if (empty($sh['freeUntil'])) $sh['freeUntil'] = nowms() + RASHA_FREE_DAYS * 864e5; return (int)$sh['freeUntil']; }
function billingCheck(&$sh) {
  if (nowms() < shopFree($sh) || empty($sh['active'])) return;
  $r = row('SELECT COUNT(*) n FROM commissions WHERE shop_id=? AND paid=0 AND reversed=0 AND amount>0 AND at<?', [$sh['id'], nowms() - RASHA_PAUSE_DAYS * 864e5]);
  if ($r && (int)$r['n'] > 0) { $sh['active'] = false; $sh['paused'] = 'billing'; noteTo('shop:' . $sh['id'], 'n_paused', $sh['id']); logj('system', 'pause_billing', $sh['id']); }
}
$SUB_T = ['new' => ['accepted', 'refused', 'cancelled'], 'accepted' => ['preparing', 'ready', 'delivered', 'failed', 'cancelled'], 'preparing' => ['ready', 'delivered', 'failed', 'cancelled'],
  'ready' => ['delivered', 'failed', 'cancelled'], 'delivered' => ['returned'], 'failed' => ['returned'], 'cancelled' => [], 'refused' => [], 'returned' => []];
function ledgerOrder($x, $pay) {
  $tot = 0; foreach ($x['made'] as $mm) { $tot += $mm['fee']; foreach ($mm['items'] as $it) $tot += $it['price'] * $it['qty']; }
  $b = $x['made'][0]['buyer']; $now = nowms();
  q('INSERT INTO orders(id,buyer_name,buyer_phone,gov,address,cid,total,disc,pay,created) VALUES(?,?,?,?,?,?,?,?,?,?)', [$x['oid'], $b['name'], $b['phone'], (int)$b['gov'], $b['address'], $b['cid'] ?: null, $tot, (int)($x['disc'] ?? 0), $pay, $now]);
  foreach ($x['made'] as $mm) {
    $sub = 0; foreach ($mm['items'] as $it) $sub += $it['price'] * $it['qty'];
    q('INSERT INTO sub_orders(id,order_id,shop_id,driver_id,status,fee,subtotal,created,updated) VALUES(?,?,?,?,?,?,?,?,?)', [$mm['id'], $x['oid'], $mm['shop'], $mm['driver'] ?? null, 'new', (int)$mm['fee'], $sub, $now, $now]);
    foreach ($mm['items'] as $it) {
      q('INSERT INTO order_items(sub_id,product_id,name,qty,unit_price_snapshot,line_total) VALUES(?,?,?,?,?,?)', [$mm['id'], $it['pid'], $it['name'], (int)$it['qty'], (int)$it['price'], (int)$it['price'] * (int)$it['qty']]);
      if ($it['pid'] !== '_promo') q('INSERT INTO stock_movements(product_id,sub_id,delta,reason,at) VALUES(?,?,?,?,?)', [$it['pid'], $mm['id'], -(int)$it['qty'], 'order', $now]);
    }
  }
}
function restockSub(&$c, $why) {
  global $G; if (!empty($c['restocked'])) return;
  foreach ($c['items'] as $it) {
    if (($it['pid'] ?? '') === '_promo') continue;
    $pi = idx($G['products'], 'id', $it['pid']);
    if ($pi >= 0) { $G['products'][$pi]['stock'] += (int)$it['qty']; q('INSERT INTO stock_movements(product_id,sub_id,delta,reason,at) VALUES(?,?,?,?,?)', [$it['pid'], $c['id'], (int)$it['qty'], $why, nowms()]); }
  }
  $c['restocked'] = nowms();
}
/* machine d'états d'un colis. Retourne null si OK, sinon 'closed'. La commission n'existe QU'AU passage à « delivered ». */
function subTransition(&$c, $new, $restock = true) {
  global $SUB_T, $G;
  $was = $c['status'] ?? 'new'; if ($was === $new) return null;
  if (!in_array($new, $SUB_T[$was] ?? [], true)) return 'closed';
  if (inList(['cancelled', 'refused'], $new)) restockSub($c, 'cancel');
  if ($new === 'returned' && $restock) restockSub($c, 'return');
  $c['status'] = $new; $c['ts'] = is_array($c['ts'] ?? null) ? $c['ts'] : []; $c['ts'][$new] = nowms();
  $now = nowms(); $dl = null;
  if ($new === 'delivered') {
    $c['mission'] = 'delivered'; $c['deliveredAt'] = $now; $dl = $now;
    $si = idx($G['shops'], 'id', $c['shop']); $amt = ($si >= 0 && $now < shopFree($G['shops'][$si])) ? 0 : RASHA_COMMISSION; $c['comm'] = $amt;
    if (!row('SELECT 1 FROM commissions WHERE sub_id=?', [$c['id']])) q('INSERT INTO commissions(sub_id,shop_id,amount,at,reversed,paid,paid_at) VALUES(?,?,?,?,0,?,?)', [$c['id'], $c['shop'], $amt, $now, $amt === 0 ? 1 : 0, $amt === 0 ? $now : null]);
  }
  if ($new === 'returned' && $was === 'delivered') q('UPDATE commissions SET reversed=1 WHERE sub_id=?', [$c['id']]);
  q('UPDATE sub_orders SET status=?, updated=?, delivered_at=COALESCE(?, delivered_at) WHERE id=?', [$new, $now, $dl, $c['id']]);
  return null;
}

/* ---------- utilitaires ---------- */
function str($v, $n = 120) { if ($v === null) return ''; if (is_bool($v)) $v = $v ? 'true' : 'false'; elseif (is_array($v)) $v = ''; else $v = (string)$v; return mb_substr($v, 0, $n); }
function num($v, $d = 0) { if (is_bool($v)) return (int)$v; return (is_int($v) || is_float($v) || (is_string($v) && is_numeric($v))) ? $v + 0 : $d; }
function rnd0($x) { return (int)floor($x + 0.5); }
function g($a, $k, $d = null) { return (is_array($a) && array_key_exists($k, $a)) ? $a[$k] : $d; }
function okPw($p, $min = 8) { return is_string($p) && mb_strlen($p) >= $min && mb_strlen($p) <= 200 && preg_match('/[a-zA-Z]/', $p) && preg_match('/\d/', $p); }
function okEmail($e) { return is_string($e) && strlen($e) < 120 && preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]{2,}\z/', $e); }
function okPhone($p) { return is_string($p) && preg_match('/^\d{8}\z/', $p); }
function okImg($u) {
  if (!is_string($u) || strlen($u) >= 900000) return false;
  if (!preg_match('#^data:image/(png|jpe?g|webp|svg\+xml);base64,#', $u, $m)) return false;
  $rest = substr($u, strlen($m[0]));
  return $rest !== '' && strspn($rest, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=') === strlen($rest);
}
function monthOf($t) { return gmdate('Y-m', (int)floor($t / 1000)); }
function pwPrep($pw) { return base64_encode(hash('sha256', (string)$pw, true)); }
function hashPw($pw) { return password_hash(pwPrep($pw), PASSWORD_DEFAULT); }
function verifyPw($pw, $h) { return is_string($h) && password_verify(pwPrep($pw), $h); }
function rate($key, $max = 8, $win = 900000) {
  $n = nowms();
  q('DELETE FROM rl WHERE t<?', [$n - 3600000 * 2]);
  $c = (int)q('SELECT COUNT(*) FROM rl WHERE k=? AND t>?', [$key, $n - $win])->fetchColumn();
  if ($c >= $max) return false;
  q('INSERT INTO rl(k,t) VALUES(?,?)', [$key, $n]);
  return true;
}
function cname($kind) { return $kind === 'adm' ? 'racha_adm' : ($kind === 'cli' ? 'racha_cli' : 'racha_s'); }
function setCk($name, $val, $exp) { setcookie($name, $val, ['expires' => $exp, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => isHttps()]); }
function newSession($kind, $uid) {
  $tok = bin2hex(random_bytes(32));
  q('DELETE FROM sessions WHERE exp<?', [nowms()]);
  q('INSERT INTO sessions VALUES(?,?,?,?)', [hash('sha256', $tok), $kind, $uid, nowms() + 14 * 86400000]);
  setCk(cname($kind), $tok, time() + 14 * 86400);
}
function who($kind) {
  $tok = $_COOKIE[cname($kind)] ?? '';
  if (!is_string($tok) || $tok === '') return null;
  $s = row('SELECT * FROM sessions WHERE th=? AND kind=? AND exp>?', [hash('sha256', $tok), $kind, nowms()]);
  return $s ? ['s' => $s, 'tok' => $tok] : null;
}
function endSession($kind) {
  $w = who($kind); if ($w) q('DELETE FROM sessions WHERE th=?', [$w['s']['th']]);
  setCk(cname($kind), '', time() - 3600);
}
function body() {
  $raw = file_get_contents('php://input');
  if (strlen($raw) > 8000000) send(413, ['error' => 'big']);
  if ($raw === '' || $raw === false) return [];
  $j = json_decode($raw, true);
  if (!is_array($j)) send(400, ['error' => 'json']);
  return $j;
}
function idx(&$arr, $key, $val) { foreach ($arr as $i => $e) if (isset($e[$key]) && $e[$key] === $val) return $i; return -1; }
function inList($arr, $v) { return in_array($v, $arr, true); }

/* ---------- vues ---------- */
function pubDriver($d) { $o = []; foreach (['id', 'name', 'zones', 'pickup', 'delivery', 'available', 'days', 'active', 'ready', 'own'] as $k) $o[$k] = $d[$k] ?? null; return $o; }
function pubShop($s) { return ['id' => $s['id'], 'name' => $s['name'], 'gov' => $s['gov'] ?? 0, 'plan' => $s['plan'] ?? 'gratuit', 'active' => $s['active'] ?? false, 'about' => $s['about'] ?? '', 'logo' => $s['logo'] ?? null]; }
function ownerIds($a) {
  global $G;
  if ($a['role'] === 'vendeur') { $ds = []; foreach ($G['drivers'] as $d) if (($d['own'] ?? null) === $a['ref']) $ds[] = $d['id']; return ['shop' => $a['ref'], 'drivers' => $ds]; }
  return ['shop' => null, 'drivers' => [$a['ref']]];
}
function viewFor($a) {
  global $G;
  $x = json_decode($a['extra'] ?: '{}', true) ?: [];
  $o = ownerIds($a);
  $mine = function ($s) use ($o) { return ($o['shop'] && ($s['shop'] ?? null) === $o['shop']) || inList($o['drivers'], $s['driver'] ?? null); };
  $shopsV = [];
  foreach ($G['shops'] as $s) if (!empty($s['active']) || $s['id'] === $o['shop']) $shopsV[] = $s['id'] === $o['shop'] ? $s : pubShop($s);
  $drvV = [];
  foreach ($G['drivers'] as $d) if (!empty($d['active']) || inList($o['drivers'], $d['id'])) $drvV[] = inList($o['drivers'], $d['id']) ? $d : pubDriver($d);
  $acct = ['vendeur' => ['status' => 'none', 'plan' => 'gratuit', 'period' => 'month', 'shop' => null], 'livreur' => ['status' => 'none', 'driver' => null]];
  $acct[$a['role']] = $a['role'] === 'vendeur'
    ? ['status' => $a['status'], 'plan' => $a['plan'], 'period' => $a['period'], 'shop' => $a['ref'], 'email' => $a['email'], 'phone' => $a['phone']]
    : ['status' => $a['status'], 'driver' => $a['ref'], 'email' => $a['email'], 'phone' => $a['phone']];
  $products = array_values(array_filter($G['products'], function ($p) use ($o) { return ($p['shop'] ?? null) === $o['shop']; }));
  $partners = array_values(array_filter($G['partners'], function ($p) use ($o) { return ($p['shop'] ?? null) === $o['shop'] || inList($o['drivers'], $p['driver'] ?? null); }));
  $subs = array_values(array_filter($G['subs'], $mine));
  $notes = array_values(array_filter($G['notes'], function ($n) use ($o) {
    if ($o['shop'] && ($n['to'] ?? '') === 'shop:' . $o['shop']) return true;
    foreach ($o['drivers'] as $d) if (($n['to'] ?? '') === 'driver:' . $d) return true;
    return false;
  }));
  $subpay = array_values(array_filter($G['subpay'], function ($p) use ($o) { return ($p['shop'] ?? null) === $o['shop']; }));
  return [
    'v' => 3, 'role' => $a['role'], 'auth' => true, 'intro' => true, 'ob' => true, 'lang' => $x['lang'] ?? 'fr', 'theme' => $x['theme'] ?? 'light', 'acct' => $acct,
    'shops' => $shopsV, 'drivers' => $drvV, 'products' => $products, 'partners' => $partners,
    'subs' => $subs, 'invoices' => $x['invoices'] ?? [], 'chat' => $x['chat'] ?? [], 'notes' => $notes,
    'subpay' => $subpay, 'cart' => [], 'fav' => $x['fav'] ?? [], 'buyer' => ['name' => '', 'phone' => '', 'gov' => 0, 'address' => ''],
    'seq' => (int)$a['id'] * 1000000 + (int)($x['seq'] ?? 0),
  ];
}
function cl($arr, $n = 2000) {
  if (!is_array($arr)) return [];
  $out = [];
  foreach (array_slice(array_values($arr), 0, $n) as $e) if (is_array($e) && isset($e['id']) && is_string($e['id']) && strlen($e['id']) < 40) $out[] = $e;
  return $out;
}
function zonesOf($z) {
  $o = [];
  if (is_array($z)) foreach ($z as $v) { $n = num($v, -1); if ($n >= 0 && $n < 24) $o[] = $n; }
  return $o;
}
function mergeFrom($a, $D) {
  global $G, $PLANS, $db;
  if (!is_array($D)) return;
  $o = ownerIds($a);
  $x = json_decode($a['extra'] ?: '{}', true) ?: [];
  $l = g($D, 'lang'); if ($l === 'fr' || $l === 'tn') $x['lang'] = $l;
  $t = g($D, 'theme'); if ($t === 'dark' || $t === 'light') $x['theme'] = $t;
  if (is_array(g($D, 'chat'))) $x['chat'] = array_slice(array_values($D['chat']), -200);
  if (is_array(g($D, 'invoices'))) $x['invoices'] = array_slice(array_values($D['invoices']), -300);
  { $base = (int)$a['id'] * 1000000; $v = rnd0(num(g($D, 'seq'))) - $base; if ($v > ($x['seq'] ?? 0) && $v < 900000) $x['seq'] = $v; }
  if (is_array(g($D, 'fav'))) $x['fav'] = array_slice(array_values($D['fav']), 0, 200);
  q('UPDATE accounts SET extra=? WHERE id=?', [J($x), $a['id']]);

  if ($a['role'] === 'vendeur' && $o['shop'] && $a['status'] === 'approved') {
    $si = idx($G['shops'], 'id', $o['shop']); if ($si >= 0) billingCheck($G['shops'][$si]);
    $ds = null; foreach (cl(g($D, 'shops')) as $s) if ($s['id'] === $o['shop']) { $ds = $s; break; }
    if ($si >= 0 && $ds) {
      $sh = &$G['shops'][$si];
      foreach (['name', 'about', 'phone', 'email', 'manager', 'logo', 'self', 'period'] as $k) if (array_key_exists($k, $ds)) {
        if ($k === 'logo') { if (okImg($ds[$k])) $sh[$k] = $ds[$k]; }
        else $sh[$k] = is_bool($ds[$k]) ? $ds[$k] : str($ds[$k], 300);
      }
      if (array_key_exists('gov', $ds)) $sh['gov'] = num($ds['gov']);
      unset($sh);
    }
    $plan = $PLANS[$G['shops'][$si]['plan'] ?? 'gratuit'] ?? $PLANS['gratuit'];
    $quota = $plan['prod'];
    $incoming = array_slice(array_values(array_filter(cl(g($D, 'products')), function ($p) use ($o) { return ($p['shop'] ?? null) === $o['shop']; })), 0, $quota);
    $keep = []; foreach ($incoming as $p) $keep[$p['id']] = true;
    $G['products'] = array_values(array_filter($G['products'], function ($p) use ($o, $keep) { return ($p['shop'] ?? null) !== $o['shop'] || isset($keep[$p['id']]); }));
    foreach ($incoming as $p) {
      $ci = idx($G['products'], 'id', $p['id']);
      if ($ci >= 0 && ($G['products'][$ci]['shop'] ?? null) !== $o['shop']) continue; /* id déjà pris par une autre boutique */
      $cur = $ci >= 0 ? $G['products'][$ci] : null;
      $imgs = [];
      foreach ((is_array(g($p, 'imgs')) ? $p['imgs'] : []) as $im) if (okImg($im)) $imgs[] = $im;
      $n = [
        'id' => $p['id'], 'shop' => $o['shop'], 'name' => str(g($p, 'name'), 80), 'brand' => str(g($p, 'brand'), 60),
        'cat' => inList(['femme', 'homme', 'unisexe', 'coffret'], g($p, 'cat')) ? $p['cat'] : 'unisexe', 'fam' => str(g($p, 'fam'), 30),
        'price' => max(0, rnd0(num(g($p, 'price')))), 'ml' => num(g($p, 'ml'), 50), 'conc' => str(g($p, 'conc'), 30),
        'top' => str(g($p, 'top'), 80), 'heart' => str(g($p, 'heart'), 80), 'base' => str(g($p, 'base'), 80), 'desc' => str(g($p, 'desc'), 600),
        'pub' => !empty($p['pub']), 'isNew' => !empty($p['isNew']), 'old' => !empty($p['old']) ? rnd0(num($p['old'])) : 0,
        'tone' => str(g($p, 'tone'), 12), 'shape' => (int)fmod((float)num(g($p, 'shape')), 8),
        'prep' => max(1, min(240, num(g($p, 'prep'), 24))), 'commit' => !empty($p['commit']),
        'imgs' => array_slice($imgs, 0, 4), 'rv' => $cur ? ($cur['rv'] ?? 0) : 0,
      ];
      $n['stock'] = ($cur && num(g($p, 'rv')) != ($cur['rv'] ?? 0)) ? $cur['stock'] : max(0, rnd0(num(g($p, 'stock'))));
      if ($cur) $G['products'][$ci] = array_merge($cur, $n); else $G['products'][] = $n;
    }
    /* livreur propre à la boutique */
    foreach (cl(g($D, 'drivers')) as $d) {
      if (($d['own'] ?? null) !== $o['shop']) continue;
      $di = idx($G['drivers'], 'id', $d['id']);
      if ($di >= 0 && ($G['drivers'][$di]['own'] ?? null) !== $o['shop']) continue;
      $n = ['id' => $d['id'], 'own' => $o['shop'], 'name' => str(g($d, 'name'), 80), 'zones' => zonesOf(g($d, 'zones')),
        'pickup' => max(0, rnd0(num(g($d, 'pickup')))), 'delivery' => max(0, rnd0(num(g($d, 'delivery')))), 'available' => !empty($d['available']),
        'days' => num(g($d, 'days'), 1), 'phone' => str(g($d, 'phone'), 12), 'email' => str(g($d, 'email'), 120), 'active' => true,
        'ready' => !empty($d['ready']), 'commit' => !empty($d['commit']), 'cinOk' => true];
      if ($di >= 0) $G['drivers'][$di] = array_merge($G['drivers'][$di], $n); else $G['drivers'][] = $n;
    }
  }
  if ($a['role'] === 'livreur' && $a['status'] === 'approved') {
    $ci = idx($G['drivers'], 'id', $a['ref']);
    $d = null; foreach (cl(g($D, 'drivers')) as $z) if ($z['id'] === $a['ref']) { $d = $z; break; }
    if ($ci >= 0 && $d) {
      $cur = &$G['drivers'][$ci];
      foreach (['name', 'phone', 'email'] as $k) if (array_key_exists($k, $d)) $cur[$k] = str($d[$k], 120);
      if (is_array(g($d, 'zones'))) $cur['zones'] = zonesOf($d['zones']);
      foreach (['pickup', 'delivery'] as $k) if (array_key_exists($k, $d)) $cur[$k] = max(0, rnd0(num($d[$k])));
      foreach (['available', 'ready', 'commit'] as $k) if (array_key_exists($k, $d)) $cur[$k] = !empty($d[$k]);
      if (array_key_exists('days', $d)) $cur['days'] = num($d['days'], 2);
      unset($cur);
    }
  }
  $od = $o['drivers'];
  if ($o['shop']) foreach ($G['drivers'] as $d) if (($d['own'] ?? null) === $o['shop']) $od[] = $d['id'];
  /* partenariats concernant ce compte */
  foreach (cl(g($D, 'partners')) as $p) {
    $involves = ($o['shop'] && ($p['shop'] ?? null) === $o['shop']) || inList($od, $p['driver'] ?? null);
    if (!$involves) continue;
    if (idx($G['shops'], 'id', $p['shop'] ?? '') < 0 || idx($G['drivers'], 'id', $p['driver'] ?? '') < 0) continue;
    $pi = idx($G['partners'], 'id', $p['id']);
    $n = ['id' => $p['id'], 'shop' => $p['shop'], 'driver' => $p['driver'], 'status' => inList(['pending', 'accepted', 'refused', 'ended'], g($p, 'status')) ? $p['status'] : 'pending', 'from' => g($p, 'from') === 'driver' ? 'driver' : 'shop'];
    if ($pi >= 0) { if ($G['partners'][$pi]['shop'] === $n['shop'] && $G['partners'][$pi]['driver'] === $n['driver']) $G['partners'][$pi] = array_merge($G['partners'][$pi], $n); }
    else $G['partners'][] = $n;
  }
  /* colis : statuts et suivi, jamais le contenu */
  $ALLOWED = ['mission', 'settle', 'invoiced', 'reason', 'ready', 'pickedAt', 'deliveredAt', 'note', 'proof', 'refusals', 'at2', 'ts'];
  foreach (cl(g($D, 'subs')) as $s) {
    $ci = idx($G['subs'], 'id', $s['id']); if ($ci < 0) continue;
    $cur = &$G['subs'][$ci];
    if (!(($o['shop'] && ($cur['shop'] ?? null) === $o['shop']) || inList($od, $cur['driver'] ?? null))) { unset($cur); continue; }
    $pst = $cur['status'] ?? ''; $pms = $cur['mission'] ?? null;
    foreach ($s as $k => $v) if (inList($ALLOWED, (string)$k)) $cur[$k] = $v;
    /* statut : transition valide uniquement ; le livreur ne peut que livrer / déclarer un échec ; la boutique propriétaire peut le reste */
    if (is_string(g($s, 'status')) && $s['status'] !== $pst) { $isShop = $o['shop'] && ($cur['shop'] ?? null) === $o['shop']; if ($isShop || inList(['delivered', 'failed'], $s['status'])) subTransition($cur, $s['status'], g($s, 'restock') !== false); }
    $nst = $cur['status'] ?? ''; $nms = $cur['mission'] ?? null;
    if ($nst !== $pst) { if ($nst === 'accepted') waEvent($cur, 'order_confirmed'); elseif ($nst === 'delivered') waEvent($cur, 'order_delivered'); elseif (inList(['refused', 'cancelled', 'failed'], $nst)) waEvent($cur, 'order_cancelled'); }
    if ($nms !== $pms && inList(['collected', 'delivering'], (string)$nms) && !inList(['delivered', 'refused', 'cancelled', 'failed'], $nst)) waEvent($cur, 'order_shipping');
    unset($cur);
  }
  /* notifications : seulement « lu » */
  foreach (cl(g($D, 'notes')) as $n) {
    $ni = idx($G['notes'], 'id', $n['id']); if ($ni < 0) continue;
    $to = (string)($G['notes'][$ni]['to'] ?? '');
    if (($o['shop'] && $to === 'shop:' . $o['shop']) || inList($od, str_replace('driver:', '', $to))) $G['notes'][$ni]['read'] = !empty($n['read']);
  }
  /* déclarations de paiement d'abonnement : ajout seulement, confirmation par l'admin */
  if ($o['shop']) foreach (cl(g($D, 'subpay'), 50) as $p) {
    if (($p['shop'] ?? null) === $o['shop'] && idx($G['subpay'], 'id', $p['id']) < 0)
      array_unshift($G['subpay'], ['id' => $p['id'], 'shop' => $o['shop'], 'pack' => isset($PLANS[g($p, 'pack')]) ? $p['pack'] : 'essence', 'period' => g($p, 'period') === 'quarter' ? 'quarter' : 'month', 'amount' => rnd0(num(g($p, 'amount'))), 'ref' => str(g($p, 'ref'), 60), 'mode' => 'virement', 'status' => 'declared', 'at' => nowms()]);
  }
}
function noteTo($to, $key, $ref) { global $G, $MAILQ; if (!is_array($MAILQ)) $MAILQ = []; $MAILQ[] = [$to, $key, (string)$ref]; array_unshift($G['notes'], ['id' => nid('n'), 'to' => $to, 'key' => $key, 'ref' => $ref, 'at' => nowms(), 'read' => false]); }

/* ---------- catalogue public ---------- */
function monthCount($sid) {
  global $G; $m = monthOf(nowms()); $c = 0;
  foreach ($G['subs'] as $s) if (($s['shop'] ?? null) === $sid && !inList(['cancelled', 'refused'], $s['status'] ?? '') && monthOf($s['at']) === $m) $c++;
  return $c;
}
function shopDrivers($sid) {
  global $G; $out = [];
  foreach ($G['partners'] as $p) {
    if (($p['shop'] ?? null) !== $sid || ($p['status'] ?? '') !== 'accepted') continue;
    $di = idx($G['drivers'], 'id', $p['driver']); if ($di < 0) continue;
    $d = $G['drivers'][$di];
    if (!empty($d['active']) && !empty($d['ready']) && !empty($d['available'])) $out[] = ['id' => $d['id'], 'name' => $d['name'], 'zones' => $d['zones'], 'fee' => $d['pickup'] + $d['delivery']];
  }
  return $out;
}
function catalog() {
  global $G, $PLANS;
  $shops = []; $ok = [];
  foreach ($G['shops'] as $s) {
    if (empty($s['active'])) continue;
    $pl = $PLANS[$s['plan'] ?? 'gratuit'] ?? $PLANS['gratuit'];
    $shops[] = ['id' => $s['id'], 'name' => $s['name'], 'gov' => $s['gov'] ?? 0, 'about' => $s['about'] ?? '', 'logo' => $s['logo'] ?? '', 'full' => monthCount($s['id']) >= $pl['orders'], 'regions' => $pl['regions'], 'drivers' => shopDrivers($s['id'])];
    $ok[$s['id']] = true;
  }
  $products = [];
  foreach ($G['products'] as $p) if (!empty($p['pub']) && isset($ok[$p['shop']])) {
    $o = [];
    foreach (['id', 'shop', 'name', 'brand', 'cat', 'fam', 'price', 'old', 'stock', 'rv', 'ml', 'conc', 'top', 'heart', 'base', 'desc', 'isNew', 'tone', 'imgs'] as $k) $o[$k] = $p[$k] ?? null;
    $products[] = $o;
  }
  $ra = []; foreach (rows("SELECT pid, COUNT(*) n, AVG(rating) a FROM avis WHERE status='ok' GROUP BY pid") as $x) $ra[$x['pid']] = [round((float)$x['a'], 1), (int)$x['n']];
  foreach ($products as &$pp) { $pp['ra'] = $ra[$pp['id']][0] ?? 0; $pp['rn'] = $ra[$pp['id']][1] ?? 0; } unset($pp);
  return ['shops' => $shops, 'products' => $products];
}
/* ---------- double authentification de l'administrateur (TOTP, RFC 6238) ---------- */
function b32enc($bin) { $a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $b = ''; foreach (str_split($bin) as $ch) $b .= str_pad(decbin(ord($ch)), 8, '0', STR_PAD_LEFT); $o = ''; foreach (str_split($b, 5) as $c) $o .= $a[bindec(str_pad($c, 5, '0'))]; return $o; }
function b32dec($s) { $a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; $b = ''; foreach (str_split(strtoupper($s)) as $ch) { $i = strpos($a, $ch); if ($i === false) continue; $b .= str_pad(decbin($i), 5, '0', STR_PAD_LEFT); } $o = ''; foreach (str_split($b, 8) as $c) if (strlen($c) === 8) $o .= chr(bindec($c)); return $o; }
function totpAt($secret, $ctr) { $h = hash_hmac('sha1', pack('N*', 0, $ctr), b32dec($secret), true); $o = ord($h[19]) & 15; $v = ((ord($h[$o]) & 0x7f) << 24) | (ord($h[$o + 1]) << 16) | (ord($h[$o + 2]) << 8) | ord($h[$o + 3]); return str_pad((string)($v % 1000000), 6, '0', STR_PAD_LEFT); }
/* retourne le compteur validé (> $last) ou 0 */
function totpCheck($secret, $code, $last = 0) { $code = preg_replace('/\s/', '', (string)$code); if (!preg_match('/^\d{6}\z/', $code)) return 0; $t = (int)floor(time() / 30); for ($i = -1; $i <= 1; $i++) { $c = $t + $i; if ($c > $last && hash_equals(totpAt($secret, $c), $code)) return $c; } return 0; }
function tfaGet() { $r = row('SELECT v FROM kv WHERE k=?', ['admin2fa']); $v = $r ? json_decode($r['v'], true) : null; return is_array($v) && !empty($v['secret']) ? $v : null; }
function tfaPut($k, $v) { q('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', [$k, J($v)]); }
/* vérifie un code TOTP ou un code de secours (usage unique) ; met à jour l'état */
function tfaVerify($tf, $code) {
  $c = totpCheck($tf['secret'], $code, (int)($tf['last'] ?? 0));
  if ($c) { $tf['last'] = $c; tfaPut('admin2fa', $tf); return true; }
  $n = strtolower(preg_replace('/[\s-]/', '', (string)$code));
  if (preg_match('/^[a-f0-9]{8}\z/', $n)) { $h = hash('sha256', $n); foreach (($tf['rec'] ?? []) as $i => $x) if (hash_equals($x, $h)) { unset($tf['rec'][$i]); $tf['rec'] = array_values($tf['rec']); tfaPut('admin2fa', $tf); return true; } }
  return false;
}


/* ---------- alertes par e-mail (canal de secours, toujours actif pour vendeurs et livreurs) ---------- */
function mailRaw($to, $sub, $body) {
  $host = parse_url(seoBase(), PHP_URL_HOST) ?: 'rasha-store.com';
  if ($f = getenv('RASHA_MAIL_FILE')) { @file_put_contents($f, "TO:$to\nSUB:$sub\n$body\n---\n", FILE_APPEND); return; }
  $hd = "From: Rasha <noreply@$host>\r\nContent-Type: text/plain; charset=UTF-8\r\nX-Auto-Response-Suppress: All";
  try { @mail($to, '=?UTF-8?B?' . base64_encode($sub) . '?=', $body, $hd); } catch (Throwable $e) {}
}
function mailFlush() {
  global $MAILQ; foreach (($GLOBALS['MAILRAW'] ?? []) as $m) mailRaw($m[0], $m[1], $m[2]); $GLOBALS['MAILRAW'] = [];
  if (empty($MAILQ) || getenv('RASHA_MAIL_OFF')) return;
  $T = ['n_order' => ['Nouvelle commande', 'طلبية جديدة'], 'n_admin' => ['Colis mis à jour par l’administration', 'الإدارة بدّلت حالة الكولي'], 'n_partner' => ['Demande de partenariat', 'طلب شراكة'], 'n_acct' => ['Votre compte est activé', 'الكونت متاعك تفعّل']];
  $host = parse_url(seoBase(), PHP_URL_HOST) ?: 'rasha-store.com'; $site = seoBase(); $seen = [];
  foreach ($MAILQ as $m) {
    [$to, $key, $ref] = $m; if (!isset($T[$key]) || isset($seen[$to . $key . $ref])) continue; $seen[$to . $key . $ref] = 1;
    [$kind, $id] = array_pad(explode(':', $to, 2), 2, ''); $role = $kind === 'shop' ? 'vendeur' : ($kind === 'driver' ? 'livreur' : '');
    if (!$role) continue; $a = row('SELECT email FROM accounts WHERE role=? AND ref=?', [$role, $id]); if (!$a || !okEmail($a['email'])) continue;
    $sub = $T[$key][0]; $body = $T[$key][0] . ($ref !== '' ? ' : ' . $ref : '') . "\n" . $T[$key][1] . "\n\n" . 'Ouvrir Rasha Pro : ' . $site . '/app/' . "\n\nRasha رشّة";
    mailRaw($a['email'], 'Rasha : ' . $sub, $body);
  }
}
register_shutdown_function(function () { try { if (function_exists('fastcgi_finish_request')) @fastcgi_finish_request(); mailFlush(); } catch (Throwable $e) {} });


/* ---------- connexion avec Google (Google Identity Services) ---------- */
function googleId() { global $DATA; if (getenv('RASHA_GOOGLE_MOCK') === '1') return 'mock'; $f = $DATA . '/google.php'; $c = is_file($f) ? include $f : []; $id = is_array($c) ? trim((string)($c['client_id'] ?? '')) : ''; return preg_match('/^[\w\-.]+\.apps\.googleusercontent\.com\z/', $id) ? $id : ''; }
/* retourne ['email'=>…, 'name'=>…] si le jeton Google est valide pour NOTRE application, sinon null */
function googleVerify($cred) {
  $cid = googleId(); if ($cid === '' || !is_string($cred) || strlen($cred) > 4096) return null;
  if ($cid === 'mock') { if (!preg_match('/^mock:([^:]+):(.*)\z/', $cred, $m) || !okEmail($m[1])) return null; return ['email' => strtolower($m[1]), 'name' => trim($m[2])]; }
  if (!preg_match('/^[\w\-]+\.[\w\-]+\.[\w\-]+\z/', $cred)) return null;
  $r = httpJson('GET', 'https://oauth2.googleapis.com/tokeninfo?id_token=' . rawurlencode($cred), []);
  $j = is_array($r['json'] ?? null) ? $r['json'] : (is_array($r) ? $r : []);
  if (($j['aud'] ?? '') !== $cid || !in_array($j['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true)) return null;
  if (($j['email_verified'] ?? '') !== 'true' && ($j['email_verified'] ?? false) !== true) return null;
  if ((int)($j['exp'] ?? 0) < time() || !okEmail($j['email'] ?? '')) return null;
  return ['email' => strtolower($j['email']), 'name' => trim((string)($j['name'] ?? ''))];
}
function resetMail($to, $name, $path, $tok) {
  $GLOBALS['MAILRAW'][] = [$to, 'Rasha : nouveau mot de passe', "Bonjour " . $name . ",\n\nPour choisir un nouveau mot de passe (lien valable 1 heure) :\n" . seoBase() . $path . $tok . "\n\nشكون طلب تبديل الكلمة السرية؟ كان ماكش إنت، تجاهل الرسالة.\nSi vous n'avez rien demandé, ignorez ce message.\n\nRasha رشّة"];
}

/* ---------- WhatsApp Business (API Cloud de Meta) : messages de suivi, uniquement avec l'accord du client ---------- */
function waCfg() {
  global $DATA; static $c = false; if ($c !== false) return $c;
  $def = ['order_new' => 'rasha_commande_recue', 'order_confirmed' => 'rasha_commande_confirmee', 'order_shipping' => 'rasha_commande_en_route', 'order_delivered' => 'rasha_commande_livree', 'order_cancelled' => 'rasha_commande_annulee'];
  $c = null;
  if (getenv('RASHA_WA_MOCK') === '1') $c = ['mock' => true, 'lang' => 'fr', 'templates' => $def];
  elseif (is_file($DATA . '/whatsapp.php')) { $x = include $DATA . '/whatsapp.php'; if (is_array($x) && !empty($x['token']) && !empty($x['phone_id'])) $c = ['token' => (string)$x['token'], 'phone_id' => preg_replace('/\D/', '', (string)$x['phone_id']), 'lang' => preg_match('/^[a-z]{2}(_[A-Z]{2})?\z/', (string)($x['lang'] ?? 'fr')) ? $x['lang'] : 'fr', 'templates' => array_merge($def, is_array($x['templates'] ?? null) ? $x['templates'] : [])]; }
  return $c;
}
function waEvent($s, $evt) {
  $c = waCfg(); if (!$c || empty($s['buyer']['wa'])) return;
  $ph = preg_replace('/\D/', '', (string)($s['buyer']['phone'] ?? '')); if (!preg_match('/^\d{8}\z/', $ph)) return;
  $tpl = $c['templates'][$evt] ?? ''; if ($tpl === '') return;
  $nm = trim(explode(' ', trim((string)($s['buyer']['name'] ?? '')))[0]);
  $ref = ($s['order'] ?? $s['id']) . '|' . $evt;
  if (row('SELECT id FROM wa_queue WHERE ref=?', [$ref])) return;
  q('INSERT INTO wa_queue(phone,tpl,params,ref,status,tries,err,created) VALUES(?,?,?,?,?,?,?,?)', ['216' . $ph, $tpl, J([mb_substr($nm, 0, 30) ?: 'client', (string)($s['order'] ?? $s['id'])]), $ref, 'pending', 0, '', nowms()]);
}
function waFlush() {
  $c = waCfg(); if (!$c) return;
  foreach (rows("SELECT * FROM wa_queue WHERE status='pending' AND tries<3 ORDER BY id LIMIT 5") as $m) {
    q('UPDATE wa_queue SET tries=tries+1 WHERE id=?', [$m['id']]);
    if (!empty($c['mock'])) { q("UPDATE wa_queue SET status='sent' WHERE id=?", [$m['id']]); continue; }
    $pr = json_decode($m['params'], true) ?: [];
    $r = httpJson('POST', 'https://graph.facebook.com/v21.0/' . $c['phone_id'] . '/messages', ['Authorization: Bearer ' . $c['token']], ['messaging_product' => 'whatsapp', 'to' => $m['phone'], 'type' => 'template',
      'template' => ['name' => $m['tpl'], 'language' => ['code' => $c['lang']], 'components' => [['type' => 'body', 'parameters' => array_map(function ($t) { return ['type' => 'text', 'text' => (string)$t]; }, $pr)]]]]);
    if ($r['code'] >= 200 && $r['code'] < 300) q("UPDATE wa_queue SET status='sent', err='' WHERE id=?", [$m['id']]);
    else q("UPDATE wa_queue SET status=?, err=? WHERE id=?", [$m['tries'] + 1 >= 3 ? 'failed' : 'pending', mb_substr((string)($r['j']['error']['message'] ?? ('HTTP ' . $r['code'])), 0, 190), $m['id']]);
  }
}
register_shutdown_function(function () { try { if (!waCfg()) return; if (function_exists('fastcgi_finish_request')) @fastcgi_finish_request(); waFlush(); } catch (Throwable $e) {} });

/* ---------- paiement en ligne (serveur uniquement : aucune clé dans le navigateur) ---------- */
function payCfg() {
  global $DATA;
  if (getenv('RASHA_PAY_MOCK') === '1') return ['provider' => 'mock'];
  if (is_file($DATA . '/paiement.php')) { $c = include $DATA . '/paiement.php'; if (is_array($c) && in_array($c['provider'] ?? '', ['flouci', 'konnect'], true)) return $c; }
  return null;
}
function siteUrl($c) { $u = rtrim((string)($c['site_url'] ?? ''), '/'); if ($u !== '') return $u; $h = preg_replace('/[^a-z0-9.\-:]/i', '', $_SERVER['HTTP_HOST'] ?? 'rasha-store.com'); return (preg_match('/^(localhost|127\.)/', $h) ? 'http://' : 'https://') . $h; }
function httpJson($method, $url, $headers, $body = null) {
  $h = array_merge(['Accept: application/json'], $headers); if ($body !== null) $h[] = 'Content-Type: application/json';
  if (function_exists('curl_init')) {
    $ch = curl_init($url); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $h, CURLOPT_SSL_VERIFYPEER => true]);
    if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
    $r = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  } else {
    $ctx = stream_context_create(['http' => ['method' => $method, 'header' => implode("\r\n", $h), 'content' => $body !== null ? json_encode($body) : '', 'timeout' => 20, 'ignore_errors' => true]]);
    $r = @file_get_contents($url, false, $ctx); $code = 0; if (isset($http_response_header[0]) && preg_match('/ (\d{3})/', $http_response_header[0], $mm)) $code = (int)$mm[1];
  }
  $j = is_string($r) ? json_decode($r, true) : null; return ['code' => $code, 'j' => is_array($j) ? $j : null];
}
function payInit($c, $ref, $amount, $desc) {
  $base = siteUrl($c); $back = $base . '/boutique/?pay=' . rawurlencode($ref);
  if ($c['provider'] === 'mock') return ['url' => $base . '/api/pay/mock?ref=' . rawurlencode($ref), 'pid' => 'mock-' . $ref];
  if ($c['provider'] === 'flouci') {
    $r = httpJson('POST', 'https://developers.flouci.com/api/generate_payment', [], ['app_token' => $c['app_token'], 'app_secret' => $c['app_secret'], 'amount' => (string)$amount, 'accept_url' => $back, 'cancel_url' => $back, 'decline_url' => $back, 'session_timeout_secs' => 1800, 'developer_tracking_id' => $ref]);
    $res = $r['j']['result'] ?? null; if ($r['code'] === 200 && is_array($res) && !empty($res['link']) && !empty($res['payment_id'])) return ['url' => $res['link'], 'pid' => (string)$res['payment_id']];
    return null;
  }
  if ($c['provider'] === 'konnect') {
    $host = !empty($c['sandbox']) ? 'api.sandbox.konnect.network' : 'api.konnect.network';
    $r = httpJson('POST', 'https://' . $host . '/api/v2/payments/init-payment', ['x-api-key: ' . $c['api_key']], ['receiverWalletId' => $c['wallet_id'], 'token' => 'TND', 'amount' => $amount, 'type' => 'immediate', 'description' => $desc, 'acceptedPaymentMethods' => ['wallet', 'bank_card', 'e-DINAR'], 'lifespan' => 30, 'checkoutForm' => false, 'addPaymentFeesToAmount' => false, 'orderId' => $ref, 'webhook' => $base . '/api/pay/webhook', 'silentWebhook' => true, 'successUrl' => $back, 'failUrl' => $back]);
    if (in_array($r['code'], [200, 201], true) && !empty($r['j']['payUrl']) && !empty($r['j']['paymentRef'])) return ['url' => $r['j']['payUrl'], 'pid' => (string)$r['j']['paymentRef']];
    return null;
  }
  return null;
}
/* retourne ['paid'=>bool, 'failed'=>bool, 'amount'=>int|null] ou null si le prestataire ne répond pas */
function payVerify($c, $row) {
  if ($c['provider'] === 'mock') return ['paid' => (int)$row['mockpaid'] === 1, 'failed' => false, 'amount' => (int)$row['amount']];
  if ($c['provider'] === 'flouci') {
    $r = httpJson('GET', 'https://developers.flouci.com/api/verify_payment/' . rawurlencode($row['pid']), ['apppublic: ' . $c['app_token'], 'appsecret: ' . $c['app_secret']]);
    if ($r['code'] !== 200 || !is_array($r['j'])) return null;
    $res = $r['j']['result'] ?? []; $st = strtoupper((string)($res['status'] ?? ''));
    return ['paid' => $st === 'SUCCESS', 'failed' => in_array($st, ['FAILURE', 'EXPIRED'], true), 'amount' => isset($res['amount']) ? (int)$res['amount'] : null];
  }
  if ($c['provider'] === 'konnect') {
    $host = !empty($c['sandbox']) ? 'api.sandbox.konnect.network' : 'api.konnect.network';
    $r = httpJson('GET', 'https://' . $host . '/api/v2/payments/' . rawurlencode($row['pid']), []);
    if ($r['code'] !== 200 || !is_array($r['j'])) return null;
    $pm = $r['j']['payment'] ?? []; $st = (string)($pm['status'] ?? '');
    return ['paid' => $st === 'completed', 'failed' => in_array($st, ['expired', 'failed'], true), 'amount' => isset($pm['amount']) ? (int)$pm['amount'] : null];
  }
  return null;
}
function payOut($r) { return ['status' => $r['status'], 'oid' => $r['oid'], 'note' => $r['note']]; }
function payFinalize($ref) {
  $c = payCfg(); $r = row('SELECT * FROM paiements WHERE ref=?', [$ref]);
  if (!$r || !$c) return ['status' => 'unknown'];
  if ($r['status'] !== 'pending') return payOut($r);
  $v = payVerify($c, $r);
  if ($v === null) return ['status' => 'pending'];
  if (!$v['paid']) { if ($v['failed']) { q("UPDATE paiements SET status='failed' WHERE ref=? AND status='pending'", [$ref]); return ['status' => 'failed']; } return ['status' => 'pending']; }
  if ($v['amount'] !== null && $v['amount'] !== (int)$r['amount']) { q("UPDATE paiements SET status='review', note='montant different' WHERE ref=? AND status='pending'", [$ref]); return ['status' => 'review']; }
  if (q("UPDATE paiements SET status='processing' WHERE ref=? AND status='pending'", [$ref])->rowCount() !== 1) return payOut(row('SELECT * FROM paiements WHERE ref=?', [$ref]));
  $pl = json_decode($r['payload'], true) ?: [];
  $res = withG(function () use ($pl, $r) {
    global $G; $x = createOrder($pl['buyer'] ?? [], $pl['groups'] ?? [], $pl['cid'] ?? null, $pl['code'] ?? '');
    if (isset($x['err'])) return $x;
    ledgerOrder($x, 'online');
    foreach ($x['made'] as $mm) { $i = idx($G['subs'], 'id', $mm['id']); if ($i >= 0) $G['subs'][$i]['paid'] = ['method' => 'online', 'provider' => $r['provider'], 'ref' => $r['ref'], 'at' => nowms()]; }
    return ['oid' => $x['oid'], 'made' => $x['made']];
  });
  if (isset($res['err'])) { q("UPDATE paiements SET status='review', note=? WHERE ref=?", ['commande impossible: ' . $res['err'], $ref]); logj('pay', 'review', $ref); }
  else { foreach ($res['made'] as $mm) waEvent($mm, 'order_new'); q("UPDATE paiements SET status='paid', oid=? WHERE ref=?", [$res['oid'], $ref]); logj('pay', 'paid', $ref . ' ' . $res['oid']); }
  return payOut(row('SELECT * FROM paiements WHERE ref=?', [$ref]));
}
function createOrder($b, $groups, $cid, $code = '') {
  global $G, $PLANS;
  $phone = preg_replace('/\s/', '', str(g($b, 'phone'), 12));
  if (trim(str(g($b, 'name'), 80)) === '' || !okPhone($phone) || trim(str(g($b, 'address'), 200)) === '' || !(num(g($b, 'gov'), -1) >= 0 && num(g($b, 'gov'), -1) < 24)) return ['err' => 'bad'];
  if (!is_array($groups) || !count($groups) || count($groups) > 10) return ['err' => 'bad'];
  $gov = rnd0(num($b['gov'])); $oid = nid('CMD-'); $made = []; $plan = [];
  foreach ($groups as $grp) {
    $shid = g($grp, 'shop'); $si = idx($G['shops'], 'id', $shid);
    if ($si >= 0) billingCheck($G['shops'][$si]);
    if ($si < 0 || empty($G['shops'][$si]['active'])) return ['err' => 'stock'];
    $sh = $G['shops'][$si]; $pl = $PLANS[$sh['plan'] ?? 'gratuit'] ?? $PLANS['gratuit'];
    if ($pl['regions'] && !inList($pl['regions'], $gov)) return ['err' => 'nodeliv'];
    if (monthCount($sh['id']) + 1 > $pl['orders']) return ['err' => 'nodeliv'];
    $d = null; foreach (shopDrivers($sh['id']) as $x) if ($x['id'] === g($grp, 'driver') && in_array($gov, array_map('intval', $x['zones']), true)) { $d = $x; break; }
    if (!$d) return ['err' => 'nodeliv'];
    $lines = [];
    foreach ((is_array(g($grp, 'lines')) ? $grp['lines'] : []) as $c) {
      $pi = -1; foreach ($G['products'] as $i => $p) if ($p['id'] === g($c, 'pid') && $p['shop'] === $sh['id'] && !empty($p['pub'])) { $pi = $i; break; }
      $qty = rnd0(num(g($c, 'qty')));
      if ($pi < 0 || $qty < 1 || $qty > 50 || $qty > $G['products'][$pi]['stock']) return ['err' => 'stock'];
      $lines[] = [$pi, $qty];
    }
    if (!count($lines)) return ['err' => 'bad'];
    $plan[] = [$sh, $d, $lines];
  }
  /* code promo : remise à la charge de la marque, ajoutée comme ligne négative (les totaux, factures et règlements restent justes) */
  $discBy = []; $disc = 0; $pi_ = -1; $code = strtoupper(trim((string)$code));
  if ($code !== '') {
    if (!is_array($G['promos'] ?? null)) $G['promos'] = [];
    foreach ($G['promos'] as $k => $pr) if ($pr['code'] === $code) { $pi_ = $k; break; }
    if ($pi_ < 0) return ['err' => 'promo'];
    $pr = $G['promos'][$pi_];
    if (empty($pr['on']) || (!empty($pr['exp']) && $pr['exp'] < nowms()) || (!empty($pr['max']) && ($pr['used'] ?? 0) >= $pr['max']) || in_array($phone, $pr['phones'] ?? [], true)) return ['err' => 'promo'];
    $elig = 0; $sub = [];
    foreach ($plan as $i => [$sh, $d, $lines]) { $t = 0; foreach ($lines as [$pi, $qty]) $t += $G['products'][$pi]['price'] * $qty; if (empty($pr['shop']) || $pr['shop'] === $sh['id']) { $sub[$i] = $t; $elig += $t; } }
    if ($elig <= 0 || $elig < (int)($pr['min'] ?? 0)) return ['err' => 'promo'];
    $disc = $pr['kind'] === 'pct' ? (int)floor($elig * $pr['val'] / 100) : min((int)$pr['val'], $elig);
    $disc = min($disc, $elig); if ($disc <= 0) return ['err' => 'promo'];
    $left = $disc; $ks = array_keys($sub); $lastk = end($ks);
    foreach ($sub as $i => $t) { $x = $i === $lastk ? $left : (int)floor($disc * $t / $elig); $x = min($x, $t, $left); $discBy[$i] = $x; $left -= $x; }
    $G['promos'][$pi_]['used'] = ($pr['used'] ?? 0) + 1;
    $ph = $G['promos'][$pi_]['phones'] ?? []; $ph[] = $phone; $G['promos'][$pi_]['phones'] = array_slice($ph, -5000);
  }
  foreach ($plan as $pk => [$sh, $d, $lines]) {
    $items = [];
    foreach ($lines as [$pi, $qty]) { $G['products'][$pi]['stock'] -= $qty; $G['products'][$pi]['rv'] = ($G['products'][$pi]['rv'] ?? 0) + 1; $p = $G['products'][$pi]; $items[] = ['pid' => $p['id'], 'name' => $p['name'], 'qty' => $qty, 'price' => $p['price']]; }
    if (!empty($discBy[$pk])) $items[] = ['pid' => '_promo', 'name' => 'Code ' . $code, 'qty' => 1, 'price' => -$discBy[$pk]];
    $s = ['id' => nid('COL-'), 'order' => $oid, 'at' => nowms(), 'shop' => $sh['id'], 'items' => $items, 'driver' => $d['id'], 'fee' => $d['fee'], 'status' => 'new', 'mission' => null, 'settle' => null, 'invoiced' => null,
      'buyer' => ['name' => trim(str($b['name'], 80)), 'phone' => $phone, 'gov' => $gov, 'address' => trim(str($b['address'], 200)), 'cid' => $cid ?: null, 'wa' => !empty($b['wa'])]];
    $G['subs'][] = $s; $made[] = $s; noteTo('shop:' . $sh['id'], 'n_order', $s['id']);
  }
  return ['oid' => $oid, 'made' => $made, 'disc' => $disc];
}
function trackView($s) {
  global $G;
  $si = idx($G['shops'], 'id', $s['shop']); $tot = $s['fee'];
  foreach ($s['items'] as $it) $tot += $it['price'] * $it['qty'];
  return ['id' => $s['id'], 'order' => $s['order'], 'at' => $s['at'], 'status' => $s['status'], 'paid' => !empty($s['paid']), 'mission' => $s['mission'] ?? null, 'ts' => (object)(is_array($s['ts'] ?? null) ? $s['ts'] : []), 'shop' => $si >= 0 ? $G['shops'][$si]['name'] : '', 'total' => $tot, 'items' => array_values(array_filter(array_map(function ($it) { return ['pid' => $it['pid'], 'name' => $it['name'], 'qty' => $it['qty'], 'price' => $it['price']]; }, $s['items']), function ($it) { return $it['pid'] !== '_promo'; })), 'rev' => $s['status'] === 'delivered' ? array_map(function ($x) use ($s) { return substr($x['k'], strlen($s['id']) + 1); }, rows('SELECT k FROM avis WHERE k LIKE ?', [$s['id'] . '|%'])) : []];
}


/* ---------- pages (éditeur de blocs) ---------- */
$BLK_COL = ['lime', 'lilas', 'creme', 'menthe', 'corail', 'ivoire', 'noir', 'blanc'];
$BLK_MAS = ['lilas', 'citron', 'creme', 'corail', 'menthe'];
$BLK_POSE = ['ouverts', 'fermes', 'rire', 'excite', 'triste'];
$BLK = [
  'hero' => ['title' => 't', 'sub' => 't', 'cta' => 't', 'href' => 'u', 'bg' => 'c'],
  'titre' => ['text' => 't', 'size' => 'n:1:3'],
  'texte' => ['text' => 't'],
  'image' => ['src' => 'u', 'alt' => 't'],
  'bouton' => ['label' => 't', 'href' => 'u', 'bg' => 'c'],
  'cartes' => ['items' => ['title' => 't', 'text' => 't', 'bg' => 'c']],
  'produits' => ['title' => 't', 'count' => 'n:1:12'],
  'mascotte' => ['color' => 'm', 'pose' => 'p', 'text' => 't'],
  'espace' => ['h' => 'n:10:200'],
  'colonnes' => ['src' => 'u', 'title' => 't', 'text' => 't', 'cta' => 't', 'href' => 'u', 'side' => 'e:left:right', 'bg' => 'c'],
  'banniere' => ['src' => 'u', 'title' => 't', 'sub' => 't', 'cta' => 't', 'href' => 'u'],
  'citation' => ['text' => 't', 'author' => 't', 'bg' => 'c'],
  'faq' => ['items' => ['title' => 't', 'text' => 't']],
  'chiffres' => ['items' => ['title' => 't', 'text' => 't', 'bg' => 'c']],
  'galerie' => ['items' => ['src' => 'u', 'alt' => 't']],
  'liste' => ['title' => 't', 'items' => ['text' => 't']],
  'contact' => ['title' => 't', 'phone' => 'x', 'whatsapp' => 'x', 'email' => 'x'],
  'separateur' => [],
];
function cleanUrl($v) { $v = trim((string)$v); return preg_match('#^(https?://[^\s"\'<>]{1,300}|/[^\s"\'<>]{0,300}|\#[\w-]{0,60}|\.\.?/[^\s"\'<>]{0,300})$#', $v) ? $v : ''; }
function cleanField($kind, $v) {
  global $BLK_COL, $BLK_MAS, $BLK_POSE;
  if (is_array($kind)) { $out = []; if (is_array($v)) foreach (array_slice(array_values($v), 0, 20) as $it) { $o = []; foreach ($kind as $k => $kk) $o[$k] = cleanField($kk, is_array($it) ? ($it[$k] ?? null) : null); $out[] = $o; } return $out; }
  if ($kind === 't') { $o = []; foreach (['fr', 'ar'] as $l) $o[$l] = str(is_array($v) ? ($v[$l] ?? '') : '', 1500); return $o; }
  if ($kind === 'u') return cleanUrl(is_scalar($v) ? $v : '');
  if ($kind === 'c') return in_array($v, $BLK_COL, true) ? $v : 'ivoire';
  if ($kind === 'm') return in_array($v, $BLK_MAS, true) ? $v : 'citron';
  if ($kind === 'p') return in_array($v, $BLK_POSE, true) ? $v : 'ouverts';
  if ($kind === 'x') return preg_replace('/[^\w+@.\-]/', '', str(is_scalar($v) ? $v : '', 80));
  if (strpos($kind, 'e:') === 0) { $o = explode(':', $kind); array_shift($o); return in_array($v, $o, true) ? $v : $o[0]; }
  if (strpos($kind, 'n:') === 0) { [, $lo, $hi] = explode(':', $kind); return max((int)$lo, min((int)$hi, (int)$v)); }
  return '';
}
function cleanBlocks($blocks) {
  global $BLK; $out = [];
  if (!is_array($blocks)) return $out;
  foreach (array_slice(array_values($blocks), 0, 80) as $b) {
    $t = is_array($b) ? ($b['type'] ?? '') : ''; if (!isset($BLK[$t])) continue;
    $o = ['type' => $t]; foreach ($BLK[$t] as $k => $kind) $o[$k] = cleanField($kind, $b[$k] ?? null);
    $out[] = $o;
  }
  return $out;
}
function cleanHex($v, $d) { return (is_string($v) && preg_match('/^#[0-9a-fA-F]{6}\z/', $v)) ? strtolower($v) : $d; }
function cleanMedia($v) { $v = trim((string)$v); return preg_match('#^(/uploads/[\w.\-]{1,80}|/assets/[\w./\-]{1,120}|https://[^\s"\'<>]{1,300})\z#', $v) ? $v : ''; }
function t2($v, $n = 300) { $o = []; foreach (['fr', 'ar'] as $l) $o[$l] = str(is_array($v) ? ($v[$l] ?? '') : '', $n); return $o; }
function siteDefaults() {
  return ['name' => 'Rasha', 'tagline' => ['fr' => '', 'ar' => ''], 'logo' => '', 'logoLight' => '', 'favicon' => '',
    'colors' => ['lime' => '#d9e021', 'mint' => '#b2dcc4', 'lilac' => '#cfb4d5', 'cream' => '#f5eda2', 'coral' => '#f49090', 'ink' => '#151515', 'bg' => '#f5f4f0'],
    'menu' => [], 'footer' => ['text' => ['fr' => '', 'ar' => ''], 'copyright' => '', 'links' => [], 'social' => ['instagram' => '', 'facebook' => '', 'tiktok' => '', 'whatsapp' => '']],
    'widgets' => [], 'contact' => ['phone' => '', 'email' => '', 'address' => '']];
}
function cleanSite($b) {
  $d = siteDefaults(); $o = $d;
  $o['name'] = trim(str(g($b, 'name'), 60)) ?: 'Rasha'; $o['tagline'] = t2(g($b, 'tagline'), 140);
  foreach (['logo', 'logoLight', 'favicon'] as $k) $o[$k] = cleanMedia(g($b, $k, ''));
  $c = is_array(g($b, 'colors')) ? $b['colors'] : []; foreach ($d['colors'] as $k => $v) $o['colors'][$k] = cleanHex(g($c, $k), $v);
  $o['menu'] = []; foreach (array_slice(array_values(is_array(g($b, 'menu')) ? $b['menu'] : []), 0, 8) as $it) { $h = cleanUrl(g($it, 'href', '')); $l = t2(g($it, 'label'), 40); if ($h !== '' && ($l['fr'] !== '' || $l['ar'] !== '')) $o['menu'][] = ['label' => $l, 'href' => $h]; }
  $f = is_array(g($b, 'footer')) ? $b['footer'] : [];
  $o['footer']['text'] = t2(g($f, 'text'), 400); $o['footer']['copyright'] = trim(str(g($f, 'copyright'), 120));
  foreach (array_slice(array_values(is_array(g($f, 'links')) ? $f['links'] : []), 0, 8) as $it) { $h = cleanUrl(g($it, 'href', '')); $l = t2(g($it, 'label'), 40); if ($h !== '' && ($l['fr'] !== '' || $l['ar'] !== '')) $o['footer']['links'][] = ['label' => $l, 'href' => $h]; }
  $so = is_array(g($f, 'social')) ? $f['social'] : []; foreach ($d['footer']['social'] as $k => $v) $o['footer']['social'][$k] = $k === 'whatsapp' ? preg_replace('/\D/', '', str(g($so, $k), 20)) : cleanUrl(g($so, $k, ''));
  foreach (array_slice(array_values(is_array(g($b, 'widgets')) ? $b['widgets'] : []), 0, 4) as $it) { $w = ['title' => t2(g($it, 'title'), 60), 'text' => t2(g($it, 'text'), 400)]; if ($w['title']['fr'] !== '' || $w['text']['fr'] !== '' || $w['title']['ar'] !== '' || $w['text']['ar'] !== '') $o['widgets'][] = $w; }
  $ct = is_array(g($b, 'contact')) ? $b['contact'] : [];
  $o['contact'] = ['phone' => preg_replace('/[^\d+ ]/', '', str(g($ct, 'phone'), 24)), 'email' => okEmail(g($ct, 'email')) ? $ct['email'] : '', 'address' => trim(str(g($ct, 'address'), 160))];
  return $o;
}
function loadSite() { $r = row("SELECT valeur FROM contenu_site WHERE cle='site_opts' AND langue='x'"); $v = $r ? json_decode($r['valeur'], true) : null; return is_array($v) ? array_replace_recursive(siteDefaults(), $v) : siteDefaults(); }
function okSlug($v) { return is_string($v) && preg_match('/^[a-z0-9][a-z0-9-]{0,59}\z/', $v); }
function mediaDir() {
  $d = __DIR__ . '/uploads'; if (!is_dir($d)) @mkdir($d, 0755, true);
  if (!is_file($d . '/.htaccess')) @file_put_contents($d . '/.htaccess', "Options -Indexes\n<FilesMatch \"\\.(php|phtml|phar|html?|js)$\">\nRequire all denied\n</FilesMatch>\n");
  return $d;
}

/* ---------- routes ---------- */
$m = $_SERVER['REQUEST_METHOD'];
$p = rtrim((string)parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');
if (strpos($p, '/api.php') === 0) $p = '/api' . substr($p, 8);
$ip = clientIp();

if ($m !== 'GET') {
  $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
  if ($origin !== '') { $h = parse_url($origin, PHP_URL_HOST); $pt = parse_url($origin, PHP_URL_PORT); $oh = $h . ($pt ? ':' . $pt : ''); if ($oh !== ($_SERVER['HTTP_HOST'] ?? '')) send(403, ['error' => 'origin']); }
  if (!preg_match('#application/json#', $_SERVER['CONTENT_TYPE'] ?? '') && $p !== '/api/logout' && !($p === '/api/admin/upload' && strpos($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data') === 0)) send(415, ['error' => 'json']);
}

/* --- SEO : pages produit / marque indexables, sitemap --- */
function seoH($v) { return htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function seoBase() { global $DATA; $c = is_file($DATA . '/site.php') ? include $DATA . '/site.php' : []; return siteUrl(is_array($c) ? $c : []); }
function seoImg($p, $base) { foreach (($p['imgs'] ?? []) as $u) if (is_string($u) && strpos($u, 'data:') !== 0 && $u !== '') return strpos($u, 'http') === 0 ? $u : $base . '/' . ltrim($u, '/'); return $base . '/icon-512.png'; }
function sl($fr, $ar) { return (($_GET['lang'] ?? '') === 'ar') ? $ar : $fr; }
function seoPage($code, $title, $desc, $canon, $img, $ld, $body) {
  $ar = sl(0, 1) === 1; $frU = rtrim(preg_replace('/([?&])lang=ar(&|$)/', '$1', $canon), '?&'); $arU = $frU . (strpos($frU, '?') === false ? '?' : '&') . 'lang=ar'; $canon = $ar ? $arU : $frU;
  $site = loadSite(); $name = $site['name'] ?: 'Rasha'; $base = seoBase();
  http_response_code($code); header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: ' . ($code === 200 ? 'public, max-age=300' : 'no-store')); secHeaders();
  $t = seoH($title); $d = seoH(mb_substr(trim(preg_replace('/\s+/', ' ', $desc)), 0, 200));
  echo '<!DOCTYPE html><html lang="' . ($ar ? 'ar" dir="rtl' : 'fr') . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . $t . '</title><meta name="description" content="' . $d . '">'
    . '<link rel="canonical" href="' . seoH($canon) . '"><link rel="alternate" hreflang="fr-TN" href="' . seoH($frU) . '"><link rel="alternate" hreflang="ar-TN" href="' . seoH($arU) . '"><link rel="alternate" hreflang="x-default" href="' . seoH($frU) . '"><meta name="theme-color" content="#fff6ec"><link rel="icon" href="/icon-192.png">'
    . '<meta property="og:type" content="' . ($ld && ($ld['@type'] ?? '') === 'Product' ? 'product' : 'website') . '"><meta property="og:site_name" content="' . seoH($name) . '"><meta property="og:locale" content="' . ($ar ? 'ar_TN' : 'fr_TN') . '"><meta property="og:locale:alternate" content="' . ($ar ? 'fr_TN' : 'ar_TN') . '"><meta property="og:title" content="' . $t . '"><meta property="og:description" content="' . $d . '"><meta property="og:url" content="' . seoH($canon) . '"><meta property="og:image" content="' . seoH($img) . '">'
    . '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="' . $t . '"><meta name="twitter:description" content="' . $d . '"><meta name="twitter:image" content="' . seoH($img) . '">'
    . ($ld ? '<script type="application/ld+json">' . str_replace('</', '<\/', J($ld)) . '</script>' : '')
    . '<style>body{margin:0;font:16px/1.55 "Source Sans 3",system-ui,sans-serif;background:#f5f4f0;color:#151515}a{color:inherit}header{display:flex;justify-content:space-between;align-items:center;padding:14px 5vw;background:#fff6ec}header a.lg{font-weight:900;font-size:1.3rem;text-decoration:none}main{max-width:1000px;margin:0 auto;padding:22px 5vw 60px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:28px}@media(max-width:720px){.grid{grid-template-columns:1fr}}img.pi{width:100%;border-radius:22px;background:#fff;aspect-ratio:1;object-fit:cover}h1{margin:.2em 0}.pr{font-size:1.6rem;font-weight:900}.btn{display:inline-block;background:#d9e021;border-radius:999px;padding:14px 26px;font-weight:900;text-decoration:none;margin:8px 8px 8px 0}.btn.g{background:#fff;border:2px solid #151515}.sm{color:#5a5a5a;font-size:.9rem}.st{color:#E0A100}.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px}.c{background:#fff;border-radius:18px;padding:12px;text-decoration:none}.c img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px}footer{padding:24px 5vw;background:#151515;color:#ddd;text-align:center}</style></head><body>'
    . '<header><a class="lg" href="/">' . seoH($name) . ' رشّة</a><nav><a href="/boutique/#/parfums">' . sl('Parfums', 'العطور') . '</a> · <a href="/boutique/#/marques">' . sl('Les marques', 'الماركات') . '</a></nav></header><main>' . $body . '</main><footer>© ' . seoH($name) . ' · ' . sl('Parfums de marques tunisiennes, livrés partout en Tunisie', 'عطور من ماركات تونسية، توصيل لكامل تونس') . '</footer></body></html>';
  exit;
}
if ($m === 'GET' && isset($_GET['_seo'])) {
  $kind = (string)$_GET['_seo']; $id = (string)($_GET['id'] ?? ''); $base = seoBase(); $G = loadG(); $cat = catalog(); $name = loadSite()['name'] ?: 'Rasha';
  if ($kind === 'produit') {
    $pr = null; foreach ($cat['products'] as $x) if ($x['id'] === $id) $pr = $x;
    if (!$pr) seoPage(404, sl('Parfum introuvable', 'العطر غير موجود') . ' | ' . $name, sl('Ce parfum n’est plus disponible.', 'هذا العطر لم يعد متوفرا.'), $base . '/boutique/#/parfums', $base . '/icon-512.png', null, '<h1>' . sl('Ce parfum n’est plus disponible', 'هذا العطر لم يعد متوفرا') . '</h1><p><a class="btn" href="/boutique/#/parfums">' . sl('Voir tous les parfums', 'شاهد كل العطور') . '</a></p>');
    $sh = null; foreach ($cat['shops'] as $x) if ($x['id'] === $pr['shop']) $sh = $x;
    $img = seoImg($pr, $base); $url = $base . '/produit/' . rawurlencode($pr['id']); $brand = $sh ? $sh['name'] : $pr['brand'];
    $price = number_format($pr['price'] / 1000, 3, '.', ''); $in = $pr['stock'] > 0;
    $desc = ($pr['desc'] ?: ($pr['name'] . sl(' de ', ' من ') . $brand . sl(', parfum tunisien', '، عطر تونسي'))) . ' — ' . $price . sl(' DT, paiement à la livraison.', ' د.ت، الدفع عند الاستلام.');
    $ld = ['@context' => 'https://schema.org', '@type' => 'Product', 'name' => $pr['name'], 'image' => [$img], 'description' => $pr['desc'] ?: $pr['name'], 'brand' => ['@type' => 'Brand', 'name' => $brand], 'sku' => $pr['id'], 'url' => $url,
      'offers' => ['@type' => 'Offer', 'priceCurrency' => 'TND', 'price' => $price, 'availability' => $in ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', 'url' => $url]];
    if (!empty($pr['rn'])) $ld['aggregateRating'] = ['@type' => 'AggregateRating', 'ratingValue' => $pr['ra'], 'reviewCount' => $pr['rn']];
    $notes = ''; foreach (['top' => sl('Notes de tête', 'نوتات القمة'), 'heart' => sl('Notes de cœur', 'نوتات القلب'), 'base' => sl('Notes de fond', 'نوتات القاعدة')] as $k => $lb) if (!empty($pr[$k])) $notes .= '<li><b>' . $lb . ' :</b> ' . seoH($pr[$k]) . '</li>';
    $rv = rows("SELECT rating,txt,who FROM avis WHERE pid=? AND status='ok' ORDER BY created DESC LIMIT 5", [$pr['id']]);
    $body = '<div class="grid"><img class="pi" src="' . seoH($img) . '" alt="' . seoH($pr['name']) . '"><div><p class="sm">' . seoH($brand) . ' · ' . (int)($pr['ml'] ?: 50) . ' ml</p><h1>' . seoH($pr['name']) . '</h1>'
      . (!empty($pr['rn']) ? '<p><span class="st">' . str_repeat('★', (int)round($pr['ra'])) . '</span> ' . seoH($pr['ra']) . '/5 (' . (int)$pr['rn'] . sl(' avis)', ' رأي)') . '</p>' : '')
      . '<p class="pr">' . number_format($pr['price'] / 1000, 3, ',', ' ') . sl(' DT', ' د.ت') . '</p><p>' . seoH($pr['desc']) . '</p>' . ($notes ? '<ul>' . $notes . '</ul>' : '')
      . '<p class="sm">' . ($in ? sl('En stock', 'متوفر') : sl('Épuisé', 'نفد')) . sl(' · Paiement à la livraison · Livraison partout en Tunisie', ' · الدفع عند الاستلام · التوصيل لكامل تونس') . '</p>'
      . '<a class="btn" href="/boutique/#/produit/' . seoH(rawurlencode($pr['id'])) . '">' . sl('Commander ce parfum', 'اطلب هذا العطر') . '</a><a class="btn g" href="https://wa.me/?text=' . seoH(rawurlencode($pr['name'] . ' – ' . $url)) . '" rel="noopener">' . sl('Partager sur WhatsApp', 'شارك عبر واتساب') . '</a>'
      . ($sh ? '<p><a href="/marque/' . seoH(rawurlencode($sh['id'])) . '">' . sl('Tous les parfums de ', 'كل عطور ') . seoH($brand) . '</a></p>' : '') . '</div></div>'
      . ($rv ? '<h2>' . sl('Avis des clients', 'آراء الحرفاء') . '</h2>' . implode('', array_map(function ($r) { return '<p><span class="st">' . str_repeat('★', (int)$r['rating']) . '</span> <b>' . seoH($r['who']) . '</b><br>' . seoH($r['txt']) . '</p>'; }, $rv)) : '');
    seoPage(200, $pr['name'] . ' – ' . $brand . ' | ' . $name, $desc, $url, $img, $ld, $body);
  }
  if ($kind === 'marque') {
    $sh = null; foreach ($cat['shops'] as $x) if ($x['id'] === $id) $sh = $x;
    if (!$sh) seoPage(404, sl('Marque introuvable', 'الماركة غير موجودة') . ' | ' . $name, sl('Cette marque n’est plus disponible.', 'هذه الماركة لم تعد متوفرة.'), $base . '/boutique/#/marques', $base . '/icon-512.png', null, '<h1>' . sl('Marque introuvable', 'الماركة غير موجودة') . '</h1><p><a class="btn" href="/boutique/#/marques">' . sl('Voir les marques', 'شاهد الماركات') . '</a></p>');
    $ps = array_values(array_filter($cat['products'], function ($x) use ($id) { return $x['shop'] === $id; }));
    $url = $base . '/marque/' . rawurlencode($id); $img = (!empty($sh['logo']) && strpos($sh['logo'], 'data:') !== 0) ? (strpos($sh['logo'], 'http') === 0 ? $sh['logo'] : $base . '/' . ltrim($sh['logo'], '/')) : ($ps ? seoImg($ps[0], $base) : $base . '/icon-512.png');
    $cards = implode('', array_map(function ($x) use ($base) { return '<a class="c" href="/produit/' . seoH(rawurlencode($x['id'])) . '"><img src="' . seoH(seoImg($x, $base)) . '" alt="' . seoH($x['name']) . '" loading="lazy"><b>' . seoH($x['name']) . '</b><br><span class="sm">' . number_format($x['price'] / 1000, 3, ',', ' ') . ' DT</span></a>'; }, $ps));
    $ld = ['@context' => 'https://schema.org', '@type' => 'Brand', 'name' => $sh['name'], 'url' => $url, 'logo' => $img];
    seoPage(200, $sh['name'] . sl(' : parfums tunisiens', ' : عطور تونسية') . ' | ' . $name, ($sh['about'] ?: sl('Découvrez les parfums de ', 'اكتشف عطور ') . $sh['name']) . sl(' — livraison partout en Tunisie, paiement à la livraison.', ' — التوصيل لكامل تونس والدفع عند الاستلام.'), $url, $img, $ld, '<h1>' . seoH($sh['name']) . '</h1><p>' . seoH($sh['about']) . '</p><div class="cards">' . $cards . '</div>');
  }
  if ($kind === 'sitemap') {
    header('Content-Type: application/xml; charset=utf-8'); header('Cache-Control: public, max-age=3600');
    $u = [[$base . '/', 1.0], [$base . '/boutique/', 0.9]];
    foreach ($cat['shops'] as $x) $u[] = [$base . '/marque/' . rawurlencode($x['id']), 0.7];
    foreach ($cat['products'] as $x) $u[] = [$base . '/produit/' . rawurlencode($x['id']), 0.8];
    foreach (rows('SELECT slug FROM pages WHERE published=1') as $x) $u[] = [$base . '/p/?s=' . rawurlencode($x['slug']), 0.5];
    echo '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">';
    foreach ($u as [$l, $pri]) { $alt = (strpos($l, '/produit/') !== false || strpos($l, '/marque/') !== false) ? '<xhtml:link rel="alternate" hreflang="fr-TN" href="' . seoH($l) . '"/><xhtml:link rel="alternate" hreflang="ar-TN" href="' . seoH($l . '?lang=ar') . '"/>' : ''; echo '<url><loc>' . seoH($l) . '</loc>' . $alt . '<priority>' . $pri . '</priority></url>'; }
    echo '</urlset>'; exit;
  }
  http_response_code(404); exit;
}

/* --- public --- */
if ($m === 'GET' && $p === '/api/catalog') { $G = loadG(); send(200, catalog()); }
if ($m === 'GET' && $p === '/api/cms') {
  $c = ['fr' => [], 'ar' => [], 'banner' => ['on' => false, 'fr' => '', 'ar' => '']];
  foreach (rows('SELECT * FROM contenu_site') as $r) {
    if (strpos($r['cle'], 'banner_') === 0) { $k = substr($r['cle'], 7); if ($k === 'on') $c['banner']['on'] = $r['valeur'] === '1'; else $c['banner'][$k] = $r['valeur']; }
    elseif (isset($c[$r['langue']]) && is_array($c[$r['langue']])) $c[$r['langue']][$r['cle']] = $r['valeur'];
  }
  foreach (['fr', 'ar'] as $l) if (!count($c[$l])) $c[$l] = new stdClass();
  send(200, $c);
}
if ($m === 'GET' && $p === '/api/site') { header('Cache-Control: public, max-age=60'); send(200, loadSite()); }
if ($m === 'POST' && $p === '/api/promo/check') {
  if (!rate('pro' . $ip, 40, 900000)) send(429, ['error' => 'rate']);
  $b = body();
  $r = withG(function () use ($b) { global $G; $snap = $G; $x = createOrder(g($b, 'buyer', []), g($b, 'groups'), null, str(g($b, 'code'), 24)); $G = $snap; return isset($x['err']) ? $x : ['disc' => $x['disc']]; });
  if (isset($r['err'])) send(400, ['error' => $r['err']]);
  send(200, ['disc' => $r['disc']]);
}
if ($m === 'GET' && $p === '/api/reviews') {
  $pid = str($_GET['pid'] ?? '', 40);
  $a = row("SELECT COUNT(*) n, AVG(rating) a FROM avis WHERE pid=? AND status='ok'", [$pid]);
  $l = rows("SELECT rating,txt,who,created FROM avis WHERE pid=? AND status='ok' ORDER BY created DESC LIMIT 20", [$pid]);
  send(200, ['n' => (int)$a['n'], 'avg' => $a['n'] ? round((float)$a['a'], 1) : 0, 'list' => $l]);
}
if ($m === 'POST' && $p === '/api/review') {
  if (!rate('rev' . $ip, 20, 3600000)) send(429, ['error' => 'rate']);
  $b = body(); $n = str(g($b, 'n'), 40); $ph = preg_replace('/\s/', '', str(g($b, 'p'), 12)); $pid = str(g($b, 'pid'), 40);
  $rt = (int)num(g($b, 'rating')); $tx = trim(str(g($b, 'text'), 500));
  if ($rt < 1 || $rt > 5) send(400, ['error' => 'bad']);
  $G = loadG(); $sub = null;
  foreach ($G['subs'] as $s) if (($s['order'] === $n || $s['id'] === $n) && ($s['buyer']['phone'] ?? '') === $ph && $s['status'] === 'delivered') foreach ($s['items'] as $it) if ($it['pid'] === $pid) { $sub = $s; }
  if (!$sub) send(403, ['error' => 'notdelivered']);
  $k = $sub['id'] . '|' . $pid;
  if (row('SELECT k FROM avis WHERE k=?', [$k])) send(409, ['error' => 'already']);
  $nm = trim(explode(' ', trim($sub['buyer']['name']))[0]);
  q('INSERT INTO avis(k,pid,shop,rating,txt,who,status,created) VALUES(?,?,?,?,?,?,?,?)', [$k, $pid, $sub['shop'], $rt, $tx, mb_substr($nm, 0, 30), 'ok', nowms()]);
  send(200, ['ok' => 1]);
}
if ($m === 'GET' && $p === '/api/pay/config') send(200, ['online' => (bool)payCfg(), 'wa' => (bool)waCfg()]);
if ($m === 'GET' && $p === '/api/pay/mock') {
  if (getenv('RASHA_PAY_MOCK') !== '1') send(404, ['error' => 'notfound']);
  $ref = (string)($_GET['ref'] ?? ''); q('UPDATE paiements SET mockpaid=1 WHERE ref=?', [$ref]);
  header('Location: /boutique/?pay=' . rawurlencode($ref)); exit;
}
if ($m === 'GET' && $p === '/api/pay/status') {
  if (!rate('pst' . $ip, 120, 900000)) send(429, ['error' => 'rate']);
  $ref = (string)($_GET['ref'] ?? ''); if (!preg_match('/^PAY-[a-f0-9]{20}\z/', $ref)) send(404, ['error' => 'notfound']);
  send(200, payFinalize($ref));
}
if (($m === 'GET' || $m === 'POST') && $p === '/api/pay/webhook') {
  /* on ne fait confiance à rien : on retrouve le paiement puis on le vérifie auprès du prestataire */
  $pid = (string)($_GET['payment_ref'] ?? $_GET['payment_id'] ?? ''); $b0 = $m === 'POST' ? body() : []; if ($pid === '') $pid = (string)g($b0, 'payment_ref', g($b0, 'payment_id', ''));
  if ($pid !== '') { $r = row('SELECT ref FROM paiements WHERE pid=?', [$pid]); if ($r) payFinalize($r['ref']); }
  send(200, ['ok' => 1]);
}
if ($m === 'POST' && $p === '/api/orders') {
  if (!rate('ord' . $ip, 30, 3600000)) send(429, ['error' => 'rate']);
  $b = body(); $cli = who('cli');
  if (g($b, 'pay') === 'online') {
    $c = payCfg(); if (!$c) send(400, ['error' => 'noonline']);
    $chk = withG(function () use ($b, $cli) {
      global $G; $snap = $G; $x = createOrder(g($b, 'buyer', []), g($b, 'groups'), $cli ? (int)$cli['s']['uid'] : null, str(g($b, 'code'), 24)); $G = $snap;
      if (isset($x['err'])) return $x; $amt = 0; foreach ($x['made'] as $mm) { $amt += $mm['fee']; foreach ($mm['items'] as $it) $amt += $it['price'] * $it['qty']; } return ['amount' => $amt];
    });
    if (isset($chk['err'])) send(400, ['error' => $chk['err']]);
    $ref = 'PAY-' . bin2hex(random_bytes(10));
    $pl = ['buyer' => g($b, 'buyer', []), 'groups' => g($b, 'groups'), 'code' => str(g($b, 'code'), 24), 'cid' => $cli ? (int)$cli['s']['uid'] : null];
    q('INSERT INTO paiements(ref,provider,pid,amount,status,payload,created) VALUES(?,?,?,?,?,?,?)', [$ref, $c['provider'], '', $chk['amount'], 'pending', json_encode($pl, JSON_UNESCAPED_UNICODE), nowms()]);
    $ini = payInit($c, $ref, $chk['amount'], 'Commande Rasha');
    if (!$ini) { q("UPDATE paiements SET status='failed', note='init' WHERE ref=?", [$ref]); send(502, ['error' => 'payfail']); }
    q('UPDATE paiements SET pid=? WHERE ref=?', [$ini['pid'], $ref]);
    send(200, ['pay' => ['ref' => $ref, 'url' => $ini['url']]]);
  }
  $r = withG(function () use ($b, $cli) { $x = createOrder(g($b, 'buyer', []), g($b, 'groups'), $cli ? (int)$cli['s']['uid'] : null, str(g($b, 'code'), 24)); if (!isset($x['err'])) ledgerOrder($x, 'cod'); return $x; });
  if (isset($r['err'])) send(400, ['error' => $r['err']]);
  foreach ($r['made'] as $mm) waEvent($mm, 'order_new');
  send(200, ['oid' => $r['oid'], 'shops' => array_map(function ($s) { return ['id' => $s['id'], 'shop' => $s['shop'], 'status' => $s['status']]; }, $r['made'])]);
}
if ($m === 'POST' && $p === '/api/track') {
  if (!rate('trk' . $ip, 40, 900000)) send(429, ['error' => 'rate']);
  $b = body(); $n = str(g($b, 'n'), 40); $ph = preg_replace('/\s/', '', str(g($b, 'p'), 12)); $G = loadG(); $out = [];
  foreach ($G['subs'] as $s) if (($s['order'] === $n || $s['id'] === $n) && ($s['buyer']['phone'] ?? '') === $ph) $out[] = trackView($s);
  send(200, ['orders' => $out]);
}
if ($m === 'GET' && $p === '/api/page') {
  $sl = (string)($_GET['s'] ?? ''); if (!okSlug($sl)) send(404, ['error' => 'notfound']);
  $pg = row('SELECT title,blocks FROM pages WHERE slug=? AND published=1', [$sl]); if (!$pg) send(404, ['error' => 'notfound']);
  $G = loadG(); $prods = [];
  foreach ($G['products'] as $pr) { $si = idx($G['shops'], 'id', $pr['shop'] ?? ''); if (!empty($pr['pub']) && $si >= 0 && !empty($G['shops'][$si]['active'])) $prods[] = ['id' => $pr['id'], 'name' => $pr['name'] ?? '', 'price' => $pr['price'] ?? 0, 'img' => (isset($pr['imgs'][0]) && is_string($pr['imgs'][0]) && preg_match('#^(data:image/|/|https?://)#', $pr['imgs'][0])) ? $pr['imgs'][0] : null, 'shop' => $G['shops'][$si]['name']]; }
  send(200, ['title' => $pg['title'], 'blocks' => json_decode($pg['blocks'], true) ?: [], 'products' => array_slice(array_reverse($prods), 0, 12)]);
}
/* --- clients --- */
if ($m === 'POST' && $p === '/api/client/signup') {
  if (!rate('cs' . $ip, 10, 3600000)) send(429, ['error' => 'rate']);
  $b = body(); $ph = preg_replace('/\s/', '', str(g($b, 'phone'), 12)); $em = strtolower(trim(str(g($b, 'email'), 120)));
  if (trim(str(g($b, 'name'))) === '' || !okPhone($ph) || ($em !== '' && !okEmail($em))) send(400, ['error' => 'bad']);
  if (!okPw(g($b, 'pw'))) send(400, ['error' => 'pwbad']);
  if (row('SELECT 1 FROM accounts WHERE phone=? OR email=?', [$ph, $em !== '' ? $em : '-'])) send(409, ['error' => 'takenpro']);
  if (row('SELECT 1 FROM clients WHERE phone=? OR (email IS NOT NULL AND email=?)', [$ph, $em !== '' ? $em : '-'])) send(409, ['error' => 'taken']);
  try { q('INSERT INTO clients(name,phone,email,hash,created) VALUES(?,?,?,?,?)', [trim(str($b['name'], 80)), $ph, $em !== '' ? $em : null, hashPw($b['pw']), nowms()]); }
  catch (PDOException $e) { send(409, ['error' => 'taken']); }
  newSession('cli', (int)$db->lastInsertId()); send(200, ['ok' => 1]);
}
if ($m === 'POST' && $p === '/api/client/login') {
  $b = body(); $id = preg_replace('/\s/', '', strtolower(str(g($b, 'id'), 120)));
  if (!rate('cl' . $ip . $id, 8)) send(429, ['error' => 'rate']);
  $c = row('SELECT * FROM clients WHERE phone=? OR email=?', [$id, $id]);
  $pw0 = str(g($b, 'pw'), 200);
  if (!$c || (!verifyPw($pw0, $c['hash']) && (trim($pw0) === $pw0 || !verifyPw(trim($pw0), $c['hash'])))) send(401, ['error' => 'loginbad']);
  newSession('cli', (int)$c['id']); send(200, ['ok' => 1]);
}
if ($m === 'GET' && $p === '/api/auth/config') send(200, ['google' => googleId()]);
if ($m === 'POST' && $p === '/api/google/verify') {
  if (!rate('gv' . $ip, 20, 3600000)) send(429, ['error' => 'rate']);
  $gu = googleVerify(g(body(), 'cred')); if (!$gu) send(401, ['error' => 'googlebad']);
  send(200, ['email' => $gu['email'], 'name' => $gu['name'], 'exists' => (bool)(row('SELECT 1 FROM accounts WHERE email=?', [$gu['email']]) || row('SELECT 1 FROM clients WHERE email=?', [$gu['email']]))]);
}
if ($m === 'POST' && $p === '/api/google') {
  if (!rate('gl' . $ip, 20, 3600000)) send(429, ['error' => 'rate']);
  $gu = googleVerify(g(body(), 'cred')); if (!$gu) send(401, ['error' => 'googlebad']);
  $a = row('SELECT id FROM accounts WHERE email=?', [$gu['email']]);
  if (!$a) send(404, ['error' => 'noacct', 'email' => $gu['email']]);
  newSession('pro', (int)$a['id']); send(200, ['ok' => 1]);
}
if ($m === 'POST' && $p === '/api/client/google') {
  if (!rate('gc' . $ip, 20, 3600000)) send(429, ['error' => 'rate']);
  $b = body(); $gu = googleVerify(g($b, 'cred')); if (!$gu) send(401, ['error' => 'googlebad']);
  if (row('SELECT 1 FROM accounts WHERE email=?', [$gu['email']])) send(409, ['error' => 'takenpro']);
  $c = row('SELECT id FROM clients WHERE email=?', [$gu['email']]);
  if ($c) { newSession('cli', (int)$c['id']); send(200, ['ok' => 1]); }
  $ph = preg_replace('/\s/', '', str(g($b, 'phone'), 12));
  if ($ph === '') send(200, ['need' => 'phone', 'name' => $gu['name']]);
  if (!okPhone($ph)) send(400, ['error' => 'bad']);
  if (row('SELECT 1 FROM clients WHERE phone=?', [$ph]) || row('SELECT 1 FROM accounts WHERE phone=?', [$ph])) send(409, ['error' => 'taken']);
  $nm = trim(str(g($b, 'name'), 80)) ?: ($gu['name'] ?: 'Client');
  try { q('INSERT INTO clients(name,phone,email,hash,created) VALUES(?,?,?,?,?)', [$nm, $ph, $gu['email'], hashPw(bin2hex(random_bytes(16)) . 'aA1'), nowms()]); } catch (PDOException $e) { send(409, ['error' => 'taken']); }
  newSession('cli', (int)$db->lastInsertId()); send(200, ['ok' => 1]);
}
if ($m === 'POST' && $p === '/api/forgot') {
  $b = body(); $id = preg_replace('/\s/', '', strtolower(str(g($b, 'id'), 120)));
  if (!rate('pf' . $ip, 5, 3600000)) send(429, ['error' => 'rate']);
  $a = $id !== '' ? row('SELECT id,name,email FROM accounts WHERE phone=? OR email=?', [$id, $id]) : null;
  if ($a && okEmail($a['email'] ?? '')) {
    $tok = bin2hex(random_bytes(24)); tfaPut('pr:' . substr(hash('sha256', $tok), 0, 32), ['c' => (int)$a['id'], 'k' => 'pro', 'exp' => nowms() + 3600000]);
    resetMail($a['email'], $a['name'], '/app/connexion?reset=', $tok);
  }
  send(200, ['ok' => 1]);
}
if ($m === 'POST' && $p === '/api/reset') {
  $b = body(); $tok = (string)g($b, 'token');
  if (!rate('pr' . $ip, 10, 3600000)) send(429, ['error' => 'rate']);
  if (!preg_match('/^[a-f0-9]{48}\z/', $tok)) send(400, ['error' => 'resetbad']);
  if (!okPw(g($b, 'pw'))) send(400, ['error' => 'pwbad']);
  $k = 'pr:' . substr(hash('sha256', $tok), 0, 32); $r = row('SELECT v FROM kv WHERE k=?', [$k]); $v = $r ? json_decode($r['v'], true) : null;
  if (!is_array($v) || ($v['exp'] ?? 0) < nowms() || ($v['k'] ?? '') !== 'pro') send(400, ['error' => 'resetbad']);
  q('UPDATE accounts SET hash=? WHERE id=?', [hashPw($b['pw']), (int)$v['c']]); q('DELETE FROM kv WHERE k=?', [$k]);
  q("DELETE FROM sessions WHERE kind='pro' AND uid=?", [(int)$v['c']]);
  send(200, ['ok' => 1]);
}
if ($m === 'POST' && $p === '/api/client/forgot') {
  $b = body(); $id = preg_replace('/\s/', '', strtolower(str(g($b, 'id'), 120)));
  if (!rate('cf' . $ip, 5, 3600000)) send(429, ['error' => 'rate']);
  $c = $id !== '' ? row('SELECT id,name,email FROM clients WHERE phone=? OR email=?', [$id, $id]) : null;
  if ($c && okEmail($c['email'] ?? '')) {
    $tok = bin2hex(random_bytes(24)); tfaPut('pr:' . substr(hash('sha256', $tok), 0, 32), ['c' => (int)$c['id'], 'exp' => nowms() + 3600000]);
    resetMail($c['email'], $c['name'], '/boutique/?reset=', $tok);
  }
  send(200, ['ok' => 1]);
}
if ($m === 'POST' && $p === '/api/client/reset') {
  $b = body(); $tok = (string)g($b, 'token');
  if (!rate('cr' . $ip, 10, 3600000)) send(429, ['error' => 'rate']);
  if (!preg_match('/^[a-f0-9]{48}\z/', $tok)) send(400, ['error' => 'resetbad']);
  if (!okPw(g($b, 'pw'))) send(400, ['error' => 'pwbad']);
  $k = 'pr:' . substr(hash('sha256', $tok), 0, 32); $r = row('SELECT v FROM kv WHERE k=?', [$k]); $v = $r ? json_decode($r['v'], true) : null;
  if (!is_array($v) || ($v['exp'] ?? 0) < nowms() || ($v['k'] ?? 'cli') !== 'cli') send(400, ['error' => 'resetbad']);
  q('UPDATE clients SET hash=? WHERE id=?', [hashPw($b['pw']), (int)$v['c']]); q('DELETE FROM kv WHERE k=?', [$k]);
  q("DELETE FROM sessions WHERE kind='cli' AND uid=?", [(int)$v['c']]);
  newSession('cli', (int)$v['c']); send(200, ['ok' => 1]);
}
if ($p === '/api/client/me') {
  $w = who('cli'); if (!$w) send(200, ['me' => null]);
  $c = row('SELECT id,name,phone,email FROM clients WHERE id=?', [$w['s']['uid']]); if (!$c) send(200, ['me' => null]);
  $G = loadG(); $out = [];
  foreach ($G['subs'] as $s) if ((($s['buyer']['cid'] ?? null) === (int)$c['id']) || ($s['buyer']['phone'] ?? '') === $c['phone']) $out[] = $s;
  usort($out, function ($a, $b) { return $b['at'] <=> $a['at']; });
  $c['id'] = (int)$c['id'];
  send(200, ['me' => $c, 'orders' => array_map('trackView', $out)]);
}
if ($m === 'POST' && $p === '/api/client/logout') { endSession('cli'); send(200, ['ok' => 1]); }
/* --- vendeurs / livreurs --- */
if ($m === 'POST' && $p === '/api/signup') {
  if (!rate('su' . $ip, 10, 3600000)) send(429, ['error' => 'rate']);
  $b = body(); $role = g($b, 'role'); $ph = preg_replace('/\s/', '', str(g($b, 'phone'), 12)); $em = strtolower(trim(str(g($b, 'email'), 120))); $e = is_array(g($b, 'entity')) ? $b['entity'] : [];
  if (!inList(['vendeur', 'livreur'], $role) || trim(str(g($e, 'name'))) === '' || !okPhone($ph) || !okEmail($em)) send(400, ['error' => 'acctbad']);
  $gu = g($b, 'gcred') ? googleVerify($b['gcred']) : null; $viaG = $gu && $gu['email'] === $em;
  if (g($b, 'gcred') && !$viaG) send(401, ['error' => 'googlebad']);
  if ($viaG) $b['pw'] = bin2hex(random_bytes(16)) . 'aA1';
  if (!okPw(g($b, 'pw'))) send(400, ['error' => 'pwbad']);
  if (row('SELECT 1 FROM accounts WHERE phone=? OR email=?', [$ph, $em]) || row('SELECT 1 FROM clients WHERE phone=? OR email=?', [$ph, $em])) send(409, ['error' => 'taken']);
  $hash = hashPw($b['pw']); $name = trim(str($e['name'], 80)); $gov = max(0, min(23, rnd0(num(g($e, 'gov')))));
  try {
    $aid = withG(function () use ($b, $role, $ph, $em, $e, $hash, $name, $gov) {
      global $G, $db;
      if ($role === 'vendeur') { $ref = nid('s'); $G['shops'][] = ['id' => $ref, 'name' => $name, 'gov' => $gov, 'plan' => 'gratuit', 'period' => 'month', 'trial' => nowms(), 'active' => false, 'about' => '', 'phone' => $ph, 'email' => $em, 'manager' => str(g($e, 'manager'), 80)]; }
      else { $ref = nid('d'); $cin = substr(preg_replace('/\D/', '', str(g($e, 'cin'), 8)), -2); $G['drivers'][] = ['id' => $ref, 'name' => $name, 'zones' => [$gov], 'pickup' => 0, 'delivery' => 0, 'available' => true, 'days' => 2, 'phone' => $ph, 'email' => $em, 'active' => false, 'ready' => false, 'commit' => false, 'cin' => '••••••' . $cin, 'cinOk' => true]; }
      q('INSERT INTO accounts(role,email,phone,name,hash,status,ref,plan,period,extra,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)', [$role, $em, $ph, $name, $hash, 'pending', $ref, 'gratuit', 'month', '{}', nowms()]);
      $aid = (int)$db->lastInsertId();
      foreach (array_slice(is_array(g($b, 'requests')) ? array_values($b['requests']) : [], 0, 20) as $rq) {
        $other = str($rq, 30);
        if ($role === 'vendeur') { $di = idx($G['drivers'], 'id', $other); if ($di >= 0 && !empty($G['drivers'][$di]['active'])) { $G['partners'][] = ['id' => nid('a'), 'shop' => $ref, 'driver' => $other, 'status' => 'pending', 'from' => 'shop']; noteTo('driver:' . $other, 'n_partner', $name); } }
        else { $si = idx($G['shops'], 'id', $other); if ($si >= 0 && !empty($G['shops'][$si]['active'])) { $G['partners'][] = ['id' => nid('a'), 'shop' => $other, 'driver' => $ref, 'status' => 'pending', 'from' => 'driver']; noteTo('shop:' . $other, 'n_partner', $name); } }
      }
      if ($role === 'vendeur' && !empty($e['self'])) {
        $od = nid('d'); $G['drivers'][] = ['id' => $od, 'name' => $name, 'zones' => [$gov], 'pickup' => 0, 'delivery' => 0, 'available' => true, 'days' => 1, 'phone' => $ph, 'email' => '', 'active' => true, 'ready' => true, 'commit' => true, 'own' => $ref, 'cinOk' => true];
        $G['partners'][] = ['id' => nid('a'), 'shop' => $ref, 'driver' => $od, 'status' => 'accepted', 'from' => 'shop'];
        $G['shops'][idx($G['shops'], 'id', $ref)]['self'] = true;
      }
      logj('system', 'signup', $role . ' ' . $ref);
      return $aid;
    });
  } catch (PDOException $ex) { send(409, ['error' => 'taken']); }
  newSession('pro', $aid); send(200, ['ok' => 1]);
}
if ($m === 'POST' && $p === '/api/login') {
  $b = body(); $id = preg_replace('/\s/', '', strtolower(str(g($b, 'id'), 120)));
  if (!rate('lg' . $ip . $id, 8)) send(429, ['error' => 'rate']);
  $a = row('SELECT * FROM accounts WHERE email=? OR phone=?', [$id, $id]);
  if (!$a || !verifyPw(str(g($b, 'pw'), 200), $a['hash'])) send(401, ['error' => 'loginbad']);
  newSession('pro', (int)$a['id']); send(200, ['ok' => 1]);
}
if ($m === 'POST' && $p === '/api/logout') { endSession('pro'); send(200, ['ok' => 1]); }
if ($p === '/api/state') {
  $w = who('pro'); if (!$w) send(401, ['error' => 'auth']);
  $a = row('SELECT * FROM accounts WHERE id=?', [$w['s']['uid']]); if (!$a) send(401, ['error' => 'auth']);
  if ($m === 'PUT') { $b = body(); withG(function () use ($a, $b) { mergeFrom($a, g($b, 'D')); }); }
  $G = loadG();
  send(200, ['D' => viewFor(row('SELECT * FROM accounts WHERE id=?', [$a['id']]))]);
}
/* --- administration --- */
if (strpos($p, '/api/admin/') === 0) {
  /* Secours : déposez un fichier vide « reset-admin.txt » dans racha-data/ (par FTP) pour effacer le compte admin
     et les blocages d'essais ; le prochain passage sur /connexion-admin/ permet d'en créer un nouveau. */
  if (is_file($DATA . '/reset-admin.txt')) {
    q('DELETE FROM admins'); q("DELETE FROM sessions WHERE kind='adm'"); q('DELETE FROM rl');
    @unlink($DATA . '/reset-admin.txt'); logj('system', 'admin_reset', $ip);
  }
  $A = row('SELECT * FROM admins WHERE id=1');
  if ($p === '/api/admin/status') send(200, ['setup' => !$A, 'auth' => (bool)who('adm')]);
  if ($m === 'POST' && $p === '/api/admin/login') {
    $b = body(); $em = strtolower(trim(str(g($b, 'em'), 120)));
    if (!$A) {
      if (!okEmail($em) || !okPw(g($b, 'pw'), 12)) send(400, ['error' => 'weak']);
      try { q('INSERT INTO admins(id,email,hash) VALUES(1,?,?)', [$em, hashPw($b['pw'])]); } catch (PDOException $e) { send(409, ['error' => 'taken']); }
      logj($em, 'admin_setup', $ip); newSession('adm', 1); send(200, ['ok' => 1]);
    }
    if (!rate('ad' . $ip, 10)) send(429, ['error' => 'rate']);
    if ($em !== $A['email'] || !verifyPw(str(g($b, 'pw'), 200), $A['hash'])) { logj('?', 'admin_fail', $ip); send(401, ['error' => 'loginbad']); }
    $tf = tfaGet();
    if ($tf) {
      $code = str(g($b, 'code'), 20); if ($code === '') send(200, ['need2fa' => 1]);
      if (!tfaVerify($tf, $code)) { logj('?', 'admin_2fa_fail', $ip); send(401, ['error' => 'code2fa']); }
    }
    newSession('adm', 1); logj($em, 'admin_login', $ip); send(200, ['ok' => 1]);
  }
  if (!who('adm')) send(401, ['error' => 'auth']);
  if ($p === '/api/admin/2fa') {
    $tf = tfaGet();
    if ($m === 'GET') send(200, ['on' => (bool)$tf, 'recovery' => $tf ? count($tf['rec'] ?? []) : 0]);
    if ($m === 'POST') {
      $b = body(); $act = (string)g($b, 'action');
      if ($act === 'setup') {
        if ($tf) send(409, ['error' => 'already']);
        $sec = b32enc(random_bytes(20)); tfaPut('admin2fa_pending', ['secret' => $sec, 'at' => nowms()]);
        send(200, ['secret' => $sec, 'uri' => 'otpauth://totp/Rasha:' . rawurlencode($A['email']) . '?secret=' . $sec . '&issuer=Rasha&digits=6&period=30']);
      }
      if ($act === 'enable') {
        if ($tf) send(409, ['error' => 'already']);
        $r = row('SELECT v FROM kv WHERE k=?', ['admin2fa_pending']); $pd = $r ? json_decode($r['v'], true) : null;
        if (!is_array($pd) || ($pd['at'] ?? 0) < nowms() - 1800000) send(400, ['error' => 'expired']);
        if (!rate('tfa' . $ip, 10)) send(429, ['error' => 'rate']);
        $c = totpCheck($pd['secret'], g($b, 'code')); if (!$c) send(401, ['error' => 'code2fa']);
        $codes = []; $hs = []; for ($i = 0; $i < 8; $i++) { $x = bin2hex(random_bytes(4)); $codes[] = substr($x, 0, 4) . '-' . substr($x, 4); $hs[] = hash('sha256', $x); }
        tfaPut('admin2fa', ['secret' => $pd['secret'], 'last' => $c, 'rec' => $hs]); q('DELETE FROM kv WHERE k=?', ['admin2fa_pending']);
        logj('admin', '2fa_on', $ip); send(200, ['ok' => 1, 'codes' => $codes]);
      }
      if ($act === 'disable') {
        if (!$tf) send(200, ['ok' => 1]);
        if (!rate('tfa' . $ip, 10)) send(429, ['error' => 'rate']);
        if (!verifyPw(str(g($b, 'pw'), 200), $A['hash']) || !tfaVerify($tf, g($b, 'code'))) send(401, ['error' => 'loginbad']);
        q('DELETE FROM kv WHERE k=?', ['admin2fa']); logj('admin', '2fa_off', $ip); send(200, ['ok' => 1]);
      }
    }
    send(400, ['error' => 'bad']);
  }
  if ($m === 'POST' && $p === '/api/admin/logout') { endSession('adm'); send(200, ['ok' => 1]); }
  if ($m === 'GET' && $p === '/api/admin/overview') {
    $G = loadG();
    $accs = rows('SELECT id,role,email,phone,name,status,ref,plan,created FROM accounts ORDER BY id DESC');
    foreach ($accs as &$ac) $ac['id'] = (int)$ac['id']; unset($ac);
    $prods = array_map(function ($x) { return ['id' => $x['id'], 'shop' => $x['shop'], 'name' => $x['name'], 'pub' => $x['pub'] ?? false, 'stock' => $x['stock'] ?? 0, 'price' => $x['price'] ?? 0, 'desc' => $x['desc'] ?? '', 'ml' => $x['ml'] ?? 50, 'cat' => $x['cat'] ?? 'mixte', 'img' => (isset($x['imgs'][0]) && strpos($x['imgs'][0], 'data:') !== 0) ? $x['imgs'][0] : '', 'imgs' => array_values(array_filter($x['imgs'] ?? [], function ($u) { return strpos($u, 'data:') !== 0; }))]; }, $G['products']);
    $comm = []; foreach ($G['shops'] as $sh0) { $r0 = row('SELECT COUNT(*) n, COALESCE(SUM(amount),0) s FROM commissions WHERE shop_id=? AND paid=0 AND reversed=0 AND amount>0', [$sh0['id']]); $t0 = row('SELECT COUNT(*) n, COALESCE(SUM(amount),0) s FROM commissions WHERE shop_id=? AND reversed=0', [$sh0['id']]); $comm[] = ['shop' => $sh0['id'], 'freeUntil' => $sh0['freeUntil'] ?? null, 'paused' => $sh0['paused'] ?? null, 'dueN' => (int)$r0['n'], 'due' => (int)$r0['s'], 'totalN' => (int)$t0['n'], 'total' => (int)$t0['s']]; }
    send(200, ['commissions' => $comm, 'accounts' => $accs, 'shops' => $G['shops'], 'drivers' => $G['drivers'], 'products' => $prods, 'subs' => $G['subs'], 'subpay' => $G['subpay'],
      'promos' => array_map(function ($o) { unset($o['phones']); return $o; }, is_array($G['promos'] ?? null) ? $G['promos'] : []), 'reviews' => rows('SELECT k,pid,rating,txt,who,status,created FROM avis ORDER BY created DESC LIMIT 100'), 'wa' => ['on' => (bool)waCfg(), 'queue' => rows('SELECT id,phone,tpl,status,tries,err,created FROM wa_queue ORDER BY id DESC LIMIT 15')], 'payments' => rows('SELECT ref,provider,amount,status,note,oid,created FROM paiements ORDER BY created DESC LIMIT 200'), 'payOnline' => (bool)payCfg(), 'clients' => (int)q('SELECT COUNT(*) FROM clients')->fetchColumn(), 'journal' => rows('SELECT * FROM journal ORDER BY id DESC LIMIT 50')]);
  }
  if ($m === 'POST' && $p === '/api/admin/account') {
    $b = body(); $a = row('SELECT * FROM accounts WHERE id=?', [num(g($b, 'id'))]); if (!$a) send(404, ['error' => 'notfound']);
    $act = g($b, 'action'); if (!inList(['approve', 'refuse', 'suspend', 'reactivate'], $act)) send(400, ['error' => 'bad']);
    withG(function () use ($a, $act) {
      global $G;
      $key = $a['role'] === 'vendeur' ? 'shops' : 'drivers'; $ei = idx($G[$key], 'id', $a['ref']);
      if ($act === 'approve' || $act === 'reactivate') { q("UPDATE accounts SET status='approved' WHERE id=?", [$a['id']]); if ($ei >= 0) $G[$key][$ei]['active'] = true; if ($act === 'approve') noteTo(($a['role'] === 'vendeur' ? 'shop:' : 'driver:') . $a['ref'], 'n_acct', $a['name']); if ($act === 'approve' && $a['role'] === 'vendeur' && $ei >= 0) shopFree($G['shops'][$ei]); if ($ei >= 0 && $act === 'reactivate') unset($G[$key][$ei]['paused']); }
      else { q('UPDATE accounts SET status=? WHERE id=?', [$act === 'refuse' ? 'refused' : 'suspended', $a['id']]); if ($ei >= 0) $G[$key][$ei]['active'] = false; }
      logj('admin', $act, $a['role'] . ' ' . $a['ref']);
    });
    send(200, ['ok' => 1]);
  }
  if ($m === 'POST' && $p === '/api/admin/commission') {
    $b = body(); $sid = str(g($b, 'shop'), 40);
    $res = withG(function () use ($sid) {
      global $G; $si = idx($G['shops'], 'id', $sid); if ($si < 0) return ['err' => 'nf'];
      q('UPDATE commissions SET paid=1, paid_at=? WHERE shop_id=? AND paid=0', [nowms(), $sid]);
      $sh = &$G['shops'][$si];
      if (($sh['paused'] ?? '') === 'billing') { unset($sh['paused']); $ai = row("SELECT status FROM accounts WHERE ref=? AND role='vendeur'", [$sid]); if ($ai && $ai['status'] === 'approved') $sh['active'] = true; }
      logj('admin', 'commission_paid', $sid); return ['ok' => 1];
    });
    if (isset($res['err'])) send(404, ['error' => 'notfound']);
    send(200, ['ok' => 1]);
  }
  if ($m === 'POST' && $p === '/api/admin/subpay') {
    $b = body(); $act = g($b, 'action'); if (!inList(['confirm', 'reject'], $act)) send(400, ['error' => 'bad']);
    $r = withG(function () use ($b, $act) {
      global $G;
      $i = idx($G['subpay'], 'id', g($b, 'id')); if ($i < 0) return false;
      if ($act === 'confirm') {
        $G['subpay'][$i]['status'] = 'confirmed'; $sp = $G['subpay'][$i]; $si = idx($G['shops'], 'id', $sp['shop']);
        if ($si >= 0) { $G['shops'][$si]['plan'] = $sp['pack']; $G['shops'][$si]['period'] = $sp['period']; q('UPDATE accounts SET plan=?,period=? WHERE ref=?', [$sp['pack'], $sp['period'], $sp['shop']]); }
      } else $G['subpay'][$i]['status'] = 'rejected';
      logj('admin', 'subpay_' . $act, $G['subpay'][$i]['id']); return true;
    });
    if (!$r) send(404, ['error' => 'notfound']);
    send(200, ['ok' => 1]);
  }
  if ($m === 'GET' && $p === '/api/admin/pages') send(200, ['pages' => rows('SELECT slug,title,published,updated FROM pages ORDER BY updated DESC')]);
  if ($m === 'GET' && $p === '/api/admin/page') {
    $sl = (string)($_GET['s'] ?? ''); $pg = okSlug($sl) ? row('SELECT slug,title,blocks,published FROM pages WHERE slug=?', [$sl]) : null; if (!$pg) send(404, ['error' => 'notfound']);
    send(200, ['slug' => $pg['slug'], 'title' => $pg['title'], 'published' => (int)$pg['published'], 'blocks' => json_decode($pg['blocks'], true) ?: []]);
  }
  if ($m === 'PUT' && $p === '/api/admin/page') {
    $b = body(); $sl = (string)g($b, 'slug'); if (!okSlug($sl)) send(400, ['error' => 'slug']);
    $title = trim(str(g($b, 'title'), 150)); if ($title === '') $title = $sl;
    q('INSERT INTO pages(slug,title,blocks,published,updated) VALUES(?,?,?,?,?) ON CONFLICT(slug) DO UPDATE SET title=excluded.title', [$sl, $title, '[]', 0, nowms()]);
    q('UPDATE pages SET title=?, blocks=?, published=?, updated=? WHERE slug=?', [$title, J(cleanBlocks(g($b, 'blocks'))), !empty($b['published']) ? 1 : 0, nowms(), $sl]);
    logj('admin', 'page', $sl); send(200, ['ok' => 1]);
  }
  if ($m === 'DELETE' && $p === '/api/admin/page') { $sl = (string)($_GET['s'] ?? ''); if (okSlug($sl)) { q('DELETE FROM pages WHERE slug=?', [$sl]); logj('admin', 'page_del', $sl); } send(200, ['ok' => 1]); }
  if ($m === 'GET' && $p === '/api/admin/media') {
    $d = mediaDir(); $o = []; foreach (glob($d . '/*.{jpg,png,webp,gif}', GLOB_BRACE) ?: [] as $f) $o[] = ['url' => '/uploads/' . basename($f), 'at' => filemtime($f)];
    usort($o, function ($a, $b) { return $b['at'] <=> $a['at']; }); send(200, ['files' => array_slice($o, 0, 200)]);
  }
  if ($m === 'DELETE' && $p === '/api/admin/media') {
    $f = basename((string)($_GET['f'] ?? '')); $fp = mediaDir() . '/' . $f;
    if (preg_match('/^[\w\-]{6,60}\.(jpg|png|webp|gif)\z/', $f) && is_file($fp)) { @unlink($fp); logj('admin', 'media_del', $f); }
    send(200, ['ok' => 1]);
  }
  if ($m === 'POST' && $p === '/api/admin/upload') {
    $f = $_FILES['f'] ?? null; if (!$f || $f['error'] !== UPLOAD_ERR_OK || $f['size'] > 3000000) send(400, ['error' => 'file']);
    $info = @getimagesize($f['tmp_name']); $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'][$info['mime'] ?? ''] ?? null;
    if (!$ext || $info[0] > 6000 || $info[1] > 6000) send(400, ['error' => 'type']);
    $name = bin2hex(random_bytes(8)) . '.' . $ext; if (!move_uploaded_file($f['tmp_name'], mediaDir() . '/' . $name)) send(500, ['error' => 'server']);
    logj('admin', 'upload', $name); send(200, ['url' => '/uploads/' . $name]);
  }
  if ($m === 'POST' && $p === '/api/admin/payment') {
    $b = body(); $ref = (string)g($b, 'ref'); if (g($b, 'action') !== 'handled') send(400, ['error' => 'bad']);
    q("UPDATE paiements SET status='refunded' WHERE ref=? AND status='review'", [$ref]); logj('admin', 'pay_handled', $ref); send(200, ['ok' => 1]);
  }
  if ($m === 'POST' && $p === '/api/admin/promo') {
    $b = body(); $code = strtoupper(trim(str(g($b, 'code'), 20)));
    $kind = g($b, 'kind') === 'fix' ? 'fix' : 'pct'; $val = (int)rnd0(num(g($b, 'val')));
    if (!preg_match('/^[A-Z0-9]{3,20}\z/', $code) || $val < 1 || ($kind === 'pct' && $val > 100) || $val > 1000000) send(400, ['error' => 'bad']);
    $min = max(0, (int)rnd0(num(g($b, 'min')))); $max = max(0, (int)rnd0(num(g($b, 'max')))); $exp = max(0, (int)rnd0(num(g($b, 'exp'))));
    $shop = str(g($b, 'shop'), 40);
    $r = withG(function () use ($code, $kind, $val, $min, $max, $exp, $shop) {
      global $G; if ($shop !== '' && idx($G['shops'], 'id', $shop) < 0) return ['err' => 'bad'];
      if (!is_array($G['promos'] ?? null)) $G['promos'] = [];
      $new = ['code' => $code, 'kind' => $kind, 'val' => $val, 'min' => $min, 'max' => $max, 'exp' => $exp, 'shop' => $shop, 'on' => true, 'used' => 0, 'phones' => []];
      foreach ($G['promos'] as $k => $o) if ($o['code'] === $code) { $new['used'] = $o['used'] ?? 0; $new['phones'] = $o['phones'] ?? []; $new['on'] = !empty($o['on']); $G['promos'][$k] = $new; return ['ok' => 1]; }
      if (count($G['promos']) >= 200) return ['err' => 'bad'];
      $G['promos'][] = $new; return ['ok' => 1];
    });
    if (isset($r['err'])) send(400, ['error' => 'bad']);
    logj('admin', 'promo', $code); send(200, ['ok' => 1]);
  }
  if ($m === 'PUT' && $p === '/api/admin/promo') {
    $b = body(); $code = strtoupper(str(g($b, 'code'), 20)); $on = !empty(g($b, 'on'));
    withG(function () use ($code, $on) { global $G; foreach (($G['promos'] ?? []) as $k => $o) if ($o['code'] === $code) $G['promos'][$k]['on'] = $on; });
    logj('admin', 'promo_toggle', $code . ($on ? ' on' : ' off')); send(200, ['ok' => 1]);
  }
  if ($m === 'DELETE' && $p === '/api/admin/promo') {
    $code = strtoupper(str($_GET['code'] ?? '', 20));
    withG(function () use ($code) { global $G; $G['promos'] = array_values(array_filter($G['promos'] ?? [], function ($o) use ($code) { return $o['code'] !== $code; })); });
    logj('admin', 'promo_del', $code); send(200, ['ok' => 1]);
  }
  if ($m === 'PUT' && $p === '/api/admin/review') {
    $b = body(); $st = g($b, 'status') === 'hidden' ? 'hidden' : 'ok';
    q('UPDATE avis SET status=? WHERE k=?', [$st, str(g($b, 'k'), 80)]); logj('admin', 'review_' . $st, str(g($b, 'k'), 80)); send(200, ['ok' => 1]);
  }
  if ($m === 'DELETE' && $p === '/api/admin/review') { q('DELETE FROM avis WHERE k=?', [str($_GET['k'] ?? '', 80)]); logj('admin', 'review_del', str($_GET['k'] ?? '', 80)); send(200, ['ok' => 1]); }
  if ($m === 'GET' && $p === '/api/admin/site') send(200, loadSite());
  if ($m === 'PUT' && $p === '/api/admin/site') {
    $o = cleanSite(body());
    q('INSERT INTO contenu_site(cle,langue,valeur) VALUES(?,?,?) ON CONFLICT(cle,langue) DO UPDATE SET valeur=excluded.valeur', ['site_opts', 'x', json_encode($o, JSON_UNESCAPED_UNICODE)]);
    logj('admin', 'site', ''); send(200, ['ok' => 1]);
  }
  if ($m === 'GET' && $p === '/api/admin/clients') {
    $cl = rows('SELECT id,name,phone,email,created FROM clients ORDER BY id DESC LIMIT 1000'); $G = loadG();
    foreach ($cl as &$c) { $c['id'] = (int)$c['id']; $n = 0; $sum = 0; foreach ($G['subs'] as $s) if ((int)($s['buyer']['cid'] ?? 0) === $c['id'] && !inList(['cancelled', 'refused', 'failed'], $s['status'] ?? '')) { $n++; foreach ($s['items'] as $it) $sum += $it['price'] * $it['qty']; } $c['orders'] = $n; $c['spent'] = $sum; } unset($c);
    send(200, ['clients' => $cl]);
  }
  if ($m === 'DELETE' && $p === '/api/admin/client') { $id = (int)($_GET['id'] ?? 0); if ($id > 0) { q('DELETE FROM sessions WHERE kind=? AND uid=?', ['cli', $id]); q('DELETE FROM clients WHERE id=?', [$id]); logj('admin', 'client_del', (string)$id); } send(200, ['ok' => 1]); }
  if ($m === 'POST' && $p === '/api/admin/profile') {
    $b = body(); $A2 = row('SELECT * FROM admins WHERE id=1');
    if (!verifyPw(str(g($b, 'current'), 200), $A2['hash'])) send(401, ['error' => 'loginbad']);
    $em = strtolower(trim(str(g($b, 'em'), 120))); if ($em !== '' && !okEmail($em)) send(400, ['error' => 'email']);
    if ($em !== '') q('UPDATE admins SET email=? WHERE id=1', [$em]);
    if (g($b, 'pw', '') !== '') { if (!okPw($b['pw'], 12)) send(400, ['error' => 'weak']); q('UPDATE admins SET hash=? WHERE id=1', [hashPw($b['pw'])]); }
    logj('admin', 'profile', ''); send(200, ['ok' => 1]);
  }
  if ($m === 'POST' && $p === '/api/admin/product') {
    $b = body(); $nm = trim(str(g($b, 'name'), 120)); if ($nm === '') send(400, ['error' => 'bad']);
    $r = withG(function () use ($b, $nm) {
      global $G; $si = idx($G['shops'], 'id', (string)g($b, 'shop')); if ($si < 0) return null;
      $id = nid('p');
      $G['products'][] = ['id' => $id, 'shop' => $G['shops'][$si]['id'], 'name' => $nm, 'brand' => $G['shops'][$si]['name'], 'cat' => 'mixte', 'fam' => 'floral', 'conc' => 'Eau de parfum', 'ml' => 50, 'desc' => '', 'price' => max(0, min(100000000, (int)g($b, 'price', 0))), 'stock' => max(0, min(100000, (int)g($b, 'stock', 0))), 'top' => '', 'heart' => '', 'base' => '', 'prep' => 48, 'commit' => true, 'pub' => false, 'imgs' => [], 'rv' => 0];
      logj('admin', 'product_new', $id); return $id;
    });
    if (!$r) send(404, ['error' => 'shop']); send(200, ['ok' => 1, 'id' => $r]);
  }
  if ($m === 'PUT' && $p === '/api/admin/order') {
    $B = body(); $oid = (string)g($B, 'id'); $st = (string)g($B, 'status');
    if (!inList(['new', 'accepted', 'preparing', 'ready', 'delivered', 'failed', 'cancelled', 'returned'], $st)) send(400, ['error' => 'bad']);
    $res = withG(function () use ($oid, $st) {
      global $G;
      $i = idx($G['subs'], 'id', $oid); if ($i < 0) return ['err' => 'nf'];
      $c = &$G['subs'][$i]; $was = $c['status'] ?? 'new';
      if ($was === $st) return ['ok' => 1];
      $nowDead = inList(['cancelled', 'refused', 'failed', 'returned'], $st);
      $e = subTransition($c, $st, true); if ($e) return ['err' => $e];
      if ($nowDead) { $c['mission'] = null; $c['reason'] = 'admin'; }
      noteTo('shop:' . $c['shop'], 'n_admin', $c['id']); if (!empty($c['driver'])) noteTo('driver:' . $c['driver'], 'n_admin', $c['id']);
      if ($st === 'accepted') waEvent($c, 'order_confirmed'); elseif ($st === 'delivered') waEvent($c, 'order_delivered'); elseif ($nowDead) waEvent($c, 'order_cancelled');
      return ['ok' => 1];
    });
    if (isset($res['err'])) send($res['err'] === 'nf' ? 404 : 409, ['error' => $res['err']]);
    logj('admin', 'order', $oid . ':' . $st); send(200, ['ok' => 1]);
  }
  if ($m === 'PUT' && $p === '/api/admin/product') {
    $b = body(); $id = (string)g($b, 'id');
    $r = withG(function () use ($b, $id) {
      global $G; $i = idx($G['products'], 'id', $id); if ($i < 0) return false;
      if (isset($b['price'])) $G['products'][$i]['price'] = max(0, min(100000000, (int)$b['price']));
      if (isset($b['stock'])) $G['products'][$i]['stock'] = max(0, min(100000, (int)$b['stock']));
      if (isset($b['pub'])) $G['products'][$i]['pub'] = (bool)$b['pub'];
      if (isset($b['name'])) $G['products'][$i]['name'] = trim(str($b['name'], 120));
      if (isset($b['desc'])) $G['products'][$i]['desc'] = trim(str($b['desc'], 1200));
      if (isset($b['ml'])) $G['products'][$i]['ml'] = max(1, min(2000, (int)$b['ml']));
      if (isset($b['cat']) && in_array($b['cat'], ['femme', 'homme', 'mixte', 'enfant'], true)) $G['products'][$i]['cat'] = $b['cat'];
      if (isset($b['imgs']) && is_array($b['imgs'])) { $im = []; foreach (array_slice(array_values($b['imgs']), 0, 4) as $u) { $u = (string)$u; if (cleanMedia($u) !== '' || okImg($u)) $im[] = $u; } $G['products'][$i]['imgs'] = $im; }
      logj('admin', 'product', $id); return true;
    });
    if (!$r) send(404, ['error' => 'notfound']); send(200, ['ok' => 1]);
  }
  if ($m === 'DELETE' && $p === '/api/admin/product') {
    $id = (string)($_GET['id'] ?? '');
    $r = withG(function () use ($id) { global $G; $i = idx($G['products'], 'id', $id); if ($i < 0) return false; array_splice($G['products'], $i, 1); logj('admin', 'product_del', $id); return true; });
    if (!$r) send(404, ['error' => 'notfound']); send(200, ['ok' => 1]);
  }
  if ($m === 'PUT' && $p === '/api/admin/cms') {
    $b = body();
    foreach (['fr', 'ar'] as $l) if (is_array(g($b, $l))) foreach ($b[$l] as $k => $v) if (preg_match('/^[a-z_0-9]{1,20}\z/', (string)$k))
      q('INSERT INTO contenu_site(cle,langue,valeur) VALUES(?,?,?) ON CONFLICT(cle,langue) DO UPDATE SET valeur=excluded.valeur', [(string)$k, $l, str($v, 400)]);
    $bn = is_array(g($b, 'banner')) ? $b['banner'] : [];
    foreach ([['banner_on', !empty($bn['on']) ? '1' : '0'], ['banner_fr', str(g($bn, 'fr'), 140)], ['banner_ar', str(g($bn, 'ar'), 140)]] as [$k, $v])
      q('INSERT INTO contenu_site(cle,langue,valeur) VALUES(?,?,?) ON CONFLICT(cle,langue) DO UPDATE SET valeur=excluded.valeur', [$k, 'fr', $v]);
    logj('admin', 'cms'); send(200, ['ok' => 1]);
  }
  send(404, ['error' => 'notfound']);
}
send(404, ['error' => 'notfound']);
