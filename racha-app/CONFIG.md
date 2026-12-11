# Racha رشّة — Mise en ligne sur rasha-store.com

## Ce que contient le dossier `site/`
| Chemin | Rôle |
|---|---|
| `/` (`index.html`) | Site public : accueil, parfums, marques, panier, achat direct, suivi, compte client |
| `/app/` | Espace des marques et des livreurs (inscription en 4 étapes, même design que l'application) |
| `/connexion-admin/` | Super administrateur : comptes, livraisons, **Pages et contenu** (modifier les textes comme avec WordPress) |
| `_headers`, `robots.txt`, `sitemap.xml` | Sécurité et référencement (l'admin et `/app/` sont exclus de Google) |

Le dossier `database/schema.sql` contient la base de données (Supabase / PostgreSQL).

## Étapes (environ 30 minutes)
1. **Hébergement du site** — créez un compte gratuit sur Cloudflare Pages (ou Netlify). Envoyez le dossier `site/` (glisser-déposer). Aucune commande à lancer.
2. **Domaine** — dans Pages : *Custom domains* → `rasha-store.com` puis `www.rasha-store.com`. Si le domaine est chez un autre registrar, remplacez ses serveurs DNS par ceux indiqués par Cloudflare. Le HTTPS est automatique.
3. **Base de données** — créez un projet sur supabase.com (région Europe). Ouvrez *SQL Editor*, collez tout `database/schema.sql`, cliquez *Run*.
4. **Premier administrateur** — dans Supabase *Authentication → Users*, créez votre compte, puis exécutez :
   `update profils set role='admin' where id = '<votre-uuid>';`
5. **Branchement du site à la base** — étape de développement non incluse dans ce ZIP : le site passe déjà par un seul objet `Store` pour lire/écrire, il reste à le relier à Supabase (URL du projet + clé **anon**, jamais la clé `service_role` dans le navigateur) et à faire de même pour `/app/` et `/connexion-admin/`.
6. **Compte administrateur** — à la première visite de `/connexion-admin/` vous choisissez votre mot de passe (12 caractères minimum). Avant l'ouverture au public, passez cette connexion sur Supabase Auth avec double authentification.
7. **Test final** — ouvrez le site sur un téléphone : barre noire arrondie en bas, bouton « Rejoindre Racha », inscription vendeur puis validation depuis l'admin.

## Important (honnêteté)
* Tant que l'étape 5 n'est pas faite, les données restent **dans le navigateur** : un visiteur sur un autre appareil ne verrait pas les boutiques. C'est la dernière étape avant l'ouverture publique.
* Pas de paiement en ligne : paiement en espèces au livreur. Flouci, RIB, mentions légales, WhatsApp/SMS : à brancher plus tard.
* Offre : compte gratuit = 10 produits et 10 livraisons par mois, deux mois offerts au démarrage. Packs : Démarre 50 DT, Développe 80 DT, Domine 120 DT par mois.
