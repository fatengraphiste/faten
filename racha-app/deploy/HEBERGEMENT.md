# Racha رشّة — mise en ligne

## Contenu du dossier `deploy/`

| Dossier | Adresse finale | Contenu |
|---|---|---|
| `racha.tn/` | https://racha.tn | Boutique des clients (la page d'accueil) |
| `racha.tn/connexion-admin/` | https://racha.tn/connexion-admin | Super admin (non référencé, jamais mis en cache) |
| `app.racha.tn/` | https://app.racha.tn | Application des vendeurs et livreurs (web mobile, installable comme une app) |

Ce sont des **sites statiques** : aucun serveur à installer. On peut les héberger gratuitement sur Cloudflare Pages ou Netlify.

## Étapes (Cloudflare Pages, environ 20 minutes)

1. Créer un compte Cloudflare, puis *Workers & Pages → Create → Pages → Upload assets*.
2. Premier projet `racha-boutique` : envoyer le dossier `deploy/racha.tn/`. Ajouter le domaine personnalisé `racha.tn` (et `www.racha.tn`).
3. Deuxième projet `racha-app` : envoyer le dossier `deploy/app.racha.tn/`. Ajouter le domaine personnalisé `app.racha.tn`.
4. Si le domaine est chez un autre registrar, pointer ses serveurs de noms vers Cloudflare (ou ajouter les enregistrements CNAME indiqués par Cloudflare).
5. Le HTTPS est automatique. Les fichiers `_headers` et `robots.txt` sont déjà prêts.
6. Vérifier : racha.tn s'ouvre, le pied de page contient « Vous vendez des parfums ? », app.racha.tn s'ouvre sur l'introduction puis la connexion, et `racha.tn/connexion-admin` s'ouvre.

Mise à jour de l'app : modifier `www/index.html`, lancer `deploy/build.sh`, renvoyer le dossier `app.racha.tn/`.

## Lancement : mois offert, abonnements masqués

Dans `www/index.html` et `racha.tn/connexion-admin/index.html` (dossier `deploy`), la constante `SUBS` vaut `false` :

- les vendeurs ne voient **aucun prix, pack ni paiement** ; ils voient « Mois offert » avec le nombre de jours restants ;
- limites du lancement : 60 produits publiés, 5 livreurs partenaires par boutique, commandes non plafonnées ;
- côté admin, l'onglet « Abonnements » et ses paiements sont masqués.

Pour activer les abonnements plus tard : mettre `const SUBS=true`, renseigner le RIB dans `BANK`, puis relancer `build.sh` et renvoyer les dossiers. L'écran de paiement (choix du pack, mensuel ou trimestriel, virement avec référence, déclaration) est déjà construit.

## Comptes de test

| Espace | Identifiant | Mot de passe | Code |
|---|---|---|---|
| Super admin (racha.tn/connexion-admin) | admin@racha.tn | Racha2026 | 123456 |
| Vendeur (app.racha.tn) | vendeur@racha.tn | Racha2026 | |
| Livreur (app.racha.tn) | livreur@racha.tn | Racha2026 | |

À supprimer avant l'ouverture au public (recherche de `Racha2026` dans les fichiers).

## Messagerie instantanée

L'interface est en place des deux côtés (vendeur et livreur : bouton message en haut ; admin : page Messages). Pour que les messages arrivent en temps réel entre appareils, il faut la base de données : la table `messages` (avec sécurité et temps réel Supabase) est prête dans `db/schema.sql`.

## À savoir avant d'annoncer le lancement

Ce qui est mis en ligne est la **version complète côté interface**. Elle fonctionne avec des données de démonstration enregistrées dans le navigateur de chaque personne :

- **Pas encore de serveur.** Les comptes, produits, commandes et paiements ne sont pas partagés entre utilisateurs. Un vendeur et un client ne se voient pas encore.
- **Pas d'authentification réelle.** `racha.tn/connexion-admin` est un écran de démonstration : il ne protège rien. Il ne doit contenir aucune vraie donnée tant que la connexion sécurisée n'est pas branchée.
- **Paiements.** Aucun paiement n'est simulé : le virement n'est « déclaré » qu'après un acte du vendeur et reste « à confirmer ». Flouci est affiché « Bientôt » jusqu'à obtention de l'accès à leur API.
- Le schéma de base de données prêt à brancher est dans `db/schema.sql` (testé).

## Prochaine étape technique

Brancher la base de données (Supabase) et la connexion réelle aux trois interfaces, puis seulement ouvrir l'inscription aux vendeurs.

## Informations à fournir avant la mise en ligne

- RIB et nom du titulaire pour les virements d'abonnement (utile seulement quand `SUBS=true`).
- Mentions légales : raison sociale, matricule fiscal, adresse, téléphone, conditions générales.
- Accès Flouci : compte marchand et documentation de l'API.
- Validation des quotas et prix des packs (affichés comme provisoires).
