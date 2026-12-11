# Racha رشّة — mise en ligne

## Contenu du dossier `deploy/`

| Dossier | Adresse finale | Contenu |
|---|---|---|
| `rasha-store.com/` | https://rasha-store.com | Boutique des clients (la page d'accueil) |
| `rasha-store.com/connexion-admin/` | https://rasha-store.com/connexion-admin | Super admin (non référencé, jamais mis en cache) |
| `rasha-store.com/app/` | https://rasha-store.com/app | Application des vendeurs et livreurs (web mobile, installable comme une app) |

Ce sont des **sites statiques** : aucun serveur à installer. On peut les héberger gratuitement sur Cloudflare Pages ou Netlify.

## Étapes (Cloudflare Pages, environ 20 minutes)

1. Créer un compte Cloudflare, puis *Workers & Pages → Create → Pages → Upload assets*.
2. Premier projet `racha-boutique` : envoyer le dossier `deploy/rasha-store.com/`. Ajouter le domaine personnalisé `rasha-store.com` (et `www.rasha-store.com`).
3. Deuxième projet `racha-app` : envoyer le dossier `deploy/rasha-store.com/app/`. Ajouter le domaine personnalisé `rasha-store.com/app`.
4. Si le domaine est chez un autre registrar, pointer ses serveurs de noms vers Cloudflare (ou ajouter les enregistrements CNAME indiqués par Cloudflare).
5. Le HTTPS est automatique. Les fichiers `_headers` et `robots.txt` sont déjà prêts.
6. Vérifier : rasha-store.com s'ouvre, le pied de page contient « Vous vendez des parfums ? », rasha-store.com/app s'ouvre sur l'introduction puis la connexion, et `rasha-store.com/connexion-admin` s'ouvre.

Mise à jour de l'app : modifier `www/index.html`, lancer `deploy/build.sh`, renvoyer le dossier `rasha-store.com/app/`.

## Abonnements : profil gratuit puis packs

- Tout nouveau vendeur démarre en **profil gratuit** : 10 produits publiés au maximum.
- Pour publier plus, il choisit un pack (Démarre 50 DT, Développe 80 DT, Domine 120 DT par mois, trimestriel −10 %) et paie par virement ; le pack s'active quand Racha confirme.
- Plus tard, pour **rendre l'abonnement obligatoire** une fois les premiers vendeurs installés : dans `www/index.html` mettre `SUB_REQUIRED=true` (le profil gratuit ne peut plus publier), puis `build.sh` et renvoyer le dossier. Côté base de données, le paramètre `abonnement_obligatoire` passe à 1.
- Le RIB à afficher se renseigne dans la constante `BANK` de `www/index.html`.

## Comptes de test

| Espace | Identifiant | Mot de passe | Code |
|---|---|---|---|
| Super admin (rasha-store.com/connexion-admin) | admin@rasha-store.com | Racha2026 | 123456 |
| Vendeur (rasha-store.com/app) | vendeur@rasha-store.com | Racha2026 | |
| Livreur (rasha-store.com/app) | livreur@rasha-store.com | Racha2026 | |

À supprimer avant l'ouverture au public (recherche de `Racha2026` dans les fichiers).

## Messagerie instantanée

L'interface est en place des deux côtés (vendeur et livreur : bouton message en haut ; admin : page Messages). Pour que les messages arrivent en temps réel entre appareils, il faut la base de données : la table `messages` (avec sécurité et temps réel Supabase) est prête dans `db/schema.sql`.

## À savoir avant d'annoncer le lancement

Ce qui est mis en ligne est la **version complète côté interface**. Elle fonctionne avec des données de démonstration enregistrées dans le navigateur de chaque personne :

- **Pas encore de serveur.** Les comptes, produits, commandes et paiements ne sont pas partagés entre utilisateurs. Un vendeur et un client ne se voient pas encore.
- **Pas d'authentification réelle.** `rasha-store.com/connexion-admin` est un écran de démonstration : il ne protège rien. Il ne doit contenir aucune vraie donnée tant que la connexion sécurisée n'est pas branchée.
- **Paiements.** Aucun paiement n'est simulé : le virement n'est « déclaré » qu'après un acte du vendeur et reste « à confirmer ». Flouci est affiché « Bientôt » jusqu'à obtention de l'accès à leur API.
- Le schéma de base de données prêt à brancher est dans `db/schema.sql` (testé).

## Prochaine étape technique

Brancher la base de données (Supabase) et la connexion réelle aux trois interfaces, puis seulement ouvrir l'inscription aux vendeurs.

## Informations à fournir avant la mise en ligne

- RIB et nom du titulaire pour les virements d'abonnement (utile seulement quand `SUBS=true`).
- Mentions légales : raison sociale, matricule fiscal, adresse, téléphone, conditions générales.
- Accès Flouci : compte marchand et documentation de l'API.
- Validation des quotas et prix des packs (affichés comme provisoires).

## Aller plus loin

Voir `docs/PLAN-HEBERGEMENT-SECURITE.md` : WordPress ou pas, étapes de mise en ligne, notifications WhatsApp et SMS, sécurité, protection des données.
