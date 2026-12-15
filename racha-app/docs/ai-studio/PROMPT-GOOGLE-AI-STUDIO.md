# Prompt complet pour Google AI Studio (mode « Build »)

> **Comment l'utiliser**
> 1. Ouvrez **aistudio.google.com → Build**, choisissez une application **full-stack (Node/Express)**.
> 2. Joignez le fichier `racha-mascottes-et-logo.svg` (logo + 25 expressions de mascottes) et, si vous l'avez, la photo du flacon `produit-defaut.jpg`.
> 3. Collez **tout ce qui est entre les deux lignes « ===== »** ci-dessous dans la zone de prompt.
> 4. Si la réponse est trop longue pour une seule génération, collez d'abord les parties 0 à 4 (« Génère d'abord le socle »), puis les parties 5 à 9 en second message.

=====  DÉBUT DU PROMPT  =====

# Mission

Construis **« Racha رشّة »** : une place de marché tunisienne de **parfums de marques tunisiennes**, multi-vendeurs, avec livraison par des livreurs indépendants et **paiement en espèces à la livraison**. Domaine : **rasha-store.com**. Application **web responsive + PWA** (pas d'APK, pas de Google Play). Sur téléphone, le site doit ressembler **exactement à une application mobile**.

Technique : **Node.js 22 + Express + SQLite** (module intégré `node:sqlite`, ou `better-sqlite3`), un seul serveur qui sert le site, l'application des marques/livreurs, l'administration et l'API JSON. Front en **HTML/CSS/JS vanilla** (ou Vite + React si tu préfères, mais sans dépendance lourde). Aucune clé secrète dans le navigateur. Tout le texte de l'interface est **bilingue : français + arabe tunisien (derja), avec bascule FR/عربي et RTL complet**.

Répondre et commenter le code en **français**.

# 0. Règles non négociables

1. **Jamais** le mot « démo » ni « version de démonstration » dans l'interface. Pas de données factices, pas de comptes pré-remplis, pas de faux identifiants. Au premier lancement la boutique est **vide** et le premier visiteur sait pourquoi (voir §4).
2. **Un compte = un seul rôle** : vendeur (marque), livreur, client, ou super administrateur. Un e-mail ou un numéro utilisé par un rôle est refusé pour un autre.
3. **Un colis par boutique** : une commande contenant des parfums de 2 boutiques crée 2 colis.
4. **Argent en millimes** (entiers). Affichage : `89,000 DT`. Jamais de nombres à virgule flottante pour l'argent.
5. **Frais de service Racha : 1,750 DT par colis livré** (pas par colis commandé).
6. **Paiement à la livraison** : le livreur encaisse en espèces. **Aucun paiement en ligne.** Un statut « payé » n'existe que lorsque l'administrateur (ou le serveur) l'a confirmé : jamais déclaré seul par le navigateur.
7. **Mots de passe** : hachés côté serveur avec **scrypt + sel aléatoire** ; jamais en clair, jamais dans le navigateur. Session = cookie `HttpOnly; SameSite=Lax; Secure`. Limitation des essais de connexion (8 / 15 min / IP+identifiant). Vérification de l'en-tête `Origin` sur les requêtes qui modifient des données. Toute donnée affichée est **échappée** (anti-XSS) ; les images viennent d'une liste blanche `data:image/(png|jpeg|webp|svg+xml);base64,…`.
8. **Carte d'identité du livreur** : ne garder que les **2 derniers chiffres** (`••••••45`).
9. **Le logo est un lien vers l'accueil** sur toutes les pages. **Se déconnecter est toujours accessible.**
10. **Ne redessine jamais** le logo ni les mascottes : utilise le fichier SVG joint (balises `<symbol>` + `<use href="#mx-menthe-rire">`). Le logo est `#logo` (viewBox `0 0 740.26 309.76`, classes `.lgp{fill:currentColor}` `.lgw{fill:var(--bg)}`).
11. Accessibilité : contraste AA, focus visible, cibles tactiles ≥ 44 px, labels sur tous les champs, `aria-live` pour les messages, `prefers-reduced-motion` respecté.

# 1. Charte graphique

Couleurs (variables CSS) : ivoire `#F5F4F0` (fond), noir `#121212` (texte, boutons), **vert citron `#D9E021`** (couleur d'action principale), menthe `#B2DCC4`, lilas `#CFB4D5`, crème `#F5EDA2`, corail `#F49090` (erreurs/alertes), prune `#521C34` (focus, yeux des mascottes), rouge d'erreur de texte `#A3261B`. Gris texte secondaire `#5A5A5A`, filets `#E6E3DD`.

Polices (Google Fonts) : **Poppins** (400/500/600/700) pour le latin, **Alexandria** (400/600) pour l'arabe. Titres 600, serrés.

Formes : très arrondies. Boutons en **pilule** (rayon 999px, hauteur ≥ 46px). Cartes rayon 22–34px, ombre légère `0 5px 16px rgba(18,18,18,.05)`, fond blanc, bordure `#efece6`. Pastilles de couleur menthe/lilas/crème/corail/citron pour les blocs.

**Mascottes** : 5 couleurs (menthe, lilas, creme, corail, citron) × 5 expressions (`triste`, `ouverts`, `fermes`, `rire`, `excite`) = symboles `#mx-<couleur>-<expression>` dans le SVG joint. Ce sont des « gouttes » rondes avec des yeux. Une mascotte **flotte doucement** (animation `bob` 3 s), **saute** quand on la touche.

**Bulles de discussion colorées** : partout où la mascotte « parle », une bulle à côté de sa tête, **de la même couleur que la mascotte**, avec une petite queue côté mascotte, texte noir 600, rayon 18–20px. Textes courts : « Bravo ! », « Oups ! », « Allez-y ! », « Content de vous revoir ! ». Erreur de formulaire = mascotte **corail triste** + bulle corail qui commence par « Oups ! ». Réussite = mascotte qui rit + « Bravo ! ».

**Navigation mobile (≤ 959 px) — identique à l'application** : une **barre flottante noire en pilule** fixée en bas (marge 14px, largeur max 402px, centrée, rayon 999px, ombre), 5 entrées icône + libellé 11px (**Accueil · Parfums · Panier · Mon compte · Rejoindre Racha**). **Le premier élément (Accueil) est une pilule verte `#D9E021` à texte noir**, l'élément actif des autres est en vert citron. Pastille corail avec le nombre d'articles sur Panier. La barre se cache quand un champ de saisie a le focus (clavier). Sur ordinateur (≥ 960 px) : en-tête collant avec logo, menu pilules (« Accueil / Parfums / Marques / Comment ça marche / **Rejoindre Racha** » — ce dernier en pilule verte), bascule FR/عربي, compte, panier.

# 2. Rôles et espaces (architecture des URL)

| URL | Pour qui | Contenu |
|---|---|---|
| `/` | tout le monde | site public (hash router `#/…`) |
| `/app/` | marques et livreurs | application PWA (mobile d'abord) : inscription en 4 étapes, connexion, tableau de bord |
| `/connexion-admin/` | super administrateur | administration (`noindex`, absente du sitemap) |
| `/api/*` | — | API JSON |

**Pas de rubrique nommée « Espace pro »** (la gérante n'aime pas ce nom). Le lien vers l'espace des marques et livreurs s'appelle **« Rejoindre Racha »** (menu + pied de page), avec un lien secondaire « J'ai déjà un compte vendeur ou livreur ». Il est **séparé du compte client**.

**Client** : peut **acheter sans compte** (achat direct) ou **créer un compte** (nom, téléphone 8 chiffres, e-mail facultatif, mot de passe ≥ 8 car. lettres + chiffres) pour retrouver ses commandes. **Suivi** sans compte avec n° de commande + téléphone.

# 3. Données (SQLite) — tables minimales

`accounts` (vendeurs et livreurs : role, email UNIQUE, phone UNIQUE, name, salt, hash, status `pending|approved|refused|suspended`, ref, plan, period, created) · `clients` · `admins` (un seul) · `sessions` (hash du jeton, type, uid, expiration) · `shops` (id, name, gouvernorat 0–23, plan, period, active, about, logo, phone, email, manager, trial_start, self-delivery) · `products` (id, shop, name, brand, cat `femme|homme|unisexe|coffret`, fam `floral|ambre|boise|frais|gourmand|oud`, price millimes, old price, stock, ml, concentration, notes tête/cœur/fond, description, images (≤4, base64 compressées), tone, pub, isNew, rv = compteur de version du stock) · `drivers` (id, name, zones[gouvernorats], pickup, delivery en millimes, available, days, active, ready, commit, own = boutique propriétaire si « livreur propre à la boutique », cin masqué) · `partners` (shop, driver, status `pending|accepted|refused|ended`, from) · `parcels` (id `COL-…`, order `CMD-…`, at, shop, driver, items[{pid,name,qty,price}], fee = pickup+delivery, status `new|accepted|ready|delivered|refused|failed|cancelled`, mission, settle, invoiced, buyer{name,phone,gov,address,cid}) · `notes` (notifications internes) · `subpay` (déclarations de paiement d'abonnement) · `site_content` (CMS : clé, langue, valeur + bandeau) · `journal` (audit des actions admin).

Les 24 gouvernorats (index 0–23) : Tunis, Ariana, Ben Arous, Manouba, Nabeul, Zaghouan, Bizerte, Béja, Jendouba, Le Kef, Siliana, Sousse, Monastir, Mahdia, Sfax, Kairouan, Kasserine, Sidi Bouzid, Gabès, Médenine, Tataouine, Gafsa, Tozeur, Kébili (fournis aussi en arabe : تونس، أريانة، بن عروس، منوبة، نابل، زغوان، بنزرت، باجة، جندوبة، الكاف، سليانة، سوسة، المنستير، المهدية، صفاقس، القيروان، القصرين، سيدي بوزيد، قابس، مدنين، تطاوين، قفصة، توزر، قبلي).

# 4. Site public (`/`)

**Deux états d'accueil, choisis automatiquement :**

**A. Boutique vide** (aucune marque validée avec au moins un parfum publié) :
- Héros pastille verte citron : petit titre « Marketplace tunisienne du parfum », titre « **Les marques arrivent bientôt** », texte « La boutique s'affiche dès que les premières marques publient leurs parfums. Vous vendez ou vous livrez ? Inscrivez-vous comme vendeur ou comme livreur pour lancer Racha. » + 3 boutons : **Devenir vendeur** (noir), **Devenir livreur** (contour), **Visite guidée**. Mascotte lilas + bulle.
- **Message au premier visiteur** (carte blanche bordée de noir, mascotte, croix pour fermer, mémorisé) :
  - arabe (langue عربي) : **« كان ملقيتش ال store يعني انت اول واحد و عندك شهرين gratuit »** (exactement ce texte) ;
  - français : « Si vous ne trouvez aucune boutique ici, c'est que vous êtes le premier : vous avez deux mois gratuits ! »
- **Message d'accueil** (mascotte menthe + bulle menthe) : « Ici, les marques tunisiennes vendent leurs parfums en direct. Vous commandez, vous payez en espèces au livreur à la réception, et vous suivez votre colis avec notre équipe de suivi clientèle. »
- Bandeau de 3 engagements : Paiement à la livraison · Partout en Tunisie (24 gouvernorats) · Marques validées.
- **Comment ça marche** en 3 onglets (Client / Vendeur / Livreur), 3 cartes numérotées pastel chacun.
- **Les formules** (voir §6) avec la formule gratuite en vert.
- **Rejoignez Racha** : 2 grandes cartes (menthe « Je suis une marque » → Devenir vendeur ; lilas « Je suis livreur » → Devenir livreur) + « J'ai déjà un compte ».
- **Visite guidée** (fenêtre modale, 5 étapes, mascotte + bulle, Précédent/Suivant/Terminer) : 1 Bienvenue · 2 Choisissez un parfum · 3 Achat direct ou panier · 4 Payez à la réception · 5 Vendre ou livrer ?

**B. Boutique active** (au moins une marque validée avec un parfum publié) — page d'accueil inspirée d'un site de luxe :
- **Héros 3D de flacons** : plein écran arrondi, fond en dégradé radial qui change selon le parfum (couleur `tone`), titre géant du parfum à gauche (famille olfactive · public · ml, nom, description, notes, prix, « Vendu par … », boutons « Découvrir le parfum » et « Ajouter au panier »), à droite **carrousel de flacons en perspective** (le flacon central grand, les voisins plus petits, flous et inclinés : `translateX/rotateY/scale` pilotés par des variables CSS `--o` et `--a`), flèches, points, défilement automatique 6,5 s (désactivé si `prefers-reduced-motion`). Sur mobile : flacon au-dessus, texte dessous.
- Bandeau des 3 engagements, **familles olfactives** (puces), **marques à la une** (cartes colorées avec mascotte), **derniers parfums** (grille de cartes), message d'accueil, comment ça marche, rejoindre, formules.

Pages : `#/parfums` (recherche, filtre famille, catégories Pour elle / Pour lui / Mixte / Coffrets), `#/marques`, `#/marque/ID`, `#/produit/ID` (galerie, prix + ancien prix barré, notes, stock « plus que N », quantité, **Ajouter au panier** et **Achat direct**), `#/panier` (un bloc par boutique), `#/commande`, `#/ok/ID` (« Bravo, commande reçue ! »), `#/suivi`, `#/compte`, `#/rejoindre`, `#/comment`.

**Commande** : nom, téléphone (8 chiffres), gouvernorat, adresse ; **par boutique**, choix du livreur parmi ceux **partenaires acceptés, actifs, prêts, disponibles et couvrant le gouvernorat** (affiche leurs frais) ; sinon message « Cette marque ne livre pas encore dans ce gouvernorat » et bouton bloqué. **Total à payer à la réception = articles + frais de livraison.** Le serveur **revérifie tout** (stock, zone, plafonds de la formule) et décrémente le stock.

# 5. Application marques et livreurs (`/app/`) — même design que le mobile

Parcours : écran d'accueil à langues (Français / العربية التونسية) → 3 diapositives de présentation → connexion **ou** inscription → écran de notifications → application. Les liens `?join=vendeur`, `?join=livreur`, `?login=1`, `?lang=fr|tn` sautent directement à l'étape voulue.

**Inscription en 4 étapes guidées par la mascotte** (barre de progression « 1. Vous · 2. Contact · 3. Sécurité · 4. Livraison », une bulle qui change selon l'étape, validation à chaque étape, erreur = mascotte corail « Oups ! ») :
- *Vendeur* : 1) nom de la marque, nom du responsable ; 2) gouvernorat, téléphone 8 chiffres, e-mail ; 3) mot de passe (≥ 8, lettres + chiffres, œil afficher/masquer), acceptation des conditions (texte provisoire) ; 4) mode de livraison : « Je livre moi-même » ou « Je choisis un livreur partenaire » (liste des livreurs actifs de ma région).
- *Livreur* : 1) nom complet ; 2) gouvernorat, téléphone, e-mail ; 3) mot de passe + **CIN 8 chiffres** (jamais gardé en entier) + photo de la pièce (≤ 8 Mo, image) ; 4) engagements/règles à cocher + choix des marques avec lesquelles travailler.
Après envoi : écran « **Demande reçue** » avec 3 étapes (Demande envoyée → Vérification en cours → Compte activé), bouton **Actualiser**, texte « L'espace s'ouvre dès que l'équipe Racha a validé votre compte ». **Aucune auto-validation.**

**Espace vendeur** (barre du bas : Boutique · Tableau · Commandes · Produits · Plus) : tableau de bord (nouvelles commandes, à préparer, colis livrés, ventes livrées, frais de service à facturer, stocks faibles ≤ 3), fiche boutique, **formulaire produit** (jusqu'à 4 photos recadrées/compressées côté client à ≤ 900 Ko, nom, famille, catégorie, ml, concentration, notes, description ≥ 20 car., prix en DT, stock, délai de préparation ; limite de produits selon la formule), commandes (accepter/refuser → préparer → « prêt »), partenaires livreurs (demandes envoyées/reçues, accepter/refuser), abonnement (déclarer un virement avec référence `RACHA-<ID>-<FORMULE>` : statut « déclaré » jusqu'à confirmation de l'administrateur), messagerie avec l'équipe Racha, notifications, thème clair/sombre, langue.
**Espace livreur** (Tableau · Missions · Argent · Plus) : profil et tarifs (frais d'enlèvement + frais de livraison en DT, zones, disponibilité, délai en jours), demandes de partenariat, missions (collecté → en route → livré / échec avec motif), **encaissements** : le livreur encaisse le client puis reverse la part de la marque ; suivi de ce qui est dû.

**Cycle d'un colis** : `new` → (marque) `accepted` ou `refused` → `ready` → (livreur) collecté → en livraison → `delivered` / `failed`. Chaque étape notifie l'autre partie (notifications internes ; WhatsApp/SMS prévus plus tard, **ne pas simuler l'envoi**). Une phrase d'aide « Étape suivante : … » en bandeau crème explique à chacun ce qu'il doit faire.

# 6. Formules d'abonnement

| Formule | Prix / mois | Produits max | Livraisons / mois max | Livreurs partenaires | Régions |
|---|---|---|---|---|---|
| **Gratuit** | 0 DT | **10** | **10** | 1 | toutes |
| Démarre (essence) | 50 DT | 15 | 50 | 1 | 5 premiers gouvernorats |
| Développe (sillage) | 80 DT | 40 | 200 | 3 | toutes |
| Domine (signature) | 120 DT | 100 | 600 | 5 | toutes |

**Deux mois offerts** à l'inscription d'une marque (essai 60 jours). Trimestre = 3 mois −10 %. Le serveur **applique** ces plafonds (refus de publication au-delà, refus de commande au-delà). Une formule payante ne s'active qu'**après confirmation par l'administrateur** du paiement reçu. Les montants sont affichés « provisoires » tant que la gérante ne les a pas validés.

# 7. Administration (`/connexion-admin/`)

Écran de connexion avec mascotte et bulle (mascotte corail + « Oups ! » en cas d'erreur). **Au tout premier lancement**, la page propose de **créer le compte super administrateur** (e-mail + mot de passe ≥ 12 car. lettres + chiffres + confirmation) ; ensuite c'est une connexion normale. Aucun identifiant par défaut. Prévoir une page « mot de passe oublié » = procédure documentée de réinitialisation en ligne de commande.
Onglets : **Tableau de bord** (vendeurs/livreurs actifs, produits publiés, clients, colis, colis livrés, **frais Racha dus = livrés × 1,750 DT**, journal d'audit) · **Comptes à valider** (Valider / Refuser) · **Vendeurs** et **Livreurs** (Suspendre / Réactiver) · **Livraisons** (tous les colis) · **Abonnements** (« Paiement reçu » / « Rejeter ») · **Pages et contenu** : **CMS léger façon WordPress** — modifier en FR et en arabe les textes de l'accueil (titre, introduction, message d'accueil, cartes vendeur/livreur), et un **bandeau d'annonce** activable en haut du site ; publication immédiate ; champ vide = texte d'origine. Le CMS ne permet jamais de HTML brut (texte échappé).

# 8. API (JSON, cookies de session)

Publiques : `GET /api/catalog` (boutiques actives avec leurs livreurs éligibles + produits publiés), `GET /api/cms`, `POST /api/orders`, `POST /api/track`. Clients : `/api/client/signup|login|logout|me`. Marques/livreurs : `POST /api/signup`, `POST /api/login`, `POST /api/logout`, `GET|PUT /api/state` (le serveur renvoie la vue de **ce compte** : sa boutique, ses produits, ses colis, ses notifications, les livreurs/boutiques publics ; sur PUT il **ne fusionne que ce que ce compte a le droit de modifier** : jamais `active`, jamais le prix/frais/contenu d'un colis existant, stock modifié uniquement si la version `rv` correspond, produits limités au quota). Admin : `/api/admin/status|login|logout|overview|account|subpay|cms`.
Les ids générés par le client sont préfixés par l'identifiant du compte (pas de collision). L'app interroge le serveur toutes les 15 s quand elle est ouverte (nouvelles commandes).

# 9. Livrables et critères d'acceptation

Livre : le code complet, un `README` en français (installation `npm install` si besoin, `node server.js`, variables `PORT` / `DATA_DIR`, mise en production derrière HTTPS avec `X-Forwarded-Proto`, **sauvegarde quotidienne du fichier `data/racha.db`**), et `robots.txt` + `sitemap.xml` + en-têtes de sécurité (CSP, X-Frame-Options DENY, nosniff).

Vérifie toi-même, puis dis ce qui passe ou ne passe pas :
- [ ] Au premier lancement : boutique vide + message du premier visiteur en FR et en arabe (texte exact).
- [ ] Création du premier administrateur, puis connexion ; mauvais mot de passe refusé ; 7ᵉ essai bloqué.
- [ ] Inscription vendeur (4 étapes) → « Demande reçue » → l'admin valide → l'espace s'ouvre.
- [ ] La marque publie un parfum avec photo → le site passe en mode « boutique active » avec le héros 3D.
- [ ] Un livreur s'inscrit, est validé, règle ses tarifs ; la marque le choisit comme partenaire ; il l'accepte.
- [ ] Un visiteur (autre navigateur) commande sans compte : stock −1, la marque voit le colis, le total = articles + frais de livraison.
- [ ] Commande refusée si stock insuffisant, zone non couverte, ou plafond de la formule gratuite atteint.
- [ ] Un vendeur ne peut pas modifier le prix/frais d'un colis ni publier hors quota ; un compte vendeur ne peut pas créer un compte client avec le même numéro.
- [ ] Mobile 390 px : barre noire flottante avec Accueil vert ; arabe en RTL sans débordement.
- [ ] Aucun mot « démo » nulle part ; aucune clé ni mot de passe visible côté navigateur.

**Reste volontairement hors périmètre (à indiquer dans le README, ne pas simuler)** : paiement en ligne (Flouci), RIB et mentions légales définitifs, envoi réel WhatsApp/SMS, téléversement de la photo de CIN, double authentification de l'administrateur, migration PostgreSQL si le trafic augmente.

=====  FIN DU PROMPT  =====
