# Racha رشّة : plan d'architecture (avant wireframes)

Version 04/12/2026. Document à valider par la gérante avant de dessiner les écrans.
Tout ce qui est marqué **[À VALIDER]** est une décision à prendre.

## 1. Les 3 produits, une seule base de données

| # | Produit | Qui l'utilise | Où | Rôle |
|---|---------|---------------|----|------|
| 1 | **Super admin** | Équipe Racha (gérante) | Site web, ordinateur d'abord | Gère vendeurs, livreurs, abonnements, la boutique rasha-store.com, les règlements |
| 2 | **Boutique rasha-store.com** | Clients (public) | Site web, mobile d'abord | Voir les boutiques et produits, commander, suivre sa commande |
| 3 | **Application Racha** (APK / iOS plus tard) | Vendeurs et livreurs | Mobile | Compte vendeur (produits, commandes, boutique en lecture) et compte livreur (livraisons, encaissements) |

Un seul serveur, une seule base. Les trois produits parlent à la même API. Les droits sont appliqués **côté serveur**, jamais seulement dans l'écran.

Conséquence du choix « l'application = vendeur + livreur seulement » : le **client n'a pas d'application**. Il commande sur le site rasha-store.com. Ses alertes passent par SMS ou WhatsApp **[À VALIDER : lequel, et qui paie les SMS]**.

## 2. Rôles et droits

| Action | Super admin | Vendeur | Livreur | Client |
|---|---|---|---|---|
| Valider / suspendre un vendeur ou un livreur | oui | non | non | non |
| Fixer les prix des packs, les quotas, les frais | oui | non | non | non |
| Gérer l'abonnement d'un vendeur | oui | voir le sien | non | non |
| Créer / modifier ses produits | oui (modération) | les siens | non | non |
| Voir la boutique publique d'un vendeur | oui | oui (lecture) | oui (lecture) | oui |
| Voir les commandes | toutes | ses colis | ses livraisons | les siennes |
| Marquer préparé / remis au livreur | non | oui | non | non |
| Marquer livré + encaisser | non | non | oui | non |
| Gérer règlements et factures | oui | voir les siens | voir les siens | non |
| Voir CIN en clair | **personne** (2 derniers chiffres seulement) | non | non | non |

Règle : un vendeur ne voit jamais les données d'un autre vendeur. Un livreur ne voit que les colis qui lui sont assignés.

## 3. Règles du cahier des charges (à ne jamais casser)

1. **Commande multi-vendeurs** : une commande client se découpe en **un colis par boutique**.
2. **Paiement à la livraison** : le livreur encaisse, puis reverse au vendeur (via Racha). Aucun faux paiement dans l'application.
3. **Frais de 1,750 DT par colis livré** (pas par colis créé ni annulé).
4. **Quotas des packs affichés comme provisoires** tant que la gérante ne les a pas validés.
5. **Aucun secret côté navigateur** : clés, tokens et accès base de données restent sur le serveur.
6. **Mot de passe** : jamais affiché, jamais stocké en clair (hash côté serveur).
7. **CIN** : stocké **chiffré** côté serveur ; la démo ne gardait que les 2 derniers chiffres.
8. **Argent en millimes** (1 DT = 1000 millimes, le dinar a 3 décimales). 1,750 DT = 1750. Jamais de nombre décimal flottant.

## 4. Modèle de données (tables principales)

**Comptes et validation**
- `users` : id, email, téléphone, mot de passe (hash), rôle (`admin`, `vendeur`, `livreur`, `client`), statut, langue
- `vendeurs` : user_id, nom de la boutique, adresse, logo, statut (`en_attente`, `valide`, `suspendu`), validé_par, validé_le
- `livreurs` : user_id, CIN chiffré + 2 derniers chiffres, règles acceptées (3 cases), statut, validé_par
- `livreur_zones` : livreur_id, zone, tarif, délai
- `demandes_validation` : sujet (vendeur ou livreur), pièces, décision, motif, décidé_par

**Abonnements**
- `packs` : code (`essence`, `sillage`, `signature`, `trimestriel`), prix_millimes, durée, quota_produits, quota_commandes, `quota_provisoire` (booléen)
- `abonnements` : vendeur_id, pack_id, début, fin, statut (`actif`, `expire`, `annule`)
- `paiements_abonnement` : abonnement_id, prestataire, référence, montant, statut (rempli par le prestataire, jamais par le navigateur)

**Catalogue**
- `produits` : vendeur_id, nom, description (20 caractères min.), prix_millimes, stock, engagement, statut (`brouillon`, `publie`, `masque`)
- `produit_images` : produit_id, url, ordre (4 maximum)

**Commandes**
- `clients` : user_id (vide pour un invité), **prénom, nom, téléphone, adresse, ville/zone** (les 5 champs sont obligatoires à chaque commande), téléphone vérifié par code
- `commandes` : client_id, total, statut global, créée_le
- `colis` : commande_id, vendeur_id, livreur_id, statut, frais_millimes (1750 à la livraison), code de remise
- `colis_lignes` : colis_id, produit_id, quantité, prix au moment de la commande
- `livraisons` : colis_id, livreur_id, statut, preuve (code client), date

**Argent**
- `encaissements` : colis_id, livreur_id, montant encaissé, date
- `reglements` : livreur → Racha → vendeur, montant, frais retenus, statut (`a_reverser`, `reverse`)
- `factures` : vendeur_id ou livreur_id, période, lignes, total
- `journal_comptable` : écritures en lecture seule (chaque mouvement d'argent en laisse une)

**Autres**
- `partenariats` : vendeur ↔ livreur (livreur préféré d'un vendeur)
- `notifications` : destinataire, canal (`push`, `sms`), texte, lu
- `journal_audit` : qui a fait quoi et quand (validation, suspension, modification de prix)

## 5. Cycle d'un colis

`Commande passée` → `Colis créé (1 par boutique)` → `Vendeur : préparé` → `Livreur : récupéré` → `Livreur : livré + encaissé` → `Frais 1,750 DT retenus` → `Règlement au vendeur` → `Facture`.
Cas à prévoir : refus du client, client injoignable, retour au vendeur (aucun frais) **[À VALIDER : qui paie le retour]**.

## 6. Technique proposée **[À VALIDER]**

- **Base** : PostgreSQL gérée (Supabase ou équivalent), avec règles d'accès par ligne (RLS) pour appliquer les rôles.
- **Super admin + boutique rasha-store.com** : un site web (Next.js), avec une partie `/admin` protégée.
- **Application** : on garde Capacitor et on branche la démo existante sur l'API (pas de réécriture).
- **Fichiers** (photos) : stockage séparé, images réduites avant envoi.
- **Notifications** : push pour vendeur/livreur ; SMS/WhatsApp pour le client.
- **Abonnements** : paiement par un prestataire tunisien **[À VALIDER : Konnect, Flouci, Paymee ou virement manuel au début]**. L'application ne simule jamais un paiement.
- **Hébergement des données** : à choisir en tenant compte de la protection des données personnelles (INPDP en Tunisie).

## 7. Wireframes à dessiner (ordre proposé)

**A. Super admin (web)** : connexion · tableau de bord · liste vendeurs (filtre par statut) · fiche vendeur + validation · liste livreurs · fiche livreur + validation · abonnements et packs · commandes et colis · règlements · gestion de la boutique rasha-store.com (bannières, catégories, mise en avant) · journal d'audit.

**B. Boutique rasha-store.com (web mobile)** : accueil · liste des boutiques · page boutique (lien partageable) · fiche produit · panier multi-boutiques (un colis par boutique) · validation de commande · suivi de commande.

**C. Application vendeur** : inscription · choix du pack · attente de validation · tableau de bord · produits (liste, ajout, modification) · commandes / colis · ma boutique (lecture) · règlements et factures · profil.

**D. Application livreur** : inscription (CIN, 3 règles) · attente de validation · profil (zones, tarifs, délai) · colis à récupérer · livraison et encaissement · ma caisse à reverser · factures.

Chaque écran sera en **français et en arabe (droite à gauche)**, avec le style Racha : fond ivoire #F5F4F0, noir, accents lime #D9E021, menthe, lilas, crème, corail ; logo et mascottes fournis, jamais redessinés.

## 8. Décisions prises (04/12/2026)

| # | Question | Décision |
|---|---|---|
| 1 | Client | **Invité** (téléphone seulement) **ou compte** (création possible après la commande) |
| 2 | Alertes client | **SMS et WhatsApp** |
| 3 | Retour d'un colis refusé | Voir 8.1 (proposition de Claude, à confirmer) |
| 4 | Choix du livreur | **Dans les deux sens** : le vendeur choisit un livreur, et le livreur peut demander un vendeur. Le nombre de livreurs partenaires est **limité par le pack** du vendeur |
| 5 | Prix des packs | À partir de **50 / 80 / 120 DT par mois**. Trimestriel = 3 mois − 10 % (voir 8.2). Quotas encore provisoires |
| 6 | Paiement des abonnements | **Virement manuel au début** (l'admin confirme la réception), **Flouci** ensuite |
| 7 | Vendeur et livreur | **Non** : un compte = un seul rôle |

### 8.1 Retour d'un colis refusé : solution proposée
- **Aucun frais de 1,750 DT pour le vendeur** : le frais ne porte que sur un colis livré.
- **Pendant le lancement, Racha prend en charge** la course de retour du livreur (montant fixe à décider, réglé dans Paramètres).
- **Si le refus vient d'une erreur du vendeur** (mauvais produit, produit abîmé), le vendeur paie la course de retour.
- **Pour limiter les refus** : le client confirme sa commande par un code SMS/WhatsApp avant la préparation ; après **2 refus** du même numéro, le paiement à la livraison est bloqué pour ce numéro (paiement d'avance ou confirmation par l'équipe).
- Le colis refusé est rendu au vendeur avec un code de remise, puis le stock est remis.

### 8.2 Prix des packs (provisoires)
| Pack | Mensuel | Trimestriel (3 mois − 10 %) |
|---|---|---|
| Essence | 50 DT | 135 DT |
| Sillage | 80 DT | 216 DT |
| Signature | 120 DT | 324 DT |

Quotas (produits, commandes, **livreurs partenaires**) : à fixer par la gérante, affichés « provisoires » tant qu'ils ne sont pas validés. Proposition de départ pour les livreurs partenaires : 1 / 3 / 5.

### 8.4 Commande directe sur rasha-store.com (décision du 04/12/2026)
- Depuis la fiche produit (« Commander maintenant ») ou depuis chaque carte produit (« Commander directement »), le client commande **sans panier ni compte** avec : **prénom, nom, téléphone, adresse complète, ville/zone** (+ quantité).
- Le téléphone est confirmé par un **code SMS ou WhatsApp** (au choix du client) avant que la boutique prépare le colis.
- Case facultative « Créer mon compte avec ces informations ».
- La commande directe crée une commande normale à un seul colis (une boutique). Le panier reste disponible pour plusieurs produits ou plusieurs boutiques.
- Le même formulaire (prénom, nom, téléphone, adresse, zone) sert pour la commande depuis le panier.
- Le vendeur ne voit jamais le numéro de téléphone du client (seul le livreur l'appelle).

### 8.3 Règles de navigation (tous les écrans)
- Le **logo Racha** en haut est toujours cliquable et ramène à l'accueil de l'espace.
- Un **menu principal** (barre latérale sur le web, barre du bas dans l'application) et un **menu de profil** (mon compte, langue FR/AR, sécurité, notifications, aide, déconnexion).
- Chaque écran a un fil d'Ariane ou un bouton retour, et une seule action principale.
- Les **mascottes** accompagnent l'utilisateur : animées, elles réagissent au clic (salut, conseil, félicitation) et changent selon l'écran. Les poses non dessinées sont signalées, jamais inventées.

### 8.5 Architecture des adresses (validée le 04/12/2026)
| Adresse | Qui | Contenu |
|---|---|---|
| **rasha-store.com** | Clients (public) | La boutique : parfums, boutiques, panier, commande directe, suivi. **Le client n'a pas d'application** : c'est notre cible finale, il commande ici |
| **rasha-store.com/app** | Vendeurs et livreurs | L'application (web mobile installable + APK Android). Un compte = un seul rôle (vendeur ou livreur). Plus aucun écran client dans l'application |
| **rasha-store.com/connexion-admin** | Super admin (équipe Racha) | Connexion réservée (mot de passe + code de double vérification), puis le tableau de bord |

Règles communes : un bouton **Se déconnecter** est toujours visible (menu latéral, en-tête, barre de démonstration). Les mascottes réagissent à chaque étape du parcours : elles ferment les yeux quand on tape le mot de passe, regardent quand on l'affiche, font un saut de joie quand la connexion réussit et secouent la tête quand elle échoue. Seules les 5 poses fournies sont utilisées ; il n'existe pas de pose « triste » (à demander à la gérante si souhaitée).

## 9. Après validation

Wireframes (ordre A → D) → validation par la gérante → base de données et API → super admin → boutique rasha-store.com → application branchée sur l'API → recette → publication.
