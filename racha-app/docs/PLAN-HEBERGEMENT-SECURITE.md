# Racha رشّة : hébergement, WordPress ou pas, sécurité

## 1. La recommandation en une phrase

**Ne pas faire de WordPress le cœur de Racha.** Garder les trois façades (rasha-store.com, rasha-store.com/app, super admin) comme sites légers, et brancher les trois sur **une seule base de données** (Supabase) avec des règles d'accès strictes. WordPress peut servir plus tard, à côté, pour un blog ou des pages éditoriales.

```
 Clients ─────► rasha-store.com ──────────┐
 Vendeurs/livreurs ─► rasha-store.com/app ─┤ (PWA, même code que l'APK / Google Play)
 Équipe ──► rasha-store.com/connexion-admin ┤
                                    ▼
                        Supabase (UE) : Postgres + règles RLS
                        Auth · Storage privé · Realtime · Fonctions serveur
                                    │
              fonctions serveur : notifications WhatsApp/SMS, Flouci, paiements confirmés
```

## 2. WordPress : comparaison honnête

| Question | Site + app + Supabase (recommandé) | WordPress / WooCommerce multi-vendeurs, ou thème « rasha-store.com » |
|---|---|---|
| App APK / web reliée à 100 % au site | Même base, mêmes règles, temps réel | Il faut une couche d'API par-dessus WordPress, plus des extensions sur mesure |
| Règles Racha (paiement à la livraison, livreur qui encaisse, 1,750 DT par colis livré, quotas de pack, refus par numéro) | Déjà écrites et testées dans la base (32 tests) | À recoder en extension : long, fragile |
| Mises à jour des marques | Chaque marque modifie son catalogue dans l'app, le site le voit tout de suite | Même chose possible, mais chaque mise à jour de WordPress ou d'extension peut casser le site |
| Sécurité | Peu de pièces en mouvement, droits vérifiés dans la base | WordPress et ses extensions sont la cible n°1 des attaques : mises à jour permanentes, risque de faille |
| Vitesse | Pages statiques sur un CDN | Plus lent sans cache et hébergement soigné |
| Un thème « rasha-store.com » à installer | Sans objet | Le thème ne fait que l'apparence : les commandes, livreurs et abonnements resteraient à développer dans WordPress |

Pour modifier la page d'accueil (bannières, textes, slides) **sans toucher au code**, on ajoute dans la base une table `contenu_site` que l'équipe édite depuis le super admin. C'est le rôle d'un CMS, sans WordPress. Si un jour il faut un vrai blog, on installe WordPress sur `blog.rasha-store.com`, séparé de la base des commandes.

## 3. Où publier l'application

1. **Tout de suite : rasha-store.com/app (PWA).** Aucune validation, mise à jour instantanée, installable depuis le navigateur. C'est la version de référence.
2. **APK direct** pour les premiers vendeurs et livreurs (envoi par WhatsApp). Pratique pour tester, mais Android avertit et il n'y a pas de mise à jour automatique.
3. **Google Play** quand les premiers vendeurs tournent : même code (Capacitor), un compte développeur payant, une fiche, une politique de confidentialité. Les règles de test avant publication changent ; les vérifier sur la console Google Play le moment venu.
4. Dans l'APK, garder l'interface dans l'app et afficher « mise à jour disponible » quand une version plus récente existe. L'app web, elle, se met à jour toute seule.

## 4. Étapes pour tout mettre en ligne

1. **Nom de domaine** rasha-store.com chez un bureau d'enregistrement agréé en Tunisie, puis déléguer le DNS à Cloudflare.
2. **Cloudflare Pages** : trois projets (voir `deploy/HEBERGEMENT.md`). HTTPS automatique.
3. **Supabase** (région UE) : créer le projet, exécuter `db/schema.sql`, vérifier que les règles RLS sont actives sur toutes les tables.
4. **Authentification** : remplacer les comptes locaux par Supabase Auth (e-mail + téléphone). Les mots de passe sont alors gérés par Supabase, plus par l'app.
5. **Stockage privé** `pieces-identite` (déjà dans le schéma) pour la photo de la carte d'identité des livreurs.
6. **Fonctions serveur** : `notify` (fournie, dans `supabase/functions/notify`), confirmation des paiements Flouci, validation des virements.
7. **Brancher les données** : l'app et le site lisent et écrivent dans Supabase au lieu du navigateur. C'est le plus gros chantier restant.
8. **Essais** avec 2 ou 3 vraies marques et 2 livreurs, puis ouverture progressive.
9. **Juridique** : conditions d'utilisation, politique de confidentialité, déclaration auprès de l'INPDP (autorité tunisienne de protection des données personnelles), mentions légales (RIB, matricule fiscal).

## 5. Notifications : appareil, WhatsApp, SMS

- À l'inscription, **l'autorisation des notifications est obligatoire**. Si le téléphone ou le navigateur les bloque, la personne choisit WhatsApp ou SMS sur le numéro de son compte, pour ne pas rester bloquée.
- Côté base : table `preferences_notif` (au moins un canal obligatoire) et file `notifications_sortantes`. Des déclencheurs ajoutent un message à chaque nouvelle commande, colis prêt, mission, livraison ou refus.
- Côté serveur : la fonction `supabase/functions/notify` envoie WhatsApp (API officielle de Meta, modèle de message approuvé) et SMS. Les clés sont des secrets Supabase.
- **Pour tester avec votre numéro** : définir le secret `NOTIF_TEST_PHONE`. Tous les messages partent alors vers ce numéro, jamais vers de vrais utilisateurs.
- À faire de votre côté : ouvrir un compte WhatsApp Business (Meta), faire approuver le modèle `racha_alerte`, choisir un fournisseur SMS.

## 6. Sécurité : les points importants

**Accès et comptes**
- Règles RLS sur toutes les tables : un vendeur ne voit que ses données, un livreur que ses colis, l'équipe voit tout. Déjà testé.
- Aucun secret dans le navigateur : la clé `service_role`, les clés WhatsApp, SMS et Flouci restent sur le serveur.
- Super admin : double vérification (TOTP), adresse non référencée, et idéalement Cloudflare Access pour le limiter à vos appareils.
- Limiter les tentatives de connexion et les codes SMS (Cloudflare Turnstile ou limite côté serveur).
- Un compte = un seul rôle (déjà appliqué).

**Données sensibles**
- CIN : chiffré sur le serveur, 2 chiffres lisibles seulement. Photo de la carte : bucket privé, lisible seulement par l'équipe, adresses de téléchargement à durée très courte, chaque consultation journalisée.
- Téléphone du client : jamais montré aux vendeurs.
- Paiement d'abonnement : « payé » seulement après confirmation par l'équipe ou par le serveur (webhook Flouci avec signature vérifiée).

**Site et application**
- En-têtes de sécurité (déjà dans `_headers`), HSTS, et une politique CSP à durcir quand le code sera séparé en fichiers.
- Photos envoyées : types et taille contrôlés, ré-encodage et suppression des données GPS (EXIF).
- Sauvegardes automatiques de la base avec restauration à un instant donné, testées une fois.
- Journal des actions de l'équipe, alertes en cas d'erreurs (Sentry) et de site arrêté.

## 7. Optimisation

- Sites statiques sur CDN, compression Brotli.
- Images en WebP, tailles adaptées, chargement différé, une seule police chargée à l'avance.
- Séparer `index.html` (gros fichier unique) en modules minifiés quand la base de données sera branchée.
- Pagination des listes, index déjà présents, temps réel limité aux messages et commandes.
- Service worker : l'app s'ouvre même avec une connexion faible, ce qui compte beaucoup sur mobile.
- Viser un affichage utile en moins de 2 secondes en 4G.

## 8. Protection des données

- Ne collecter que le nécessaire, expliquer pourquoi (c'est déjà le cas pour la carte d'identité).
- Hébergement dans l'UE, chiffrement en transit et au repos, accès de l'équipe selon le rôle.
- Durées de conservation écrites (par exemple supprimer les pièces d'identité des livreurs refusés).
- Droit d'accès et de suppression : une procédure et un contact dans la politique de confidentialité.
- Contrats de traitement avec Supabase, Cloudflare et les fournisseurs WhatsApp et SMS.

## 9. Bonne expérience utilisateur

- Français et arabe tunisien partout, avec une vraie mise en page de droite à gauche.
- WhatsApp est le canal le plus naturel en Tunisie : prévenir par WhatsApp, pas seulement par notification.
- Mascottes qui accompagnent chaque situation : triste en cas d'erreur, joyeuse quand la commande passe, yeux ouverts quand on attend.
- Paiement à la livraison clairement rappelé, suivi de commande visible, équipe joignable par le chat.
- Gros boutons, bon contraste, mode sobre, barre de navigation qui disparaît quand on tape.
