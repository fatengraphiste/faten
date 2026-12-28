# Racha رشّة — mettre le site en ligne sur OVH (hébergement mutualisé, sans Node.js)

Ce dossier contient **tout le site** : boutique, application mobile (`/app/`), espace admin (`/connexion-admin/`) et la partie serveur en **PHP + SQLite**. Rien d'autre à acheter : pas de base MySQL, pas de Node.js. Le tout pèse moins de 1 Mo (votre espace : 100 Mo).

---

## 0. Base de données MySQL (offre OVH avec base de données) — recommandé

Avec votre nouvelle offre, utilisez MySQL plutôt que le fichier SQLite :

1. Espace client OVH → **Hébergements → Bases de données → Créer une base de données** (MySQL). Notez : **nom de la base**, **utilisateur**, **mot de passe**, et le **serveur** (du type `xxxx.mysql.db` ou `localhost`).
2. Dans le dossier **`racha-data`** (à côté de `www`), copiez `config.php.example` sous le nom **`config.php`** et remplissez vos 4 valeurs (hôte, nom, utilisateur, mot de passe).
3. C'est tout : **les tables se créent toutes seules** au premier accès (pas d'import à faire). Vérifiez `https://rasha-store.com/api/catalog` → `{"shops":[],"products":[]}`.
4. Sans `config.php`, le site retombe sur SQLite (`racha.db`). Avec `config.php`, il n'utilise que MySQL.
5. Sauvegarde : depuis phpMyAdmin (OVH) → Exporter la base.

Note : le fichier `config.php` contient un mot de passe : il reste dans `racha-data`, jamais dans `www`.

---

## 1. Avant de commencer (2 minutes)

1. Espace client OVH → votre hébergement → onglet **FTP-SSH** : notez
   - le **serveur FTP** (du type `ftp.cluster129.hosting.ovh.net`),
   - le **login FTP** (le mot de passe est celui que vous avez défini ; sinon « Changer le mot de passe »).
2. Vérifiez la **version de PHP** de votre site (dans la configuration du site / Multisite) : **8.1 ou plus** conseillé, 7.4 au minimum.
3. Onglet **SSL** : le certificat de `rasha-store.com` doit être actif (vous avez « SSL 2/2 » : c'est bon).

## 2. Envoyer les fichiers par FTP (FileZilla)

1. Dans FileZilla : menu **Serveur → Forcer l'affichage des fichiers cachés** (indispensable, sinon vous ne verrez pas `.htaccess`).
2. Connexion : hôte = serveur FTP, utilisateur = login FTP, mot de passe, port 21.
3. Sur le serveur vous voyez un dossier **`www`**. À côté de lui (au même niveau, pas dedans), créez un dossier vide **`racha-data`** (il contiendra la base de données, hors de portée du public).
4. Dézippez `racha-site-ovh.zip` sur votre ordinateur. Envoyez **tout le contenu du dossier `www/` du ZIP** dans le dossier **`www`** du serveur. Acceptez de **remplacer** le fichier `index.html` par défaut d'OVH.
   Vous devez voir dans `www` : `index.html`, `api.php`, `.htaccess`, `app/`, `connexion-admin/`, `icon-192.png`, `icon-512.png`, `robots.txt`, `sitemap.xml`.
5. Si OVH affiche une page d'attente (« site en construction »), supprimez-la : le fichier `index.php` éventuel dans `www`.

## 3. Vérifier que ça marche

Ouvrez dans le navigateur :

| Adresse | Résultat attendu |
|---|---|
| `https://rasha-store.com/` | Le site, avec le message au premier visiteur |
| `https://rasha-store.com/api/catalog` | `{"shops":[],"products":[]}` |
| `https://rasha-store.com/app/` | L'application mobile |
| `https://rasha-store.com/connexion-admin/` | La page de création du compte admin |

Si `/api/catalog` affiche `{"error":"db"}` : le serveur n'arrive pas à écrire la base. Vérifiez que le dossier `racha-data` existe à côté de `www` (clic droit → Attributs du fichier → 755), ou à défaut que `www` est accessible en écriture. Si vous voyez le code PHP au lieu du JSON, la version de PHP n'est pas activée pour ce site.

## 4. Créer le compte administrateur

Allez sur `https://rasha-store.com/connexion-admin/`. **La première personne qui s'y connecte crée le compte admin** : faites-le tout de suite, avec un mot de passe d'au moins 12 caractères (lettres et chiffres), que vous ne partagez avec personne.

## 5. Forcer le HTTPS (une fois que tout marche)

Ouvrez `www/.htaccess` (clic droit → Voir/Modifier dans FileZilla) et retirez les `#` devant les deux lignes `RewriteCond` / `RewriteRule` indiquées en haut du fichier. Enregistrez.

## 6. Tester Racha

1. Créez un compte **vendeur** et un compte **livreur** depuis le site (« Rejoindre Racha »).
2. Dans `/connexion-admin/`, onglet comptes : **approuvez** les deux.
3. Le vendeur publie un produit ; le livreur règle ses zones et ses tarifs ; ils se mettent en partenariat.
4. Passez une commande depuis le site public, puis suivez-la.

## 8 bis. Nouvelle administration (barre latérale)

Rubriques : **Tableau de bord** (chiffres, graphique des colis, à traiter, stock bas) · **Boutique** (Commandes, Produits, Livraisons, Abonnements) · **Utilisateurs** (Comptes à valider, Vendeurs, Livreurs, Clients) · **Contenu** (Pages, Médias, Textes et bannière) · **Apparence > Personnaliser** · **Réglages et profil**.

- **Produits** : créer, modifier (nom, prix, stock, contenance, catégorie, description, 4 photos), publier/masquer, supprimer, pour toutes les marques.
- **Clients** : liste avec nombre de commandes et montant dépensé, recherche, suppression.
- **Apparence** : logo, logo clair, icône du site, 7 couleurs, liens de menu supplémentaires, texte de pied de page, liens, réseaux sociaux, 4 widgets de texte. Les changements s'appliquent à l'accueil, à la boutique et aux pages.
- **Réglages** : nom du site, slogan, contact (affiché en pied de page), changement d'e-mail et de mot de passe de l'administrateur.

## 8 ter. Paiement en ligne (Flouci ou Konnect)

Le paiement à la livraison reste le choix par défaut. Pour proposer aussi le paiement en ligne :

1. Créez un compte marchand chez **Flouci** (developers.flouci.com) ou **Konnect** et récupérez vos clés.
2. Dans `racha-data/` (hors de `www`), copiez `paiement.php.example` sous le nom **`paiement.php`** et remplissez-le (fournisseur, adresse du site, clés). Ces clés restent sur le serveur, jamais dans le navigateur.
3. Konnect : indiquez aussi l'adresse `https://votre-site/api/pay/webhook` dans leur tableau de bord (Flouci : rien de plus).
4. C'est tout : le choix « Payer en ligne » apparaît à la commande. Supprimez `paiement.php` pour le désactiver.

Sécurité : la commande n'est créée et marquée « payée » qu'après vérification du paiement **auprès du prestataire** (montant compris), jamais sur la seule foi du retour dans le navigateur. Un paiement reçu mais dont la commande est devenue impossible (stock épuisé entre-temps) apparaît « À vérifier » dans le tableau de bord : remboursez-le depuis le tableau de bord du prestataire. Pour un colis payé en ligne, l'application livreur affiche « ne rien encaisser » et le règlement vendeur ne compte pas ces espèces.
À tester d'abord avec le mode test (« sandbox ») de Konnect ou les clés de test Flouci. Je n'ai pas pu tester avec de vrais comptes Flouci/Konnect.

## 8 quater. Promotions et avis clients

- **Promotions** (menu Boutique) : codes en pourcentage ou en montant fixe, achat minimum, nombre d'utilisations, date de fin, marque concernée. La remise est prélevée sur le prix des parfums de la marque (jamais sur la livraison) et apparaît comme une ligne négative : factures et règlements restent justes. Un même numéro de téléphone ne peut utiliser un code qu'une fois.
- **Avis clients** : seul un client dont la colis est **livré** peut noter (1 à 5 étoiles + texte), une fois par produit, depuis « Suivre ma commande ». La note moyenne s'affiche sur les fiches et les cartes. Vous pouvez masquer ou supprimer un avis (Avis clients).

## 8 quinquies. Référencement (SEO) et partage

- Chaque parfum a une **page indexable** `https://rasha-store.com/produit/<id>` (titre, description, prix, photo, note, données structurées Google « Product ») et chaque marque `/marque/<id>`. Ces adresses sont celles que le bouton **Partager** (WhatsApp, Facebook, copier le lien) de la fiche produit envoie : l'aperçu du lien affiche la photo, le nom et le prix.
- **`/sitemap.xml`** est généré automatiquement (accueil, boutique, marques, produits, pages publiées). `robots.txt` le déclare déjà.
- À faire une fois : créez un compte **Google Search Console**, ajoutez `rasha-store.com`, puis envoyez `https://rasha-store.com/sitemap.xml`. Activez aussi la redirection HTTPS dans `.htaccess` (lignes commentées en haut) et choisissez une seule adresse (avec ou sans www) pour éviter les doublons.
- Pour que les liens et le sitemap portent toujours le bon domaine, créez `racha-data/site.php` contenant `<?php return ['site_url' => 'https://rasha-store.com'];` (à défaut, le domaine de la requête est utilisé).
- Ajoutez une photo à chaque parfum : sans photo, l'aperçu de partage affiche le logo.

## 8 sexies. WhatsApp

**Sans rien configurer** : un bouton WhatsApp flottant apparaît sur le site (il utilise le numéro WhatsApp saisi dans Apparence > Personnaliser > Pied de page > Réseaux), et les applications vendeur/livreur ont un lien « WhatsApp » à côté du téléphone du client, avec un message prêt à envoyer.

**Messages automatiques de suivi** (API WhatsApp Business Cloud de Meta, payante au-delà du quota gratuit) :
1. Créez un compte Meta Business, ajoutez un numéro WhatsApp Business, puis créez un **utilisateur système** et un jeton permanent.
2. Dans le gestionnaire WhatsApp, créez et faites approuver ces 5 modèles (catégorie « Utilitaire », langue français, 2 variables : {{1}} = prénom, {{2}} = numéro de commande) :
   - `rasha_commande_recue` : « Bonjour {{1}}, Rasha a bien reçu votre commande {{2}}. La marque la prépare. »
   - `rasha_commande_confirmee` : « Bonjour {{1}}, la marque a confirmé votre commande {{2}}. »
   - `rasha_commande_en_route` : « Bonjour {{1}}, votre commande {{2}} est en route. Préparez le montant en espèces. »
   - `rasha_commande_livree` : « Bonjour {{1}}, votre commande {{2}} est livrée. Merci et bonne dégustation olfactive ! »
   - `rasha_commande_annulee` : « Bonjour {{1}}, votre commande {{2}} n'a pas pu être honorée. Contactez-nous pour toute question. »
3. Copiez `whatsapp.php.example` sous le nom `racha-data/whatsapp.php` et remplissez `token` et `phone_id`.
4. À la commande, le client voit une case **« Recevoir le suivi sur WhatsApp »** (décochée par défaut) : aucun message n'est envoyé sans cet accord. Le tableau de bord montre les derniers envois et les échecs.

Les messages partent après la réponse au client (jusqu'à 3 essais). Je n'ai pas pu tester avec l'API réelle de Meta : essayez d'abord avec votre propre numéro.

## 8 septies. Double authentification de l'administrateur (2FA)

Réglages et profil > **Double authentification** > « Activer la 2FA » : ajoutez le compte dans Google Authenticator, Microsoft Authenticator ou Authy en **saisie manuelle** avec la clé affichée (ou via le lien sur téléphone), saisissez le code à 6 chiffres, puis **notez les 8 codes de secours** (affichés une seule fois, chacun ne sert qu'une fois).
Ensuite, chaque connexion demande le mot de passe **puis** le code. Un code déjà utilisé est refusé. Pour désactiver : mot de passe + code (ou code de secours).
**Téléphone perdu et plus de codes de secours ?** Dans phpMyAdmin, ouvrez la table `kv` et supprimez la ligne dont `k` vaut `admin2fa` : la 2FA est désactivée, reconnectez-vous avec le mot de passe puis réactivez-la.
Limites : pas de QR code (saisie manuelle de la clé) ; la clé est stockée dans la base, protégez l'accès à phpMyAdmin.

## 8 octies. Alertes par e-mail (vendeurs et livreurs)

Les notifications ne sont **jamais obligatoires** (web, ordinateur ou application mobile) : un bandeau « Recommandé » propose de les activer, avec un bouton « Plus tard ». Sans notifications, les alertes (nouvelle commande, compte activé, colis modifié, partenariat) arrivent **par e-mail** à l'adresse du compte, en français et en derja. Elles restent aussi visibles dans l'application.
L'envoi utilise la fonction `mail()` de PHP de l'hébergement OVH (expéditeur `noreply@votre-domaine`). Si les e-mails n'arrivent pas, vérifiez les courriers indésirables, puis demandez à OVH l'activation de l'envoi de mails depuis PHP ou configurez un SMTP. Je n'ai pas pu tester l'envoi réel depuis ce serveur de test.

## 8 nonies. Mot de passe oublié (clients)

Sur « Mon compte > Connexion », le lien « Mot de passe oublié ? » envoie un e-mail avec un lien valable 1 heure (usage unique) vers `/boutique/?reset=…`. Le message de confirmation est identique que le compte existe ou non. Les comptes clients sans e-mail ne peuvent pas utiliser cette voie. L'envoi passe par `mail()` de PHP (voir 8 octies).

## 8 decies. Connexion avec Google et mot de passe oublié (vendeurs et livreurs)

**Mot de passe oublié** : l'application Rasha Pro a un lien « Mot de passe oublié ? » sur l'écran de connexion. Un e-mail contient un lien valable 1 heure (`/app/?reset=…`, usage unique). Les sessions ouvertes du compte sont fermées après le changement.

**Connexion avec Google** (clients, vendeurs, livreurs) : les boutons n'apparaissent qu'une fois configurés.
1. Console Google Cloud > APIs et services > Identifiants > « Créer des identifiants » > **ID client OAuth**, type « Application Web ».
2. « Origines JavaScript autorisées » : `https://rasha-store.com` (et `https://www.rasha-store.com` si utilisé). Aucune URI de redirection n'est nécessaire.
3. Écran de consentement : nom Rasha, e-mail d'assistance, publier l'application (sinon seuls les testeurs peuvent se connecter).
4. Copiez `google.php.example` en `racha-data/google.php` et collez l'ID client. L'ID client est public ; il n'y a **aucun secret** à stocker.
Fonctionnement : le jeton Google est vérifié côté serveur (application, e-mail vérifié, expiration). Un compte existant avec la même adresse e-mail est connecté ; sinon un client est créé (le téléphone est demandé), et un vendeur ou livreur crée son compte avec e-mail et nom préremplis, sans mot de passe. Les règles restent : un e-mail = un seul rôle ; les comptes vendeur et livreur restent à valider par l'administration.
Limite : Google refuse la connexion dans les WebView ; elle fonctionne dans le navigateur (site et `/app/`), mais peut échouer dans l'APK Android. Utilisez alors l'e-mail et le mot de passe. Non testé avec un vrai compte Google (test simulé seulement).

## 8. Gérer le site depuis l'admin (façon WordPress)

Dans `https://rasha-store.com/connexion-admin/` :
- **Pages (éditeur)** : créez une page (adresse + titre), ajoutez des blocs (bandeau, titre, paragraphe, image, image + texte, bannière photo, bouton, cartes colorées, citation / avis, questions fréquentes, chiffres clés, galerie, liste à puces, contact appel/WhatsApp/e-mail, parfums de la boutique, mascotte, séparateur, espace), réordonnez avec ↑ ↓ ou en glissant, dupliquez, supprimez. Chaque texte existe en français et en arabe/derja. Un aperçu s'affiche à côté ; cochez **Publiée** puis **Enregistrer**. La page est visible sur `https://rasha-store.com/p/?s=adresse-de-la-page`.
- **Images** : bouton « Téléverser » (JPG, PNG, WebP, GIF, 3 Mo max) ou « Médiathèque ». Les fichiers vont dans `www/uploads/` (dossier créé automatiquement : si OVH refuse, créez-le par FTP avec les droits 755).
- **Commandes** : tous les colis avec recherche (n° colis, client, téléphone, marque) et filtre par statut, chiffres clés, détail (client, adresse, articles, livreur, somme à encaisser), changement de statut (acceptée, en préparation, prête, livrée, échec, annulée). Une annulation remet le stock et prévient la marque et le livreur ; un colis livré ou annulé ne peut plus être modifié. Bouton « Exporter CSV » (ouvrable dans Excel).
- **Catalogue** : tous les parfums de toutes les marques : modifier le nom, le prix (DT), le stock, publier/masquer, supprimer. Enregistrement automatique.
- **Textes et bannière** : textes de l'accueil de la boutique et bandeau d'annonce.

Sécurité : seul l'administrateur connecté peut modifier ; le contenu des pages est affiché sans HTML ni script (aucune injection possible) ; les liens `javascript:` sont refusés ; les images sont vérifiées et le dossier `uploads` n'exécute aucun code.

## 7. Sauvegarde

Le fichier **`racha-data/racha.db`** contient tout (comptes, produits, commandes). Téléchargez-le par FTP régulièrement. Pour repartir de zéro (tests terminés) : supprimez ce fichier, il sera recréé vide.

## Dépannage

- **Je n'arrive plus à me connecter à l'admin** : après 6 essais en 15 minutes (même réussis), la connexion est bloquée pendant un moment. Pour tout débloquer tout de suite : par FTP, créez un fichier **vide** nommé `reset-admin.txt` dans le dossier `racha-data`. Ouvrez ensuite `/connexion-admin/` : le compte admin est effacé et vous en créez un nouveau (les comptes vendeurs, livreurs, produits et commandes ne sont pas touchés). Le fichier disparaît tout seul.
- **« Erreur du serveur (code 500) »** : ouvrez le fichier `racha-data/erreurs.log` (téléchargez-le par FTP) : il dit pourquoi. Envoyez-moi ses dernières lignes.
- **Vendeur/livreur qui ne peut pas se connecter** : vérifiez qu'il a bien été **approuvé** dans l'admin.

## Ce que cette version ne fait pas encore

- Pas de paiement en ligne (paiement à la livraison seulement) ; abonnements confirmés à la main par l'admin.
- Pas d'envoi d'e-mails, de SMS ni de WhatsApp.
- Pas de photo de CIN envoyée ; pas de double authentification pour l'admin.
- La photo de flacon par défaut (`produit-defaut.jpg`) n'est pas fournie : un flacon gris s'affiche à la place. Envoyez-la dans `www/` quand vous l'avez.
- L'hébergement mutualisé convient **pour tester** et pour démarrer avec peu de trafic. Quand l'activité grandit, passer sur un petit VPS avec la version Node (`racha-site-rasha-store.zip`) sera plus solide.

## 8 undecies. Nouvelle navigation (accueil, pages partenaires, applications par rôle, boutique par zone)

- **Accueil** : fond sobre avec les mascottes qui flottent, titre et deux boutons (Découvrir les parfums / Comment ça marche). Plus de vidéo : le dossier `hero/` n'existe plus.
- **Deux pages dédiées** : `/devenir-marque/` et `/devenir-livreur/` (avantages, étapes, téléchargement de l'application Android, version web, questions fréquentes, « Postuler en ligne »). Le formulaire de candidature n'est donc plus mélangé à la connexion : « Postuler en ligne » ouvre l'inscription, « J'ai déjà un compte » ouvre la connexion.
- **Une application par rôle** : `/app/?only=vendeur` (Rasha Marque) et `/app/?only=livreur` (Rasha Livreur). Le rôle est mémorisé, l'inscription est verrouillée sur ce rôle, un compte de l'autre type est refusé avec un message clair, et chaque version a son propre manifeste (`manifest-vendeur.webmanifest`, `manifest-livreur.webmanifest`) pour s'installer sur l'écran d'accueil. Les deux utilisent la même base de données et le super admin gère tout.
- **Boutique** : à l'entrée on choisit son gouvernorat ; il est mémorisé, affiché en haut (« Livraison à … / Changer ») et sert à n'afficher que les parfums livrables chez le client (case « Livrables chez moi », désactivable). La zone est aussi pré-remplie à la commande.
- **Rubrique Parfums** : carrousel (grande carte centrale, cartes latérales, flèches, points, titre géant, encart « Votre sélection »). Sans photo, un flacon aux couleurs de la carte est dessiné automatiquement.
- Limite : les fichiers APK séparés (marque / livreur) doivent être construits avec Android Studio ; en attendant, l'APK existant ouvre l'application et les versions web ci-dessus s'installent comme des applications.

## 8 duodecies. Connexion de l'application, en-tête commun, localisation

- **`/app`** : écran « Vous êtes… » avec, pour chaque rubrique (Vendeur, Livreur), deux boutons : **Connexion** et **S'inscrire**.
- **`/app/connexion`** : page de connexion (règle ajoutée dans `.htaccess` : `RewriteRule ^app/connexion$ app/index.html`). La **déconnexion** renvoie vers cette page. Les e-mails « mot de passe oublié » des vendeurs/livreurs pointent désormais vers `/app/connexion?reset=…`.
- **En-tête** : même en-tête (logo, menu, bouton Devenir livreur, langue, compte, panier, menu mobile) sur l'accueil, la boutique et les deux pages partenaires. Les pages sont en pleine largeur avec 5 % de marge à gauche et à droite.
- **Localisation** : sur Parfums et Marques, une fenêtre au fond flouté propose « Utiliser ma position » (le navigateur demande l'autorisation ; la position est convertie en gouvernorat dans le navigateur et n'est jamais envoyée ni enregistrée) ou le choix manuel du gouvernorat. L'en-tête `Permissions-Policy` autorise maintenant la géolocalisation du site (`geolocation=(self)`).
- Après la mise en ligne, videz le cache du navigateur ou rouvrez l'app une fois : l'ancienne version peut rester en mémoire (le service worker passe en v24).

## 8 terdecies. Registre des commandes, retours et cache Cloudflare

- **Tables créées automatiquement au premier appel de l'API** (aucune action sur phpMyAdmin) : `orders` (commande parente), `sub_orders` (un colis par boutique), `order_items` (avec `unit_price_snapshot`, le prix figé), `commissions` et `stock_movements`. Elles sont écrites dans la **même transaction** que la décrémentation du stock : si une ligne échoue, rien n'est enregistré.
- Les commandes passées **avant** cette mise à jour restent dans l'ancien stockage et n'apparaissent pas dans ces tables (pas de reprise automatique).
- **Statuts d'un colis** : new → accepted → preparing → ready → delivered ; failed ; cancelled ; refused ; **returned** (nouveau). Une transition invalide est refusée (par exemple new → delivered, ou rouvrir un colis annulé). Le livreur ne peut que livrer ou déclarer un échec.
- **Commission Rasha (1,750 DT)** : enregistrée uniquement quand le colis passe à `delivered`. Si un colis livré est ensuite `returned`, la commission est marquée annulée.
- **Stock** : réintégré automatiquement à l'annulation ou au refus. Après un échec de livraison, il ne l'est qu'au passage à `returned` (bouton « Colis retourné : remettre en stock », ou « sans remise en stock » si le flacon est abîmé). Chaque mouvement est tracé dans `stock_movements`, sans double réintégration.
- **SEO** : chaque page produit et marque existe en français et en arabe (`?lang=ar`, balises `hreflang`, `og:locale`, `dir="rtl"`), et `/sitemap.xml` déclare les deux versions.
- **Cloudflare** (règles dans `.htaccess`) : pas de cache sur `/api/`, `/connexion-admin/`, `/admin/`, `/checkout` et `/vendor/` (`Cache-Control: private, no-store` et `CDN-Cache-Control: no-store`) ; `/app/` n'est jamais mis en cache par Cloudflare ; images et polices en cache 30 jours. Dans Cloudflare, ne créez aucune règle « Cache Everything » sur ces chemins.
- Test automatique : `sh tests/orders-flow.sh` (22 vérifications).

## 8 quaterdecies. Commission Rasha : 2 mois gratuits, puis 1,750 DT

- **La commission reste de 1,750 DT par colis livré.** Elle n'est comptée qu'au passage du colis à « livré ».
- **2 mois 100 % gratuits** : la période court à partir de l'approbation de la boutique (60 jours). Pendant ce temps, chaque colis livré enregistre une commission de 0 DT. Les boutiques déjà actives avant cette mise à jour reçoivent leurs 60 jours à partir de leur première activité après la mise en ligne.
- **Après les 2 mois** : chaque colis livré enregistre 1,750 DT à encaisser par Rasha. Si une commission reste impayée plus de **7 jours**, la boutique est **mise en pause automatiquement** (ses parfums disparaissent de la boutique, le vendeur voit un message). Ce délai se règle avec la constante `RASHA_PAUSE_DAYS` en haut de `ovh/api.php`.
- **Côté admin** (onglet des paiements) : tableau « Commissions Rasha » avec la date de fin de gratuité, les colis facturés, le montant à encaisser et l'état. Le bouton « Commission reçue » marque tout comme payé et remet la boutique en ligne.
- Un colis retourné après livraison voit sa commission annulée. Les factures de l'app ne comptent que les colis facturables (les colis gratuits n'ont pas de facture).
- Test automatique : `sh tests/commission-flow.sh`.
