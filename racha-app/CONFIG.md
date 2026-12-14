# Racha رشّة — Mise en ligne sur rasha-store.com (Node + SQLite)

Un seul programme (`server/server.js`) sert **tout** : le site, l'espace des marques et livreurs (`/app/`), l'administration (`/connexion-admin/`) et l'API. La base est **SQLite** : un seul fichier, `server/data/racha.db`, créé automatiquement. Aucune installation de base de données, aucune dépendance à télécharger.

## Prérequis
* Un hébergement qui exécute **Node.js 22.13 ou plus récent** (VPS, ou hébergeur « Node.js app » : Hostinger, o2switch, Render, Railway, Fly.io…).
  Un hébergement uniquement PHP/WordPress ne convient pas.
* Votre domaine `rasha-store.com` pointé vers cet hébergement (HTTPS obligatoire).

## Étapes (≈ 20 minutes)
1. Envoyez le dossier `server/` sur l'hébergement (FTP, Git ou ZIP).
2. Dans le dossier : `node server.js` (ou, sur un panneau « Node.js app » : fichier de démarrage `server.js`, version Node 22+).
   Le serveur écoute sur le port de la variable `PORT` (3000 par défaut).
3. Gardez-le allumé : `pm2 start server.js --name racha` puis `pm2 save && pm2 startup` (sur un VPS), ou laissez le panneau le gérer.
4. HTTPS : placez Nginx/Caddy (ou le proxy de l'hébergeur) devant le port et transmettez l'en-tête `X-Forwarded-Proto: https`. Exemple Caddy :
   ```
   rasha-store.com, www.rasha-store.com {
     reverse_proxy localhost:3000
   }
   ```
5. Ouvrez `https://rasha-store.com/connexion-admin/` : à la **première visite** vous créez le compte super administrateur (e-mail + mot de passe de 12 caractères minimum). Faites-le tout de suite, avant de communiquer l'adresse.
6. Testez : inscrivez une marque via « Rejoindre Racha », validez-la dans l'admin (« Comptes à valider »), publiez un parfum depuis `/app/`, puis commandez depuis le site avec un autre téléphone.

## Sauvegarde et mise à jour
* **Sauvegarde** : copiez `data/racha.db` (et `racha.db-wal` s'il existe) chaque jour. Pour une copie propre : `sqlite3 data/racha.db ".backup sauvegarde.db"`.
* **Mise à jour** : remplacez `server.js` et `public/`, gardez `data/`, relancez le programme.
* Variables possibles : `PORT`, `DATA_DIR` (dossier de la base), `PUBLIC_DIR`.

## Ce que fait la base SQLite
Comptes vendeurs/livreurs (mots de passe chiffrés scrypt avec sel), comptes clients, administrateur, sessions (cookie HttpOnly), boutiques, produits (images comprimées), livreurs, partenariats, colis, notifications, déclarations de paiement d'abonnement, textes du site (CMS), journal d'actions.
Règles appliquées **côté serveur** : un vendeur ne modifie que sa boutique ; prix, frais de livraison et contenu d'un colis ne se modifient plus après la commande ; le stock est décompté à la commande ; 10 produits et 10 livraisons par mois maximum en formule gratuite ; seuls les comptes validés par l'admin sont visibles ; une formule payante ne s'active qu'après confirmation du paiement par l'admin.

## Reste à faire plus tard (honnêteté)
* Pas de paiement en ligne : espèces au livreur. Flouci, RIB, mentions légales : à brancher.
* WhatsApp / SMS : non envoyés (les notifications restent dans l'application).
* Photo de la carte d'identité du livreur : non téléversée (seuls les 2 derniers chiffres sont gardés).
* Double authentification de l'admin : à ajouter avant un fort trafic.
* SQLite convient très bien pour démarrer (des milliers de commandes). Si le trafic explose, la migration vers PostgreSQL (`db/schema.sql`) est prévue.
